import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } from '@gltf-transform/extensions';
import { dedup, draco, prune, textureCompress, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import { ModelBuilder, hashString, mulberry32 } from './lib/modelKit.mjs';
import { STATION_MODELS } from './lib/stationModels.mjs';
import { prepareScreenTextures } from './lib/screenRenderers.mjs';
import {
  generateFloorStonePbr,
  generateOgCoverCard,
  generateSkyCubemaps,
  generateStudioCubemap,
} from './lib/environmentAssets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT, '.cache', 'assets');
const SCREENS_DIR = path.join(CACHE_DIR, 'screens');
const METAL_PBR_DIR = path.join(CACHE_DIR, 'metal-pbr');
const RAW_DIR = path.join(CACHE_DIR, 'raw');
const PBR_DIR = path.join(ROOT, 'public', 'textures', 'pbr');
const OUT_DIR = path.join(ROOT, 'public', 'models-3d');
const DRACO_PUBLIC_DIR = path.join(ROOT, 'public', 'draco');

fs.mkdirSync(SCREENS_DIR, { recursive: true });
fs.mkdirSync(METAL_PBR_DIR, { recursive: true });
fs.mkdirSync(PBR_DIR, { recursive: true });
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(DRACO_PUBLIC_DIR, { recursive: true });

function copyDracoDecoders() {
  const srcDir = path.join(ROOT, 'node_modules', 'three', 'examples', 'jsm', 'libs', 'draco', 'gltf');
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Missing Three.js Draco decoders at ${srcDir}`);
  }
  for (const file of fs.readdirSync(srcDir)) {
    if (!/^draco_(decoder|wasm_wrapper)\./.test(file)) continue;
    fs.copyFileSync(path.join(srcDir, file), path.join(DRACO_PUBLIC_DIR, file));
  }
  console.log('[draco] Copied runtime decoders to public/draco/');
}


async function generatePbrTextures() {
  const size = 2048;

  // Anisotropic brushed metal / bead-blasted architectural slate PBR maps
  const colorRaw = Buffer.alloc(size * size * 4);
  const roughRaw = Buffer.alloc(size * size * 4);
  const normalRaw = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    const fineGrain = Math.sin(y * 0.6) * 3.5 + Math.cos(y * 0.17) * 2.5;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const micro = ((Math.sin(x * 0.12 + y * 0.03) + 1) * 0.5) * 6;

      // Neutral warm-balanced tonal value so baseColorFactor controls material hue cleanly
      const base = Math.max(180, Math.min(248, Math.round(218 + fineGrain + micro * 0.5)));
      colorRaw[idx] = base;
      colorRaw[idx + 1] = base - 2;
      colorRaw[idx + 2] = base - 6;
      colorRaw[idx + 3] = 255;

      const rough = Math.max(70, Math.min(220, Math.round(132 + fineGrain * 2 - micro)));
      roughRaw[idx] = rough;
      roughRaw[idx + 1] = rough;
      roughRaw[idx + 2] = rough;
      roughRaw[idx + 3] = 255;

      const nx = Math.round(128 + Math.cos(x * 0.25) * 9);
      const ny = Math.round(128 + Math.sin(y * 0.45) * 11);
      normalRaw[idx] = nx;
      normalRaw[idx + 1] = ny;
      normalRaw[idx + 2] = 252;
      normalRaw[idx + 3] = 255;
    }
  }

  const albedoBuf = await sharp(colorRaw, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
  const roughBuf = await sharp(roughRaw, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
  const normalBuf = await sharp(normalRaw, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();

  fs.writeFileSync(path.join(METAL_PBR_DIR, 'metal-albedo.png'), albedoBuf);
  fs.writeFileSync(path.join(METAL_PBR_DIR, 'metal-roughness.png'), roughBuf);
  fs.writeFileSync(path.join(METAL_PBR_DIR, 'metal-normal.png'), normalBuf);

  // Ambient occlusion is no longer a generic tiled map: each model bakes its own (see bakeAmbientOcclusion)
  console.log('[pbr] Generated 2048x2048 warm architectural PBR maps');
  return { albedoBuf, roughBuf, normalBuf };
}

// Low-poly topology: flat-shaded chamfers catch the key light on every edge,
// which reads as machined detail while keeping triangle counts small.

const TRI_BUDGET = 18000;
const AO_ATLAS_SIZE = 512;
const AO_SAMPLES = 40;
const AO_MAX_DISTANCE = 0.42;
const AO_CHART_PADDING = 2;
const UNBAKED_MATERIALS = new Set([
  'screenWorkstation',
  'screenUplanner',
  'screenGss',
  'screenContactCv',
]);

// Week 12: UV unwrapping (lightmap atlas on TEXCOORD_1) and AO baking.

function worldPositions(node) {
  return node.geometry.clone().applyMatrix4(node.matrix).getAttribute('position').array;
}

function buildOccluderBVH(nodes) {
  const occluders = nodes.map((node) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', node.geometry.getAttribute('position').clone());
    g.applyMatrix4(node.matrix);
    return g;
  });
  return new MeshBVH(mergeGeometries(occluders, false));
}

/**
 * Cheap visibility probe: a chart buried under other parts (e.g. the top of a
 * plinth fully covered by its deck) gets no atlas space. Samples a handful of
 * points per chart with short rays; if none escapes, the chart is hidden.
 */
function isChartHidden(bvh, world, tris, normal) {
  const probe = new THREE.Ray();
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3()
    .crossVectors(Math.abs(normal.y) < 0.99 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), normal)
    .normalize();
  const bitangent = new THREE.Vector3().crossVectors(normal, tangent);
  const step = Math.max(1, Math.floor(tris.length / 10));
  const centroid = new THREE.Vector3();
  const corner = new THREE.Vector3();
  for (let i = 0; i < tris.length; i += step) {
    const t = tris[i];
    centroid.set(
      (world[t * 9] + world[t * 9 + 3] + world[t * 9 + 6]) / 3,
      (world[t * 9 + 1] + world[t * 9 + 4] + world[t * 9 + 7]) / 3,
      (world[t * 9 + 2] + world[t * 9 + 5] + world[t * 9 + 8]) / 3,
    );
    // Centroid plus each corner nudged 1 cm inward: thin exposed rims still register as visible
    const samplePoints = [centroid.clone()];
    for (let k = 0; k < 3; k++) {
      corner.fromArray(world, t * 9 + k * 3);
      const inward = centroid.clone().sub(corner);
      const len = inward.length();
      samplePoints.push(corner.clone().addScaledVector(inward, Math.min(0.012, len * 0.5) / Math.max(len, 1e-9)));
    }
    for (const sample of samplePoints) {
      point.copy(sample);
      for (let k = 0; k < 12; k++) {
        const phi = (k / 12) * Math.PI * 2;
        const z = k % 2 === 0 ? 0.85 : 0.4;
        const r = Math.sqrt(1 - z * z);
        probe.origin.copy(point).addScaledVector(normal, 0.004);
        probe.direction
          .set(0, 0, 0)
          .addScaledVector(tangent, Math.cos(phi) * r)
          .addScaledVector(bitangent, Math.sin(phi) * r)
          .addScaledVector(normal, z)
          .normalize();
        const blockedByGround = probe.direction.y < 0 && -probe.origin.y / probe.direction.y < 0.12;
        if (!blockedByGround && !bvh.raycastFirst(probe, THREE.DoubleSide, 0, 0.12)) return false;
      }
    }
  }
  return true;
}

/**
 * Splits every bakeable mesh into planar charts (connected triangles whose
 * normals stay within ~25 degrees of the seed), projects each chart onto its
 * own plane and shelf-packs all charts into one square atlas with uniform
 * texel density. Ground-facing faces collapse to a few texels.
 */
function unwrapLightmapAtlas(nodes, bvh, size, padding) {
  const charts = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (const node of nodes) {
    if (UNBAKED_MATERIALS.has(node.material)) continue;
    const world = worldPositions(node);
    const triCount = world.length / 9;
    const triNormals = new Float32Array(triCount * 3);
    const vertexIds = new Int32Array(triCount * 3);
    const keyToId = new Map();

    for (let t = 0; t < triCount; t++) {
      a.fromArray(world, t * 9);
      b.fromArray(world, t * 9 + 3);
      c.fromArray(world, t * 9 + 6);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      const len = n.length();
      if (len > 1e-12) n.divideScalar(len);
      else n.set(0, 0, 0);
      triNormals[t * 3] = n.x;
      triNormals[t * 3 + 1] = n.y;
      triNormals[t * 3 + 2] = n.z;
      for (let k = 0; k < 3; k++) {
        const o = t * 9 + k * 3;
        const key = `${Math.round(world[o] * 1e4)},${Math.round(world[o + 1] * 1e4)},${Math.round(world[o + 2] * 1e4)}`;
        let id = keyToId.get(key);
        if (id === undefined) {
          id = keyToId.size;
          keyToId.set(key, id);
        }
        vertexIds[t * 3 + k] = id;
      }
    }

    const edgeToTris = new Map();
    for (let t = 0; t < triCount; t++) {
      for (let k = 0; k < 3; k++) {
        const i0 = vertexIds[t * 3 + k];
        const i1 = vertexIds[t * 3 + ((k + 1) % 3)];
        const key = i0 < i1 ? `${i0}_${i1}` : `${i1}_${i0}`;
        if (!edgeToTris.has(key)) edgeToTris.set(key, []);
        edgeToTris.get(key).push(t);
      }
    }

    const visited = new Uint8Array(triCount);
    const uv1 = new Float32Array(triCount * 6);
    node.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));

    for (let seed = 0; seed < triCount; seed++) {
      if (visited[seed]) continue;
      visited[seed] = 1;
      const sn = new THREE.Vector3().fromArray(triNormals, seed * 3);
      if (sn.lengthSq() === 0) continue;

      const tris = [];
      const stack = [seed];
      while (stack.length) {
        const t = stack.pop();
        tris.push(t);
        for (let k = 0; k < 3; k++) {
          const i0 = vertexIds[t * 3 + k];
          const i1 = vertexIds[t * 3 + ((k + 1) % 3)];
          const key = i0 < i1 ? `${i0}_${i1}` : `${i1}_${i0}`;
          for (const nb of edgeToTris.get(key)) {
            if (visited[nb]) continue;
            const dot =
              triNormals[nb * 3] * sn.x + triNormals[nb * 3 + 1] * sn.y + triNormals[nb * 3 + 2] * sn.z;
            if (dot > 0.9) {
              visited[nb] = 1;
              stack.push(nb);
            }
          }
        }
      }

      const helper = Math.abs(sn.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      let u = new THREE.Vector3().crossVectors(helper, sn).normalize();
      let v = new THREE.Vector3().crossVectors(sn, u);
      let minU = Infinity;
      let minV = Infinity;
      let maxU = -Infinity;
      let maxV = -Infinity;
      let minY = Infinity;
      for (const t of tris) {
        for (let k = 0; k < 3; k++) {
          a.fromArray(world, t * 9 + k * 3);
          const pu = a.dot(u);
          const pv = a.dot(v);
          minU = Math.min(minU, pu);
          maxU = Math.max(maxU, pu);
          minV = Math.min(minV, pv);
          maxV = Math.max(maxV, pv);
          minY = Math.min(minY, a.y);
        }
      }
      let w = maxU - minU;
      let h = maxV - minV;
      if (h > w) {
        [u, v] = [v, u];
        [minU, minV] = [minV, minU];
        [w, h] = [h, w];
      }
      const collapsed =
        (sn.y < -0.95 && minY < 0.25) || isChartHidden(bvh, world, tris, sn);
      charts.push({ node, world, tris, u, v, minU, minV, w: collapsed ? 0 : w, h: collapsed ? 0 : h, collapsed });
    }
  }

  const scale = packCharts(charts, size, padding);

  for (const chart of charts) {
    const uv1 = chart.node.geometry.getAttribute('uv1');
    const s = chart.collapsed ? 0 : scale;
    for (const t of chart.tris) {
      for (let k = 0; k < 3; k++) {
        a.fromArray(chart.world, t * 9 + k * 3);
        const px = chart.px + padding + 0.5 + (a.dot(chart.u) - chart.minU) * s;
        const py = chart.py + padding + 0.5 + (a.dot(chart.v) - chart.minV) * s;
        uv1.setXY(t * 3 + k, px / size, py / size);
      }
    }
  }

  return { charts, scale };
}

function packCharts(charts, size, padding) {
  const totalArea = charts.reduce(
    (sum, chart) => sum + Math.max(chart.w, 1e-3) * Math.max(chart.h, 1e-3),
    0,
  );
  let scale = Math.sqrt((size * size * 0.62) / Math.max(totalArea, 1e-6));
  const order = [...charts].sort((p, q) => q.h - p.h || q.w - p.w);

  for (let attempt = 0; attempt < 120; attempt++) {
    let x = 0;
    let y = 0;
    let rowH = 0;
    let fits = true;
    for (const chart of order) {
      const cw = Math.ceil(chart.w * scale) + padding * 2 + 1;
      const ch = Math.ceil(chart.h * scale) + padding * 2 + 1;
      if (x + cw > size) {
        x = 0;
        y += rowH;
        rowH = 0;
      }
      if (y + ch > size || cw > size) {
        fits = false;
        break;
      }
      chart.px = x;
      chart.py = y;
      x += cw;
      rowH = Math.max(rowH, ch);
    }
    if (fits) return scale;
    scale *= 0.96;
  }
  throw new Error('Lightmap atlas packing failed');
}

function radicalInverse(i) {
  let bits = i;
  bits = ((bits << 16) | (bits >>> 16)) >>> 0;
  bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0;
  bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0;
  bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0;
  bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
  return bits / 4294967296;
}

/**
 * Bakes ambient occlusion into the lightmap atlas: every covered texel casts a
 * cosine-weighted Hammersley hemisphere of rays against a BVH of the whole
 * model plus the ground plane (y = 0), then the result is blurred inside each
 * chart and dilated into the padding to avoid seams under bilinear filtering.
 */
async function bakeAmbientOcclusion(bvh, charts, size, seed) {
  const texels = size * size;
  const pos = new Float32Array(texels * 3);
  const nor = new Float32Array(texels * 3);
  const best = new Float32Array(texels).fill(-Infinity);
  const owner = new Int32Array(texels).fill(-1);

  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const n = new THREE.Vector3();

  charts.forEach((chart, chartIndex) => {
    if (chart.collapsed) return;
    const uv1 = chart.node.geometry.getAttribute('uv1');
    for (const t of chart.tris) {
      const q = [0, 1, 2].map((k) => [uv1.getX(t * 3 + k) * size, uv1.getY(t * 3 + k) * size]);
      const area2 = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      if (Math.abs(area2) < 1e-9) continue;
      p0.fromArray(chart.world, t * 9);
      p1.fromArray(chart.world, t * 9 + 3);
      p2.fromArray(chart.world, t * 9 + 6);
      n.copy(p1).sub(p0).cross(p2.clone().sub(p0)).normalize();

      const edgeLen = [
        Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]),
        Math.hypot(q[0][0] - q[2][0], q[0][1] - q[2][1]),
        Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]),
      ];
      const x0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0])) - 1);
      const x1 = Math.min(size - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0])) + 1);
      const y0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1])) - 1);
      const y1 = Math.min(size - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])) + 1);

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const cx = x + 0.5;
          const cy = y + 0.5;
          const w0 = ((q[2][0] - q[1][0]) * (cy - q[1][1]) - (cx - q[1][0]) * (q[2][1] - q[1][1])) / area2;
          const w1 = ((q[0][0] - q[2][0]) * (cy - q[2][1]) - (cx - q[2][0]) * (q[0][1] - q[2][1])) / area2;
          const w2 = 1 - w0 - w1;
          const dist = Math.min(
            (w0 * Math.abs(area2)) / Math.max(edgeLen[0], 1e-9),
            (w1 * Math.abs(area2)) / Math.max(edgeLen[1], 1e-9),
            (w2 * Math.abs(area2)) / Math.max(edgeLen[2], 1e-9),
          );
          if (dist < -0.75) continue;
          const idx = y * size + x;
          if (dist <= best[idx]) continue;
          best[idx] = dist;
          owner[idx] = chartIndex;
          const b0 = Math.max(0, w0);
          const b1 = Math.max(0, w1);
          const b2 = Math.max(0, w2);
          const sum = b0 + b1 + b2 || 1;
          pos[idx * 3] = (b0 * p0.x + b1 * p1.x + b2 * p2.x) / sum;
          pos[idx * 3 + 1] = (b0 * p0.y + b1 * p1.y + b2 * p2.y) / sum;
          pos[idx * 3 + 2] = (b0 * p0.z + b1 * p1.z + b2 * p2.z) / sum;
          nor[idx * 3] = n.x;
          nor[idx * 3 + 1] = n.y;
          nor[idx * 3 + 2] = n.z;
        }
      }
    }
  });

  const samples = [];
  for (let i = 0; i < AO_SAMPLES; i++) {
    const u1 = (i + 0.5) / AO_SAMPLES;
    const phi = 2 * Math.PI * radicalInverse(i);
    const r = Math.sqrt(u1);
    samples.push([r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - u1)]);
  }

  const random = mulberry32(seed);
  const ray = new THREE.Ray();
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3(1, 0, 0);
  const ao = new Float32Array(texels).fill(1);

  for (let idx = 0; idx < texels; idx++) {
    if (owner[idx] < 0) continue;
    normal.fromArray(nor, idx * 3);
    tangent.crossVectors(Math.abs(normal.y) < 0.99 ? up : side, normal).normalize();
    bitangent.crossVectors(normal, tangent);
    const rot = random() * Math.PI * 2;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const ox = pos[idx * 3] + normal.x * 0.004;
    const oy = pos[idx * 3 + 1] + normal.y * 0.004;
    const oz = pos[idx * 3 + 2] + normal.z * 0.004;

    let occlusion = 0;
    for (const [sx, sy, sz] of samples) {
      const lx = sx * cr - sy * sr;
      const ly = sx * sr + sy * cr;
      ray.origin.set(ox, oy, oz);
      ray.direction
        .set(0, 0, 0)
        .addScaledVector(tangent, lx)
        .addScaledVector(bitangent, ly)
        .addScaledVector(normal, sz)
        .normalize();

      let d = Infinity;
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, AO_MAX_DISTANCE);
      if (hit) d = hit.distance;
      if (ray.direction.y < -1e-4) {
        const tg = -oy / ray.direction.y;
        if (tg > 0 && tg < d) d = tg;
      }
      if (d < AO_MAX_DISTANCE) occlusion += 1 - 0.55 * (d / AO_MAX_DISTANCE);
    }
    ao[idx] = 1 - occlusion / AO_SAMPLES;
  }

  // 3x3 blur restricted to texels of the same chart (keeps chart edges crisp)
  const blurred = new Float32Array(ao);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      if (owner[idx] < 0) continue;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const nIdx = ny * size + nx;
          if (owner[nIdx] !== owner[idx]) continue;
          sum += ao[nIdx];
          count++;
        }
      }
      blurred[idx] = sum / count;
    }
  }

  // Dilate into the padding so mipmaps and bilinear taps never sample white gaps
  const filled = new Uint8Array(texels);
  for (let i = 0; i < texels; i++) filled[i] = owner[i] >= 0 ? 1 : 0;
  for (let pass = 0; pass < AO_CHART_PADDING + 2; pass++) {
    const nextFilled = new Uint8Array(filled);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        if (filled[idx]) continue;
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
            const nIdx = ny * size + nx;
            if (!filled[nIdx]) continue;
            sum += blurred[nIdx];
            count++;
          }
        }
        if (count > 0) {
          blurred[idx] = sum / count;
          nextFilled[idx] = 1;
        }
      }
    }
    filled.set(nextFilled);
  }

  const rgba = Buffer.alloc(texels * 4);
  for (let i = 0; i < texels; i++) {
    const value = filled[i] ? 0.16 + 0.84 * Math.pow(Math.min(1, Math.max(0, blurred[i])), 1.3) : 0.08;
    const byte = Math.round(value * 255);
    rgba[i * 4] = byte;
    rgba[i * 4 + 1] = byte;
    rgba[i * 4 + 2] = byte;
    rgba[i * 4 + 3] = 255;
  }

  const covered = owner.reduce((sum, o) => sum + (o >= 0 ? 1 : 0), 0);
  const png = await sharp(rgba, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
  return { png, coverage: covered / texels };
}

// Materials (glTF metallic-roughness) with the baked AO on texCoord 1

function createMaterialsContext(doc, pbr, screens, aoPng) {
  const emissiveExt = doc.createExtension(KHRMaterialsEmissiveStrength);
  const albedoTex = doc.createTexture('metal-albedo').setImage(pbr.albedoBuf).setMimeType('image/png');
  const roughTex = doc.createTexture('metal-roughness').setImage(pbr.roughBuf).setMimeType('image/png');
  const normalTex = doc.createTexture('metal-normal').setImage(pbr.normalBuf).setMimeType('image/png');
  const bakedAoTex = doc.createTexture('baked-ao').setImage(aoPng).setMimeType('image/png');

  const createScreenMat = (texName, buf, emissiveStrength = 0.72, isMattePrint = false) => {
    const tex = doc.createTexture(texName).setImage(buf).setMimeType('image/png');
    const mat = doc
      .createMaterial(texName)
      .setBaseColorTexture(tex)
      .setRoughnessFactor(isMattePrint ? 0.76 : 0.28)
      .setMetallicFactor(0.02);
    if (!isMattePrint) {
      mat
        .setEmissiveTexture(tex)
        .setEmissiveFactor([0.85, 0.85, 0.85])
        .setExtension(
          'KHR_materials_emissive_strength',
          emissiveExt.createEmissiveStrength().setEmissiveStrength(emissiveStrength),
        );
    }
    return mat;
  };

  const withEmissive = (mat, strength) =>
    mat.setExtension(
      'KHR_materials_emissive_strength',
      emissiveExt.createEmissiveStrength().setEmissiveStrength(strength),
    );

  const withBakedAo = (mat) => {
    mat.setOcclusionTexture(bakedAoTex).setOcclusionStrength(1);
    mat.getOcclusionTextureInfo().setTexCoord(1);
    return mat;
  };

  const detailed = (name, color, metallic, roughness) =>
    withBakedAo(
      doc
        .createMaterial(name)
        .setBaseColorFactor(color)
        .setBaseColorTexture(albedoTex)
        .setMetallicRoughnessTexture(roughTex)
        .setNormalTexture(normalTex)
        .setMetallicFactor(metallic)
        .setRoughnessFactor(roughness),
    );

  const glowing = (name, color, emissive, strength, roughness = 0.3) =>
    withBakedAo(
      withEmissive(
        doc
          .createMaterial(name)
          .setBaseColorFactor(color)
          .setEmissiveFactor(emissive)
          .setRoughnessFactor(roughness)
          .setMetallicFactor(0.15),
        strength,
      ),
    );

  return {
    basaltPlinth: detailed('basaltPlinth', [0.16, 0.15, 0.135, 1], 0.14, 0.84),
    darkAnodized: detailed('darkAnodized', [0.23, 0.215, 0.195, 1], 0.66, 0.46),
    warmAluminum: detailed('warmAluminum', [0.78, 0.75, 0.71, 1], 0.86, 0.32),
    satinCopper: detailed('satinCopper', [0.76, 0.44, 0.24, 1], 0.84, 0.34),
    warmPaper: withBakedAo(
      doc
        .createMaterial('warmPaper')
        .setBaseColorFactor([0.92, 0.89, 0.84, 1])
        .setRoughnessFactor(0.82)
        .setMetallicFactor(0.02),
    ),
    sageStatus: glowing('sageStatus', [0.26, 0.56, 0.42, 1], [0.22, 0.48, 0.36], 1.02, 0.32),
    copperBeacon: glowing('copperBeacon', [0.88, 0.49, 0.24, 1], [0.82, 0.45, 0.2], 1.12, 0.26),
    // Dedicated materials for animated emitters (patched at runtime by GLSL)
    ledSage: glowing('ledSage', [0.3, 0.62, 0.46, 1], [0.3, 0.66, 0.48], 1.6, 0.24),
    ledCopper: glowing('ledCopper', [0.9, 0.52, 0.26, 1], [0.92, 0.5, 0.22], 1.45, 0.24),
    beaconLens: glowing('beaconLens', [0.9, 0.5, 0.25, 1], [0.86, 0.47, 0.21], 1.3, 0.22),
    lampBulb: glowing('lampBulb', [0.98, 0.93, 0.84, 1], [0.98, 0.88, 0.72], 1.25, 0.4),
    screenWorkstation: createScreenMat('workstation-screen', screens['workstation-code-screen.png'], 0.68),
    screenUplanner: createScreenMat('uplanner-screen', screens['uplanner-etl-screen.png'], 0.68),
    screenGss: createScreenMat('gss-screen', screens['gss-mobile-screen.png'], 0.56),
    screenContactCv: createScreenMat('contact-cv-screen', screens['contact-cv-screen.png'], 0, true),
  };
}

// Station models

// glTF assembly + optimization (DRACO geometry, WebP textures)

function createModelDocument(name, nodes, pbr, screens, aoPng) {
  const doc = new Document();
  const buffer = doc.createBuffer('main');
  const scene = doc.createScene(name);
  const mats = createMaterialsContext(doc, pbr, screens, aoPng);

  const gltfNodes = new Map();
  const accessor = (attr, type) =>
    doc.createAccessor().setType(type).setArray(new Float32Array(attr.array)).setBuffer(buffer);

  for (const node of nodes) {
    const g = node.geometry;
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', accessor(g.getAttribute('position'), 'VEC3'))
      .setAttribute('NORMAL', accessor(g.getAttribute('normal'), 'VEC3'))
      .setAttribute('TEXCOORD_0', accessor(g.getAttribute('uv'), 'VEC2'))
      .setMaterial(mats[node.material]);
    if (g.getAttribute('uv1')) {
      prim.setAttribute('TEXCOORD_1', accessor(g.getAttribute('uv1'), 'VEC2'));
    }
    const mesh = doc.createMesh(node.name).addPrimitive(prim);
    const t = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    node.localMatrix.decompose(t, q, s);
    gltfNodes.set(
      node.name,
      doc
        .createNode(node.name)
        .setMesh(mesh)
        .setTranslation([t.x, t.y, t.z])
        .setRotation([q.x, q.y, q.z, q.w])
        .setScale([s.x, s.y, s.z]),
    );
  }

  // Nested nodes (gimbal rings, core) hang from their parent; the rest from the scene
  for (const node of nodes) {
    const gltfNode = gltfNodes.get(node.name);
    if (node.parent) gltfNodes.get(node.parent).addChild(gltfNode);
    else scene.addChild(gltfNode);
  }
  return doc;
}

async function buildAndOptimize(name, builderFn, pbr, screens) {
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  const builder = new ModelBuilder(name);
  builderFn(builder);
  const nodes = builder.finalize();

  const tris = nodes.reduce((sum, node) => sum + node.geometry.getAttribute('position').count / 3, 0);
  if (tris > TRI_BUDGET) {
    throw new Error(`${name} exceeded ${TRI_BUDGET} triangle budget (${tris})`);
  }

  const bakeStart = performance.now();
  const bvh = buildOccluderBVH(nodes);
  const { charts } = unwrapLightmapAtlas(nodes, bvh, AO_ATLAS_SIZE, AO_CHART_PADDING);
  const hidden = charts.filter((chart) => chart.collapsed).length;
  const { png: aoPng, coverage } = await bakeAmbientOcclusion(bvh, charts, AO_ATLAS_SIZE, hashString(name));
  const bakeMs = Math.round(performance.now() - bakeStart);
  fs.writeFileSync(path.join(RAW_DIR, `${name}-baked-ao.png`), aoPng);

  const doc = createModelDocument(name, nodes, pbr, screens, aoPng);
  const rawPath = path.join(RAW_DIR, `${name}.glb`);
  const optPath = path.join(OUT_DIR, `${name}.glb`);
  await io.write(rawPath, doc);
  const rawBytes = fs.statSync(rawPath).size;

  const optDoc = await io.read(rawPath);
  await optDoc.transform(
    dedup({ keepUniqueNames: true }),
    weld(),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [1024, 1024],
      quality: 84,
    }),
    draco({
      method: 'edgebreaker',
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeTexcoord: 12,
    }),
  );
  await io.write(optPath, optDoc);
  const optBytes = fs.statSync(optPath).size;

  console.log(
    `[asset] ${name}.glb | tris=${tris} | meshes=${nodes.length} | uv2 charts=${charts.length} (hidden ${hidden}) | ao atlas ${AO_ATLAS_SIZE}px coverage=${(coverage * 100).toFixed(1)}% bake=${bakeMs}ms | ${(rawBytes / 1024).toFixed(1)}KB -> ${(optBytes / 1024).toFixed(1)}KB`,
  );
  return { name, tris, meshes: nodes.length };
}


async function main() {
  if (process.argv.includes('--sky-only')) {
    await generateSkyCubemaps(ROOT);
    return;
  }
  copyDracoDecoders();
  await generateSkyCubemaps(ROOT);
  await generateStudioCubemap(ROOT);
  await generateFloorStonePbr(PBR_DIR);
  await generateOgCoverCard(ROOT);
  const screens = await prepareScreenTextures(SCREENS_DIR);
  const pbr = await generatePbrTextures();

  for (const model of STATION_MODELS) {
    await buildAndOptimize(model.name, model.build, pbr, screens);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

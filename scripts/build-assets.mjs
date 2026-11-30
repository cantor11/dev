import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsEmissiveStrength } from '@gltf-transform/extensions';
import { dedup, draco, prune, textureCompress, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCREENS_DIR = path.join(ROOT, 'public', 'textures', 'screens');
const PBR_DIR = path.join(ROOT, 'public', 'textures', 'pbr');
const RAW_DIR = path.join(ROOT, 'public', 'models-3d', 'raw');
const OUT_DIR = path.join(ROOT, 'public', 'models-3d');
const DRACO_PUBLIC_DIR = path.join(ROOT, 'public', 'draco');

fs.mkdirSync(SCREENS_DIR, { recursive: true });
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
    fs.copyFileSync(path.join(srcDir, file), path.join(DRACO_PUBLIC_DIR, file));
  }
  console.log('[draco] Copied local decoders to public/draco/');
}

function renderWorkstationSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
    <rect width="1024" height="512" fill="#161513"/>
    <rect x="0" y="0" width="210" height="512" fill="#1E1D1A"/>
    <line x1="210" y1="0" x2="210" y2="512" stroke="#34312B" stroke-width="2"/>
    <line x1="210" y1="44" x2="1024" y2="44" stroke="#34312B" stroke-width="2"/>
    <text x="24" y="30" fill="#B5AFA4" font-family="monospace" font-size="14" font-weight="600">PORTFOLIO / SRC</text>
    <text x="24" y="80" fill="#EB8647" font-family="monospace" font-size="14">pipeline_parity.py</text>
    <text x="24" y="110" fill="#B5AFA4" font-family="monospace" font-size="14">airflow_dags.py</text>
    <text x="24" y="140" fill="#B5AFA4" font-family="monospace" font-size="14">SceneCanvas.tsx</text>
    <text x="24" y="170" fill="#B5AFA4" font-family="monospace" font-size="14">CameraRig.tsx</text>
    <text x="24" y="200" fill="#5CB88D" font-family="monospace" font-size="14">blueprintGrid.frag</text>

    <rect x="210" y="0" width="210" height="44" fill="#1E1D1A"/>
    <rect x="210" y="42" width="210" height="2" fill="#EB8647"/>
    <text x="234" y="28" fill="#F3EFE6" font-family="monospace" font-size="14">pipeline_parity.py</text>
    <text x="454" y="28" fill="#B5AFA4" font-family="monospace" font-size="14">SceneCanvas.tsx</text>

    <g font-family="monospace" font-size="16">
      <text x="238" y="92" fill="#726D64">01</text><text x="276" y="92" fill="#EB8647">import</text><text x="348" y="92" fill="#F3EFE6">polars as pl</text>
      <text x="238" y="124" fill="#726D64">02</text><text x="276" y="124" fill="#EB8647">from</text><text x="328" y="124" fill="#F3EFE6">airflow.decorators import dag, task</text>
      <text x="238" y="172" fill="#726D64">04</text><text x="276" y="172" fill="#5CB88D">@task</text>
      <text x="238" y="204" fill="#726D64">05</text><text x="276" y="204" fill="#EB8647">def</text><text x="318" y="204" fill="#F3EFE6">verify_batch_parity(src_uri: str):</text>
      <text x="238" y="236" fill="#726D64">06</text><text x="304" y="236" fill="#B5AFA4">df = pl.scan_parquet(src_uri)</text>
      <text x="238" y="268" fill="#726D64">07</text><text x="304" y="268" fill="#B5AFA4">summary = df.group_by("tenant_id").agg([</text>
      <text x="238" y="300" fill="#726D64">08</text><text x="332" y="300" fill="#5CB88D">pl.len().alias("row_count"),</text>
      <text x="238" y="332" fill="#726D64">09</text><text x="332" y="332" fill="#5CB88D">pl.col("checksum").sum(),</text>
      <text x="238" y="364" fill="#726D64">10</text><text x="304" y="364" fill="#B5AFA4">]).collect()</text>
      <text x="238" y="396" fill="#726D64">11</text><text x="304" y="396" fill="#EB8647">return</text><text x="376" y="396" fill="#F3EFE6">summary.to_dicts()</text>
    </g>

    <rect x="238" y="432" width="750" height="54" rx="4" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
    <circle cx="262" cy="459" r="6" fill="#5CB88D"/>
    <text x="282" y="464" fill="#F3EFE6" font-family="sans-serif" font-size="15">Parity audit check complete: Airflow DAG + Polars columnar engine</text>
  </svg>`;
}

function renderUplannerSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
    <rect width="1024" height="512" fill="#161513"/>
    <rect x="28" y="28" width="968" height="456" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
    <text x="56" y="72" fill="#EB8647" font-family="sans-serif" font-size="15" font-weight="600">UPLANNER · DATA INFRASTRUCTURE</text>
    <text x="56" y="106" fill="#F3EFE6" font-family="sans-serif" font-size="26" font-weight="600">Apache Airflow DAG + Polars Parity Monitor</text>
    <line x1="56" y1="128" x2="968" y2="128" stroke="#34312B" stroke-width="2"/>

    <g transform="translate(56, 175)">
      <rect width="188" height="120" rx="6" fill="#161513" stroke="#726D64" stroke-width="2"/>
      <text x="20" y="38" fill="#B5AFA4" font-family="monospace" font-size="13">01 EXTRACT</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">SQL Sources</text>
      <text x="20" y="96" fill="#5CB88D" font-family="monospace" font-size="13">Schema synced</text>
    </g>

    <line x1="244" y1="235" x2="292" y2="235" stroke="#EB8647" stroke-width="3"/>

    <g transform="translate(292, 175)">
      <rect width="196" height="120" rx="6" fill="#161513" stroke="#EB8647" stroke-width="2"/>
      <text x="20" y="38" fill="#EB8647" font-family="monospace" font-size="13">02 TRANSFORM</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Polars Engine</text>
      <text x="20" y="96" fill="#B5AFA4" font-family="monospace" font-size="13">Lazy columnar</text>
    </g>

    <line x1="488" y1="235" x2="536" y2="235" stroke="#EB8647" stroke-width="3"/>

    <g transform="translate(536, 175)">
      <rect width="196" height="120" rx="6" fill="#161513" stroke="#5CB88D" stroke-width="2"/>
      <text x="20" y="38" fill="#5CB88D" font-family="monospace" font-size="13">03 VALIDATE</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Parity Audit</text>
      <text x="20" y="96" fill="#5CB88D" font-family="monospace" font-size="13">Rules verified</text>
    </g>

    <line x1="732" y1="235" x2="780" y2="235" stroke="#5CB88D" stroke-width="3"/>

    <g transform="translate(780, 175)">
      <rect width="188" height="120" rx="6" fill="#161513" stroke="#726D64" stroke-width="2"/>
      <text x="20" y="38" fill="#B5AFA4" font-family="monospace" font-size="13">04 EXPOSE</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Streamlit UI</text>
      <text x="20" y="96" fill="#B5AFA4" font-family="monospace" font-size="13">Internal audit</text>
    </g>

    <rect x="56" y="346" width="912" height="100" rx="6" fill="#161513" stroke="#34312B" stroke-width="2"/>
    <text x="80" y="384" fill="#F3EFE6" font-family="sans-serif" font-size="17" font-weight="600">Schema Migration &amp; Business Rules Governance</text>
    <text x="80" y="418" fill="#B5AFA4" font-family="monospace" font-size="14">Python · Apache Airflow · Polars · SQL / NoSQL · Corporate Web Audits</text>
  </svg>`;
}

function renderGssMobileSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="1024" viewBox="0 0 512 1024">
    <rect width="512" height="1024" fill="#F4F1EA"/>
    <rect x="0" y="0" width="512" height="148" fill="#161513"/>
    <text x="36" y="64" fill="#EB8647" font-family="monospace" font-size="16" font-weight="600">GLOBAL SYSTEM SOLUTIONS</text>
    <text x="36" y="108" fill="#F3EFE6" font-family="sans-serif" font-size="30" font-weight="600">Gestión de Pedidos</text>

    <rect x="32" y="182" width="448" height="72" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
    <circle cx="64" cy="218" r="8" fill="#1F6B4B"/>
    <text x="88" y="224" fill="#161513" font-family="sans-serif" font-size="19" font-weight="600">REST API Sync · Auth Verified</text>

    <g transform="translate(32, 286)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#8C867B" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4092</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Registro y despacho activo</text>
      <rect x="24" y="112" width="134" height="32" rx="4" fill="#B84A14"/>
      <text x="40" y="133" fill="#F4F1EA" font-family="monospace" font-size="15">EN RUTA</text>
    </g>

    <g transform="translate(32, 482)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4091</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Sincronizado con backend</text>
      <rect x="24" y="112" width="156" height="32" rx="4" fill="#1F6B4B"/>
      <text x="40" y="133" fill="#F4F1EA" font-family="monospace" font-size="15">CONFIRMADO</text>
    </g>

    <g transform="translate(32, 678)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4090</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Entrega validada en cliente</text>
      <rect x="24" y="112" width="156" height="32" rx="4" fill="#E6E0D4"/>
      <text x="40" y="133" fill="#161513" font-family="monospace" font-size="15">COMPLETADO</text>
    </g>

    <rect x="0" y="904" width="512" height="120" fill="#161513"/>
    <text x="36" y="956" fill="#F3EFE6" font-family="sans-serif" font-size="18">Auth · Endpoints REST · QA Producción</text>
    <text x="36" y="990" fill="#B5AFA4" font-family="monospace" font-size="14">Enero 2024 a Junio 2024</text>
  </svg>`;
}

function renderContactCvSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="896" viewBox="0 0 640 896">
    <rect width="640" height="896" fill="#F4F1EA"/>
    <rect x="24" y="24" width="592" height="848" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
    <rect x="24" y="24" width="592" height="10" fill="#B84A14"/>

    <text x="58" y="98" fill="#B84A14" font-family="monospace" font-size="15" font-weight="600">HOJA DE VIDA · CALI, COLOMBIA</text>
    <text x="58" y="148" fill="#161513" font-family="Georgia, serif" font-size="34" font-weight="600">Junior Orlando Cantor</text>
    <text x="58" y="186" fill="#57524A" font-family="sans-serif" font-size="20">Ingeniería de Sistemas · Software, Datos e IA</text>
    <line x1="58" y1="214" x2="582" y2="214" stroke="#161513" stroke-width="2"/>

    <text x="58" y="262" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">EXPERIENCIA PROFESIONAL</text>
    <text x="58" y="298" fill="#161513" font-family="sans-serif" font-size="20" font-weight="600">Uplanner · Practicante de Ingeniería de Software</text>
    <text x="58" y="326" fill="#57524A" font-family="monospace" font-size="15">Apache Airflow · Polars · Parity Audit · Streamlit</text>

    <text x="58" y="380" fill="#161513" font-family="sans-serif" font-size="20" font-weight="600">Global System Solutions · Desarrollador Móvil</text>
    <text x="58" y="408" fill="#57524A" font-family="monospace" font-size="15">Gestión de pedidos · APIs REST · Auth · QA</text>
    <line x1="58" y1="444" x2="582" y2="444" stroke="#D5CEBF" stroke-width="2"/>

    <text x="58" y="492" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">FORMACIÓN Y COMPETENCIAS</text>
    <text x="58" y="528" fill="#161513" font-family="sans-serif" font-size="18">Universidad del Valle (9.º semestre aprobado)</text>
    <text x="58" y="560" fill="#57524A" font-family="sans-serif" font-size="17">Python · TypeScript · React · Three.js · Docker · AWS · GCP</text>
    <text x="58" y="594" fill="#57524A" font-family="sans-serif" font-size="17">10 certificaciones verificables (2021 a 2026)</text>
    <line x1="58" y1="636" x2="582" y2="636" stroke="#D5CEBF" stroke-width="2"/>

    <text x="58" y="684" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">CONTACTO DIRECTO</text>
    <text x="58" y="722" fill="#161513" font-family="monospace" font-size="19" font-weight="600">junior.cantor11@gmail.com</text>
    <text x="58" y="758" fill="#57524A" font-family="monospace" font-size="16">linkedin.com/in/junior-cantor-arevalo</text>
    <text x="58" y="794" fill="#57524A" font-family="monospace" font-size="15">github.com/cantor11 · Remoto / Híbrido</text>
    <text x="58" y="826" fill="#57524A" font-family="monospace" font-size="14">Teléfono directo y referencias en CV PDF</text>
  </svg>`;
}

async function prepareScreenTextures() {
  const specs = [
    { target: 'workstation-code-screen.png', svg: renderWorkstationSvg() },
    { target: 'uplanner-etl-screen.png', svg: renderUplannerSvg() },
    { target: 'gss-mobile-screen.png', svg: renderGssMobileSvg() },
    { target: 'contact-cv-screen.png', svg: renderContactCvSvg() },
  ];

  const results = {};
  for (const item of specs) {
    const targetPath = path.join(SCREENS_DIR, item.target);
    await sharp(Buffer.from(item.svg)).png().toFile(targetPath);
    results[item.target] = fs.readFileSync(targetPath);
  }
  console.log('[textures] Generated palette-coherent editorial SVG->PNG screens');
  return results;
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

  fs.writeFileSync(path.join(PBR_DIR, 'metal-albedo.png'), albedoBuf);
  fs.writeFileSync(path.join(PBR_DIR, 'metal-roughness.png'), roughBuf);
  fs.writeFileSync(path.join(PBR_DIR, 'metal-normal.png'), normalBuf);

  // Ambient occlusion is no longer a generic tiled map: each model bakes its own (see bakeAmbientOcclusion)
  console.log('[pbr] Generated 2048x2048 warm architectural PBR maps');
  return { albedoBuf, roughBuf, normalBuf };
}

// ---------------------------------------------------------------------------
// Low-poly topology: flat-shaded chamfers catch the key light on every edge,
// which reads as machined detail while keeping triangle counts small.
// ---------------------------------------------------------------------------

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

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function boxProjectUv(p, n) {
  const ax = Math.abs(n.x);
  const ay = Math.abs(n.y);
  const az = Math.abs(n.z);
  if (ax >= ay && ax >= az) return [p.z, p.y];
  if (ay >= az) return [p.x, p.z];
  return [p.x, p.y];
}

/**
 * Turns convex planar polygons (centered on the origin) into a flat-shaded,
 * non-indexed geometry. Winding is fixed against the centroid so every face
 * points outward, and UV0 uses a world-scale box projection for detail maps.
 */
function polygonsToGeometry(polygons) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const normal = new THREE.Vector3();
  const centroid = new THREE.Vector3();

  for (const source of polygons) {
    let poly = source;
    centroid.set(0, 0, 0);
    normal.set(0, 0, 0);
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i];
      const next = poly[(i + 1) % poly.length];
      centroid.add(cur);
      normal.x += (cur.y - next.y) * (cur.z + next.z);
      normal.y += (cur.z - next.z) * (cur.x + next.x);
      normal.z += (cur.x - next.x) * (cur.y + next.y);
    }
    if (normal.lengthSq() < 1e-14) continue;
    centroid.divideScalar(poly.length);
    normal.normalize();
    if (normal.dot(centroid) < 0) {
      poly = [...poly].reverse();
      normal.negate();
    }
    for (let i = 1; i < poly.length - 1; i++) {
      for (const p of [poly[0], poly[i], poly[i + 1]]) {
        positions.push(p.x, p.y, p.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(...boxProjectUv(p, normal));
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geom;
}

/** Box with a single 45 degree chamfer on all 12 edges: 44 triangles. */
function chamferBox(w, h, d, bevel = 0.012) {
  const hx = w / 2;
  const hy = h / 2;
  const hz = d / 2;
  const e = Math.min(bevel, hx * 0.45, hy * 0.45, hz * 0.45);
  const V = (sx, sy, sz, axis) =>
    new THREE.Vector3(
      axis === 'x' ? sx * hx : sx * (hx - e),
      axis === 'y' ? sy * hy : sy * (hy - e),
      axis === 'z' ? sz * hz : sz * (hz - e),
    );
  const S = [-1, 1];
  const polys = [];

  for (const s of S) {
    polys.push([V(s, -1, -1, 'x'), V(s, 1, -1, 'x'), V(s, 1, 1, 'x'), V(s, -1, 1, 'x')]);
    polys.push([V(-1, s, -1, 'y'), V(1, s, -1, 'y'), V(1, s, 1, 'y'), V(-1, s, 1, 'y')]);
    polys.push([V(-1, -1, s, 'z'), V(1, -1, s, 'z'), V(1, 1, s, 'z'), V(-1, 1, s, 'z')]);
  }
  for (const s1 of S) {
    for (const s2 of S) {
      polys.push([V(s1, s2, -1, 'x'), V(s1, s2, 1, 'x'), V(s1, s2, 1, 'y'), V(s1, s2, -1, 'y')]);
      polys.push([V(s1, -1, s2, 'x'), V(s1, 1, s2, 'x'), V(s1, 1, s2, 'z'), V(s1, -1, s2, 'z')]);
      polys.push([V(-1, s1, s2, 'y'), V(1, s1, s2, 'y'), V(1, s1, s2, 'z'), V(-1, s1, s2, 'z')]);
    }
  }
  for (const sx of S) {
    for (const sy of S) {
      for (const sz of S) {
        polys.push([V(sx, sy, sz, 'x'), V(sx, sy, sz, 'y'), V(sx, sy, sz, 'z')]);
      }
    }
  }
  return polygonsToGeometry(polys);
}

/** Faceted prism / frustum with optional chamfered rims (vertical axis). */
function chamferPrism(rTop, rBot, h, segments = 8, bevel = 0, angleOffset = Math.PI / segments) {
  const hy = h / 2;
  const e = Math.min(bevel, hy * 0.45, Math.min(rTop, rBot) * 0.45);
  const rings =
    e > 0
      ? [
          [-hy, rBot - e],
          [-hy + e, rBot],
          [hy - e, rTop],
          [hy, rTop - e],
        ]
      : [
          [-hy, rBot],
          [hy, rTop],
        ];
  const ringPts = rings.map(([y, r]) =>
    Array.from({ length: segments }, (_, i) => {
      const t = angleOffset + (i / segments) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
    }),
  );
  const polys = [ringPts[0], ringPts[ringPts.length - 1]];
  for (let k = 0; k < ringPts.length - 1; k++) {
    const A = ringPts[k];
    const B = ringPts[k + 1];
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      polys.push([A[i], A[j], B[j], B[i]]);
    }
  }
  return polygonsToGeometry(polys);
}

/** Converts any three.js primitive into flat-shaded facets. */
function faceted(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}

function normalizeGeometry(geometry, flipUvY = false) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const key of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2),
    );
  }
  if (flipUvY) {
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  }
  g.clearGroups();
  return g;
}

function toQuaternion(rotation) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
}

function composeMatrix({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 } = {}) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    toQuaternion(rotation),
    new THREE.Vector3(...s),
  );
}

/** World position of a point expressed in the local frame of a rotated part. */
function offsetAlong(position, rotation, local) {
  const v = new THREE.Vector3(...local).applyQuaternion(toQuaternion(rotation));
  return [position[0] + v.x, position[1] + v.y, position[2] + v.z];
}

/** Applies `inner` in the local frame of `outer` (outer * inner). */
function chainRotation(outer, inner) {
  const q = toQuaternion(outer).multiply(toQuaternion(inner));
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
}

/**
 * Collects model parts. Static parts are merged per material (one draw call
 * per material); parts tagged with `node` stay in a named mesh so the app can
 * animate them. `pivot: true` keeps the part transform on the node itself.
 */
class ModelBuilder {
  constructor(name) {
    this.name = name;
    this.parts = [];
    this.emitterCount = 0;
  }

  add(name, geometry, material, transform = {}, options = {}) {
    const normalized = normalizeGeometry(geometry, transform.flipUvY);
    if (options.emitter) {
      // Emitters carry no detail texture, so UV0 stores a stable per-part id
      // that the runtime GLSL uses to give every LED its own blink rhythm.
      this.emitterCount += 1;
      const id = (this.emitterCount * 0.618034) % 1;
      const uv = normalized.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, id, 0.5);
    }
    this.parts.push({
      name,
      geometry: normalized,
      material,
      matrix: composeMatrix(transform),
      node: options.node ?? null,
      pivot: Boolean(options.pivot),
    });
    return this;
  }

  finalize() {
    const groups = new Map();
    const pivots = [];

    for (const part of this.parts) {
      if (part.pivot) {
        pivots.push({
          name: part.node ?? part.name,
          geometry: part.geometry,
          material: part.material,
          matrix: part.matrix,
        });
        continue;
      }
      const key = part.node ?? `${this.name}_${part.material}`;
      if (!groups.has(key)) groups.set(key, { material: part.material, list: [] });
      const group = groups.get(key);
      if (group.material !== part.material) {
        throw new Error(`Node ${key} mixes materials ${group.material} and ${part.material}`);
      }
      group.list.push(part.geometry.clone().applyMatrix4(part.matrix));
    }

    const merged = [...groups.entries()].map(([name, group]) => ({
      name,
      geometry: mergeGeometries(group.list, false),
      material: group.material,
      matrix: new THREE.Matrix4(),
    }));
    return [...merged, ...pivots];
  }
}

// ---------------------------------------------------------------------------
// Week 12: UV unwrapping (lightmap atlas on TEXCOORD_1) and AO baking.
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Materials (glTF metallic-roughness) with the baked AO on texCoord 1
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Station models
// ---------------------------------------------------------------------------

function addArchitecturalPlinth(m, prefix, radius, trimMat = 'satinCopper') {
  m.add(`${prefix}_base`, chamferPrism(radius, radius + 0.14, 0.14, 8, 0.022), 'basaltPlinth', {
    position: [0, 0.07, 0],
  });
  m.add(`${prefix}_inlay`, chamferPrism(radius - 0.06, radius - 0.04, 0.03, 8, 0.006), trimMat, {
    position: [0, 0.145, 0],
  });
  m.add(`${prefix}_deck`, chamferPrism(radius - 0.1, radius - 0.08, 0.035, 8, 0.008), 'darkAnodized', {
    position: [0, 0.165, 0],
  });
  // Brass survey studs on each vertex of the octagonal rim
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI / 8 + (i / 8) * Math.PI * 2;
    const r = radius - 0.02;
    m.add(`${prefix}_stud_${i}`, chamferPrism(0.022, 0.024, 0.014, 6, 0.003), 'satinCopper', {
      position: [Math.cos(angle) * r, 0.146, Math.sin(angle) * r],
    });
  }
}

function buildWorkstation(m) {
  addArchitecturalPlinth(m, 'ws', 2.25);

  // Cantilevered drafting desk
  m.add('ws_desk_top', chamferBox(2.58, 0.06, 1.18, 0.014), 'basaltPlinth', { position: [0, 0.88, 0] });
  m.add('ws_desk_trim', chamferBox(2.6, 0.02, 1.2, 0.006), 'satinCopper', { position: [0, 0.845, 0] });
  for (const [side, x] of [['l', -1.14], ['r', 1.14]]) {
    m.add(`ws_leg_${side}`, chamferBox(0.06, 0.65, 0.92, 0.012), 'warmAluminum', { position: [x, 0.515, 0] });
    m.add(`ws_foot_${side}`, chamferBox(0.1, 0.035, 1.0, 0.01), 'darkAnodized', { position: [x, 0.2, 0] });
  }
  m.add('ws_crossbar', chamferBox(2.26, 0.04, 0.05, 0.01), 'darkAnodized', { position: [0, 0.34, -0.32] });

  // Desk mat, keyboard with individual key rows, mouse
  m.add('ws_deskmat', chamferBox(0.95, 0.008, 0.42, 0.003), 'darkAnodized', { position: [-0.08, 0.914, 0.24] });
  m.add('ws_kb_case', chamferBox(0.54, 0.022, 0.18, 0.006), 'warmAluminum', { position: [-0.14, 0.929, 0.22] });
  const keyPitch = 0.0365;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 13; col++) {
      m.add(`ws_key_${row}_${col}`, new THREE.BoxGeometry(0.03, 0.01, 0.026), 'warmPaper', {
        position: [-0.14 + (col - 6) * keyPitch, 0.945, 0.22 + (row - 2) * 0.032],
      });
    }
  }
  m.add('ws_key_space', new THREE.BoxGeometry(0.2, 0.01, 0.026), 'warmPaper', { position: [-0.14, 0.945, 0.284] });
  for (const col of [-6, -5, 5, 6]) {
    m.add(`ws_key_mod_${col}`, new THREE.BoxGeometry(0.03, 0.01, 0.026), 'warmPaper', {
      position: [-0.14 + col * keyPitch, 0.945, 0.284],
    });
  }
  m.add('ws_mouse', chamferBox(0.058, 0.022, 0.095, 0.01), 'warmPaper', { position: [0.24, 0.929, 0.22] });

  // Monitor on a hinged stand with a raised rear cover
  m.add('ws_mon_stand', chamferBox(0.34, 0.016, 0.2, 0.006), 'warmAluminum', { position: [-0.15, 0.918, -0.36] });
  m.add('ws_mon_neck', chamferBox(0.06, 0.4, 0.028, 0.008), 'warmAluminum', { position: [-0.15, 1.12, -0.36] });
  m.add('ws_mon_hinge', chamferPrism(0.022, 0.022, 0.12, 8, 0.004), 'darkAnodized', {
    position: [-0.15, 1.3, -0.335],
    rotation: [0, 0, Math.PI / 2],
  });
  m.add('ws_mon_frame', chamferBox(1.48, 0.78, 0.045, 0.012), 'darkAnodized', { position: [-0.15, 1.4, -0.28] });
  m.add('ws_mon_back', chamferBox(1.2, 0.5, 0.02, 0.006), 'warmAluminum', { position: [-0.15, 1.4, -0.31] });
  m.add('ws_mon_screen', new THREE.PlaneGeometry(1.42, 0.72), 'screenWorkstation', {
    position: [-0.15, 1.4, -0.255],
    flipUvY: true,
  });

  // Secondary angled telemetry display on a clamp post
  m.add('ws_side_clamp', chamferBox(0.08, 0.04, 0.08, 0.008), 'darkAnodized', { position: [0.44, 0.93, -0.33] });
  m.add('ws_side_post', chamferPrism(0.018, 0.022, 0.4, 8, 0.004), 'warmAluminum', { position: [0.44, 1.13, -0.33] });
  m.add('ws_side_arm', chamferBox(0.28, 0.035, 0.035, 0.008), 'warmAluminum', {
    position: [0.56, 1.32, -0.28],
    rotation: [0, -0.35, 0],
  });
  m.add('ws_side_frame', chamferBox(0.7, 0.5, 0.04, 0.01), 'darkAnodized', {
    position: [0.88, 1.34, -0.14],
    rotation: [0, -0.42, 0],
  });
  m.add('ws_side_screen', new THREE.PlaneGeometry(0.64, 0.44), 'screenUplanner', {
    position: [0.87, 1.34, -0.118],
    rotation: [0, -0.42, 0],
    flipUvY: true,
  });

  // Small form factor workstation with top vents, copper accent and power LED
  m.add('ws_pc_case', chamferBox(0.32, 0.52, 0.52, 0.016), 'darkAnodized', { position: [-1.02, 1.17, -0.16] });
  m.add('ws_pc_front', chamferBox(0.28, 0.48, 0.02, 0.006), 'warmAluminum', { position: [-1.02, 1.17, 0.1] });
  m.add('ws_pc_accent', chamferBox(0.02, 0.36, 0.025, 0.004), 'satinCopper', { position: [-0.88, 1.17, 0.1] });
  for (let i = 0; i < 5; i++) {
    m.add(`ws_pc_vent_${i}`, new THREE.BoxGeometry(0.22, 0.006, 0.018), 'basaltPlinth', {
      position: [-1.02, 1.432, -0.32 + i * 0.06],
    });
  }
  m.add('ws_power_led', chamferBox(0.018, 0.018, 0.006, 0.002), 'ledSage', {
    position: [-1.1, 1.38, 0.112],
  }, { node: 'ws_power_led', emitter: true });

  // Architect lamp leaning over the keyboard
  m.add('ws_lamp_base', chamferPrism(0.075, 0.085, 0.022, 12, 0.006), 'darkAnodized', { position: [1.0, 0.921, 0.3] });
  m.add('ws_lamp_arm_low', chamferBox(0.016, 0.36, 0.016, 0.004), 'warmAluminum', {
    position: [0.938, 1.099, 0.3],
    rotation: [0, 0, 0.35],
  });
  m.add('ws_lamp_joint', chamferPrism(0.018, 0.018, 0.03, 8, 0.003), 'satinCopper', {
    position: [0.877, 1.268, 0.3],
    rotation: [Math.PI / 2, 0, 0],
  });
  m.add('ws_lamp_arm_up', chamferBox(0.016, 0.3, 0.016, 0.004), 'warmAluminum', {
    position: [0.736, 1.319, 0.3],
    rotation: [0, 0, 1.224],
  });
  m.add('ws_lamp_shade', chamferPrism(0.022, 0.07, 0.1, 12, 0.004), 'darkAnodized', { position: [0.58, 1.33, 0.3] });
  m.add('ws_lamp_bulb', chamferPrism(0.05, 0.05, 0.006, 12), 'lampBulb', { position: [0.58, 1.279, 0.3] });

  // Mug and sketchbook with copper pen
  m.add('ws_mug', chamferPrism(0.038, 0.034, 0.085, 12, 0.004), 'warmPaper', { position: [0.75, 0.9525, 0.05] });
  m.add('ws_mug_coffee', chamferPrism(0.033, 0.033, 0.004, 12), 'basaltPlinth', { position: [0.75, 0.991, 0.05] });
  m.add('ws_mug_handle', chamferBox(0.012, 0.045, 0.034, 0.004), 'warmPaper', { position: [0.795, 0.955, 0.05] });
  m.add('ws_book_cover_low', chamferBox(0.22, 0.006, 0.3, 0.002), 'darkAnodized', {
    position: [-0.82, 0.913, 0.28],
    rotation: [0, 0.18, 0],
  });
  m.add('ws_book_pages', chamferBox(0.21, 0.01, 0.29, 0.002), 'warmPaper', {
    position: [-0.82, 0.921, 0.28],
    rotation: [0, 0.18, 0],
  });
  m.add('ws_book_cover_top', chamferBox(0.22, 0.006, 0.3, 0.002), 'darkAnodized', {
    position: [-0.82, 0.929, 0.28],
    rotation: [0, 0.18, 0],
  });
  m.add('ws_pen', chamferPrism(0.006, 0.006, 0.16, 6), 'satinCopper', {
    position: [-0.6, 0.917, 0.33],
    rotation: [0, 0.5, Math.PI / 2],
  });
}

function buildUplannerDatacenter(m) {
  addArchitecturalPlinth(m, 'up', 1.85, 'warmAluminum');

  // 42U cabinet: kick plate, body, crown, front rails and ribbed side panels
  m.add('up_rack_kick', chamferBox(1.2, 0.07, 1.02, 0.01), 'basaltPlinth', { position: [0, 0.2175, -0.14] });
  m.add('up_rack_body', chamferBox(1.16, 2.25, 0.98, 0.022), 'darkAnodized', { position: [0, 1.375, -0.14] });
  m.add('up_rack_crown', chamferBox(1.24, 0.09, 1.06, 0.014), 'warmAluminum', { position: [0, 2.54, -0.14] });
  for (const x of [-0.55, 0.55]) {
    m.add(`up_rail_${x}`, chamferBox(0.05, 2.2, 0.05, 0.01), 'warmAluminum', { position: [x, 1.37, 0.36] });
  }
  for (const x of [-0.585, 0.585]) {
    for (let i = 0; i < 6; i++) {
      m.add(`up_rib_${x}_${i}`, chamferBox(0.012, 1.9, 0.04, 0.004), 'basaltPlinth', {
        position: [x, 1.37, -0.52 + i * 0.14],
      });
    }
  }

  // Six blade servers with vent slots, pull handles and blinking status LEDs
  for (let i = 0; i < 6; i++) {
    const y = 0.52 + i * 0.31;
    m.add(`up_blade_${i}`, chamferBox(0.98, 0.2, 0.05, 0.008), 'basaltPlinth', { position: [0, y, 0.36] });
    m.add(`up_trim_${i}`, chamferBox(0.92, 0.012, 0.012, 0.003), 'warmAluminum', { position: [0, y + 0.08, 0.392] });
    for (let k = 0; k < 7; k++) {
      m.add(`up_vent_${i}_${k}`, new THREE.BoxGeometry(0.07, 0.11, 0.008), 'darkAnodized', {
        position: [-0.4 + k * 0.1, y - 0.01, 0.388],
      });
    }
    for (const hx of [-0.455, 0.455]) {
      m.add(`up_handle_${i}_${hx}`, chamferBox(0.03, 0.14, 0.02, 0.005), 'warmAluminum', {
        position: [hx, y, 0.395],
      });
    }
    for (let k = 0; k < 3; k++) {
      const isCopper = k === 2;
      m.add(`up_led_${i}_${k}`, chamferBox(0.022, 0.014, 0.01, 0.003), isCopper ? 'ledCopper' : 'ledSage', {
        position: [0.29 + k * 0.045, y + 0.035, 0.39],
      }, { node: isCopper ? 'up_leds_copper' : 'up_leds_sage', emitter: true });
    }
  }

  // Cable tray on the crown and copper junction box feeding the GLSL conduit
  m.add('up_tray', chamferBox(0.36, 0.03, 0.9, 0.006), 'warmAluminum', { position: [0, 2.6, -0.14] });
  for (const x of [-0.08, 0, 0.08]) {
    m.add(`up_cable_${x}`, chamferPrism(0.018, 0.018, 0.86, 6), 'satinCopper', {
      position: [x, 2.632, -0.14],
      rotation: [Math.PI / 2, 0, 0],
    });
  }
  m.add('up_junction', chamferBox(0.1, 0.2, 0.18, 0.01), 'satinCopper', { position: [0.63, 0.88, 0.12] });

  // Cantilevered ETL inspection console with rear housing and keyboard shelf
  const consolePos = [-1.06, 1.24, 0.5];
  const consoleRot = [-0.22, 0.32, 0];
  m.add('up_console_foot', chamferPrism(0.18, 0.22, 0.05, 8, 0.008), 'warmAluminum', { position: [-1.06, 0.2075, 0.5] });
  m.add('up_console_post', chamferPrism(0.042, 0.055, 0.98, 12, 0.006), 'darkAnodized', { position: [-1.06, 0.7, 0.5] });
  m.add('up_console_frame', chamferBox(1.08, 0.58, 0.045, 0.012), 'warmAluminum', {
    position: consolePos,
    rotation: consoleRot,
  });
  m.add('up_console_housing', chamferBox(0.6, 0.34, 0.05, 0.01), 'darkAnodized', {
    position: offsetAlong(consolePos, consoleRot, [0, 0, -0.045]),
    rotation: consoleRot,
  });
  m.add('up_console_screen', new THREE.PlaneGeometry(1.0, 0.5), 'screenUplanner', {
    position: [-1.052, 1.244, 0.525],
    rotation: consoleRot,
    flipUvY: true,
  });
  m.add('up_console_shelf', chamferBox(0.6, 0.02, 0.22, 0.006), 'warmAluminum', {
    position: [-1.0, 0.95, 0.68],
    rotation: [0.1, 0.32, 0],
  });
}

function buildGssMobile(m) {
  addArchitecturalPlinth(m, 'gss', 1.52, 'satinCopper');

  // Machined pedestal with cradle
  m.add('gss_pedestal_base', chamferPrism(0.32, 0.42, 0.16, 8, 0.015), 'warmAluminum', { position: [0, 0.26, 0] });
  m.add('gss_pedestal_stem', chamferBox(0.22, 0.68, 0.16, 0.014), 'darkAnodized', { position: [0, 0.64, -0.05] });

  const phonePos = [0, 1.6, 0];
  const tilt = [-0.22, -0.2, 0];
  m.add('gss_cradle', chamferBox(0.56, 0.05, 0.16, 0.01), 'warmAluminum', {
    position: offsetAlong(phonePos, tilt, [0, -0.86, 0.0]),
    rotation: tilt,
  });
  m.add('gss_cradle_lip', chamferBox(0.56, 0.07, 0.02, 0.006), 'warmAluminum', {
    position: offsetAlong(phonePos, tilt, [0, -0.83, 0.06]),
    rotation: tilt,
  });

  // Phone: rounded aluminum body, bezel, side keys and screen
  m.add('gss_phone_body', new RoundedBoxGeometry(0.86, 1.66, 0.065, 2, 0.032), 'warmAluminum', {
    position: phonePos,
    rotation: tilt,
  });
  m.add('gss_phone_bezel', chamferBox(0.8, 1.58, 0.02, 0.006), 'darkAnodized', {
    position: [0, 1.6, 0.03],
    rotation: tilt,
  });
  m.add('gss_phone_screen', new THREE.PlaneGeometry(0.74, 1.48), 'screenGss', {
    position: [-0.01, 1.602, 0.043],
    rotation: tilt,
    flipUvY: true,
  });
  for (const [i, y] of [0.42, 0.26].entries()) {
    m.add(`gss_phone_key_${i}`, chamferBox(0.014, 0.12, 0.03, 0.004), 'darkAnodized', {
      position: offsetAlong(phonePos, tilt, [0.434, y, 0]),
      rotation: tilt,
    });
  }

  // Auth / REST / Sync hardware modules on copper bus bars
  const modules = [
    { name: 'gss_mod_auth', pos: [-0.95, 0.42, 0.15], busPos: [-0.48, 0.21, 0.08], rotY: -0.15, mat: 'satinCopper', led: 'ledCopper' },
    { name: 'gss_mod_rest', pos: [0.95, 0.42, 0.1], busPos: [0.48, 0.21, 0.05], rotY: 0.1, mat: 'warmAluminum', led: 'ledSage' },
    { name: 'gss_mod_sync', pos: [0.58, 0.38, 0.78], busPos: [0.29, 0.21, 0.39], rotY: 0.85, mat: 'sageStatus', led: 'ledSage' },
  ];
  for (const mod of modules) {
    const [x, y, z] = mod.pos;
    m.add(`${mod.name}_bus`, chamferBox(0.95, 0.03, 0.06, 0.008), 'satinCopper', {
      position: mod.busPos,
      rotation: [0, mod.rotY, 0],
    });
    m.add(`${mod.name}_block`, chamferPrism(0.18, 0.21, 0.38, 8, 0.012), 'darkAnodized', { position: mod.pos });
    m.add(`${mod.name}_band`, chamferPrism(0.214, 0.214, 0.024, 8, 0.004), 'satinCopper', { position: [x, y - 0.05, z] });
    m.add(`${mod.name}_cap`, chamferPrism(0.15, 0.18, 0.06, 8, 0.008), mod.mat, { position: [x, y + 0.22, z] });
    m.add(`${mod.name}_led`, chamferPrism(0.045, 0.045, 0.016, 8, 0.003), mod.led, {
      position: [x, y + 0.258, z],
    }, { node: mod.led === 'ledSage' ? 'gss_leds_sage' : 'gss_leds_copper', emitter: true });
  }
}

function buildSkillsHub(m) {
  addArchitecturalPlinth(m, 'sk', 2.2, 'satinCopper');

  // Four stepped monoliths (Software, Data, Cloud, AI) with inlaid copper bands
  const pillars = [
    { pos: [-1.18, 0.65], w: 0.44, h: 1.15, cap: 'satinCopper' },
    { pos: [1.18, 0.65], w: 0.46, h: 1.48, cap: 'warmAluminum' },
    { pos: [-1.18, -0.78], w: 0.48, h: 1.72, cap: 'sageStatus' },
    { pos: [1.18, -0.78], w: 0.42, h: 1.32, cap: 'satinCopper' },
  ];
  pillars.forEach((p, idx) => {
    const [x, z] = p.pos;
    const base = 0.2325;
    m.add(`sk_plinth_${idx}`, chamferBox(p.w + 0.12, 0.05, p.w + 0.12, 0.01), 'basaltPlinth', { position: [x, 0.2075, z] });
    m.add(`sk_pillar_${idx}`, chamferBox(p.w, p.h, p.w, 0.018), 'darkAnodized', { position: [x, base + p.h / 2, z] });
    for (const f of [0.62, 0.8]) {
      m.add(`sk_band_${idx}_${f}`, chamferBox(p.w + 0.008, 0.014, p.w + 0.008, 0.004), 'satinCopper', {
        position: [x, base + p.h * f, z],
      });
    }
    m.add(`sk_collar_${idx}`, chamferBox(p.w + 0.06, 0.07, p.w + 0.06, 0.012), p.cap, { position: [x, base + p.h + 0.035, z] });
    m.add(`sk_glyph_${idx}`, chamferBox(p.w * 0.5, 0.06, p.w * 0.5, 0.01), 'warmAluminum', {
      position: [x, base + p.h + 0.1, z],
    });
  });

  // Central tapered octagonal column with six chronological plates (2021 to 2026)
  m.add('sk_totem_base', chamferPrism(0.42, 0.46, 0.08, 8, 0.01), 'basaltPlinth', { position: [0, 0.2225, -0.05] });
  m.add('sk_totem_core', chamferPrism(0.24, 0.36, 2.05, 8, 0.02), 'warmAluminum', { position: [0, 1.2, -0.05] });
  for (let r = 0; r < 6; r++) {
    const rad = 0.44 - r * 0.024;
    m.add(`sk_cert_plate_${r}`, chamferPrism(rad, rad, 0.05, 8, 0.008), r === 5 ? 'copperBeacon' : 'satinCopper', {
      position: [0, 0.52 + r * 0.29, -0.05],
    });
  }
}

function buildProjectsStage(m) {
  addArchitecturalPlinth(m, 'pr', 2.2, 'satinCopper');

  // Shared gallery bench with copper nameplate
  m.add('pr_bench', chamferBox(3.2, 0.24, 1.28, 0.02), 'basaltPlinth', { position: [0, 0.3, 0] });
  m.add('pr_bench_trim', chamferBox(3.24, 0.03, 1.32, 0.008), 'warmAluminum', { position: [0, 0.43, 0] });
  m.add('pr_plaque', chamferBox(0.5, 0.08, 0.01, 0.004), 'satinCopper', { position: [0, 0.3, 0.645] });

  // Left: Web 3D gimbal sculpture (two rings and a faceted core animate at runtime)
  const center = [-0.88, 1.24, 0.04];
  m.add('pr_gimbal_base', chamferBox(0.72, 0.14, 0.72, 0.016), 'darkAnodized', { position: [-0.88, 0.51, 0.04] });
  for (const x of [-1.2, -0.56]) {
    m.add(`pr_gimbal_post_${x}`, chamferBox(0.06, 0.92, 0.08, 0.01), 'warmAluminum', { position: [x, 1.0, 0.04] });
    m.add(`pr_gimbal_cap_${x}`, chamferPrism(0.04, 0.045, 0.04, 8, 0.006), 'satinCopper', { position: [x, 1.48, 0.04] });
  }
  for (const x of [-1.155, -0.605]) {
    m.add(`pr_gimbal_stub_${x}`, chamferPrism(0.018, 0.018, 0.05, 8), 'satinCopper', {
      position: [x, center[1], center[2]],
      rotation: [0, 0, Math.PI / 2],
    });
  }
  m.add('pr_ring_outer', faceted(new THREE.TorusGeometry(0.27, 0.013, 4, 28)), 'satinCopper', { position: center }, {
    node: 'pr_ring_outer',
    pivot: true,
  });
  m.add('pr_ring_inner', faceted(new THREE.TorusGeometry(0.215, 0.011, 4, 24)), 'warmAluminum', { position: center }, {
    node: 'pr_ring_inner',
    pivot: true,
  });
  m.add('pr_web3d_core', faceted(new THREE.IcosahedronGeometry(0.15, 1)), 'warmPaper', { position: center }, {
    node: 'pr_web3d_core',
    pivot: true,
  });

  // Right: 3-stage data manifold (ingestion, Polars, API). Stage 2 is the
  // interactive node rendered by the app so it can be selected on its own.
  m.add('pr_data_subbase', chamferBox(0.92, 0.12, 0.72, 0.014), 'darkAnodized', { position: [0.88, 0.5, -0.02] });
  m.add('pr_stage_1', chamferBox(0.46, 0.28, 0.46, 0.016), 'warmAluminum', { position: [0.88, 0.72, -0.02] });
  for (let i = 0; i < 3; i++) {
    m.add(`pr_stage_1_slot_${i}`, new THREE.BoxGeometry(0.3, 0.018, 0.006), 'darkAnodized', {
      position: [0.88, 0.66 + i * 0.05, 0.212],
    });
  }
  const pipes = [
    { y: 0.96, r: 0.07, flanges: [0.87, 1.05] },
    { y: 1.4, r: 0.06, flanges: [1.315, 1.485] },
  ];
  pipes.forEach((pipe, i) => {
    m.add(`pr_pipe_${i}`, chamferPrism(pipe.r, pipe.r, 0.2, 12, 0.006), 'satinCopper', { position: [0.88, pipe.y, -0.02] });
    for (const fy of pipe.flanges) {
      m.add(`pr_flange_${i}_${fy}`, chamferPrism(pipe.r + 0.025, pipe.r + 0.025, 0.02, 12, 0.004), 'darkAnodized', {
        position: [0.88, fy, -0.02],
      });
    }
  });
  m.add('pr_stage_3', chamferBox(0.32, 0.22, 0.32, 0.014), 'darkAnodized', { position: [0.88, 1.6, -0.02] });
  m.add('pr_status_led', chamferBox(0.1, 0.02, 0.1, 0.005), 'ledSage', { position: [0.88, 1.72, -0.02] }, {
    node: 'pr_status_led',
    emitter: true,
  });
}

function buildContactBeacon(m) {
  addArchitecturalPlinth(m, 'ct', 1.85, 'satinCopper');

  // Lectern with inlaid copper lines and resume dossier on an angled ledge
  m.add('ct_lectern_base', chamferBox(1.56, 0.72, 0.72, 0.02), 'darkAnodized', { position: [0, 0.54, 0] });
  for (const y of [0.32, 0.78]) {
    m.add(`ct_lectern_line_${y}`, chamferBox(1.4, 0.01, 0.01, 0.003), 'satinCopper', { position: [0, y, 0.362] });
  }
  m.add('ct_lectern_trim', chamferBox(1.6, 0.03, 0.76, 0.008), 'warmAluminum', { position: [0, 0.915, 0] });

  const cvPos = [-0.28, 1.54, 0.08];
  const cvTilt = [-0.26, 0.12, 0];
  m.add('ct_cv_backing', chamferBox(0.92, 1.22, 0.035, 0.01), 'warmAluminum', { position: cvPos, rotation: cvTilt });
  m.add('ct_cv_sheet', new THREE.PlaneGeometry(0.84, 1.16), 'screenContactCv', {
    position: [-0.275, 1.545, 0.101],
    rotation: cvTilt,
    flipUvY: true,
  });
  m.add('ct_cv_ledge', chamferBox(0.9, 0.03, 0.06, 0.006), 'satinCopper', {
    position: offsetAlong(cvPos, cvTilt, [0, -0.6, 0.035]),
    rotation: cvTilt,
  });

  // Loose sheets and a copper pen on the lectern
  for (let i = 0; i < 3; i++) {
    m.add(`ct_sheet_${i}`, chamferBox(0.3, 0.005, 0.4, 0.002), 'warmPaper', {
      position: [0.22 + i * 0.012, 0.934 + i * 0.006, 0.14],
      rotation: [0, 0.08 * i - 0.06, 0],
    });
  }
  m.add('ct_pen', chamferPrism(0.007, 0.007, 0.15, 6), 'satinCopper', {
    position: [0.24, 0.958, 0.3],
    rotation: chainRotation([0, 0.4, 0], [0, 0, Math.PI / 2]),
  });

  // Resonator mast with stabilizer fins, beacon lens and orbiting halo ring
  m.add('ct_mast_collar', chamferPrism(0.12, 0.16, 0.12, 8, 0.01), 'satinCopper', { position: [0.56, 0.98, -0.08] });
  m.add('ct_mast_shaft', chamferPrism(0.038, 0.05, 1.18, 12, 0.006), 'warmAluminum', { position: [0.56, 1.62, -0.08] });
  for (let k = 0; k < 4; k++) {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4;
    m.add(`ct_fin_${k}`, chamferBox(0.08, 0.18, 0.006, 0.002), 'darkAnodized', {
      position: [0.56 + Math.cos(angle) * 0.075, 2.0, -0.08 + Math.sin(angle) * 0.075],
      rotation: [0, -angle, 0],
    });
  }
  m.add('ct_beacon_housing', chamferPrism(0.11, 0.11, 0.1, 12, 0.008), 'darkAnodized', { position: [0.56, 2.24, -0.08] });
  m.add('ct_beacon_lens', chamferPrism(0.09, 0.09, 0.09, 12, 0.01), 'beaconLens', { position: [0.56, 2.33, -0.08] }, {
    node: 'ct_beacon_lens',
  });
  m.add('ct_beacon_cap', chamferPrism(0.05, 0.08, 0.03, 12, 0.004), 'darkAnodized', { position: [0.56, 2.39, -0.08] });
  m.add('ct_beacon_ring', faceted(new THREE.TorusGeometry(0.17, 0.008, 4, 28)), 'satinCopper', {
    position: [0.56, 2.33, -0.08],
    rotation: [Math.PI / 2 + 0.28, 0, 0],
  }, { node: 'ct_beacon_ring', pivot: true });
}

// ---------------------------------------------------------------------------
// glTF assembly + optimization (DRACO geometry, WebP textures)
// ---------------------------------------------------------------------------

function createModelDocument(name, nodes, pbr, screens, aoPng) {
  const doc = new Document();
  const buffer = doc.createBuffer('main');
  const scene = doc.createScene(name);
  const mats = createMaterialsContext(doc, pbr, screens, aoPng);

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
    node.matrix.decompose(t, q, s);
    const gltfNode = doc
      .createNode(node.name)
      .setMesh(mesh)
      .setTranslation([t.x, t.y, t.z])
      .setRotation([q.x, q.y, q.z, q.w])
      .setScale([s.x, s.y, s.z]);
    scene.addChild(gltfNode);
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

async function generateStudioCubemap() {
  const cubemapDir = path.join(ROOT, 'public', 'cubemap', 'studio');
  fs.mkdirSync(cubemapDir, { recursive: true });

  const faces = {
    py: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#2A2723"/>
      <rect x="28" y="28" width="200" height="200" rx="18" fill="#FFF4E4" fill-opacity="0.88"/>
      <rect x="52" y="52" width="152" height="152" rx="10" fill="#FFFFFF"/>
    </svg>`,
    ny: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#141311"/>
      <rect x="16" y="16" width="224" height="224" fill="#1C1A17"/>
    </svg>`,
    px: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#36322C"/>
          <stop offset="55%" stop-color="#22201C"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="20" y="36" width="216" height="28" rx="4" fill="#F5E6D3" fill-opacity="0.65"/>
      <rect x="40" y="116" width="176" height="6" fill="#EB8647" fill-opacity="0.45"/>
    </svg>`,
    nx: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#33373E"/>
          <stop offset="55%" stop-color="#202226"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="24" y="42" width="208" height="24" rx="4" fill="#DCE4EE" fill-opacity="0.58"/>
    </svg>`,
    pz: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#35312B"/>
          <stop offset="60%" stop-color="#1E1C19"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="32" y="34" width="192" height="22" rx="4" fill="#F3EFE6" fill-opacity="0.52"/>
    </svg>`,
    nz: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2F2C27"/>
          <stop offset="60%" stop-color="#1B1A17"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="48" y="44" width="160" height="18" rx="4" fill="#E8D7C3" fill-opacity="0.44"/>
    </svg>`,
  };

  for (const [name, svg] of Object.entries(faces)) {
    await sharp(Buffer.from(svg)).png().toFile(path.join(cubemapDir, `${name}.png`));
  }
  console.log('[cubemap] Generated 6-face architectural studio cubemap in public/cubemap/studio/');
}

async function generateFloorStonePbr() {
  const size = 512;
  const albedoRaw = Buffer.alloc(size * size * 4);
  const roughRaw = Buffer.alloc(size * size * 4);
  const normalRaw = Buffer.alloc(size * size * 4);
  const aoRaw = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    const tileY = y % 128;
    const mortarY = tileY < 3 || tileY > 125;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const tileX = x % 128;
      const mortarX = tileX < 3 || tileX > 125;
      const isJoint = mortarX || mortarY;

      const wave =
        Math.sin(x * 0.045 + y * 0.02) * 5 +
        Math.cos(x * 0.11 - y * 0.09) * 3 +
        Math.sin((x + y) * 0.23) * 2;

      const val = isJoint ? 168 : Math.max(175, Math.min(242, Math.round(212 + wave)));
      albedoRaw[idx] = val;
      albedoRaw[idx + 1] = val - 3;
      albedoRaw[idx + 2] = val - 8;
      albedoRaw[idx + 3] = 255;

      const rVal = isJoint ? 228 : Math.max(135, Math.min(215, Math.round(176 - wave * 1.6)));
      roughRaw[idx] = rVal;
      roughRaw[idx + 1] = rVal;
      roughRaw[idx + 2] = rVal;
      roughRaw[idx + 3] = 255;

      const nx = isJoint ? (mortarX ? 108 : 128) : Math.round(128 + Math.cos(x * 0.15) * 7);
      const ny = isJoint ? (mortarY ? 108 : 128) : Math.round(128 + Math.sin(y * 0.15) * 7);
      normalRaw[idx] = nx;
      normalRaw[idx + 1] = ny;
      normalRaw[idx + 2] = 250;
      normalRaw[idx + 3] = 255;

      const ao = isJoint ? 132 : Math.round(224 + Math.sin(x * 0.05) * 10);
      aoRaw[idx] = ao;
      aoRaw[idx + 1] = ao;
      aoRaw[idx + 2] = ao;
      aoRaw[idx + 3] = 255;
    }
  }

  await sharp(albedoRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(PBR_DIR, 'stone-albedo.webp'));
  await sharp(roughRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(PBR_DIR, 'stone-roughness.webp'));
  await sharp(normalRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(PBR_DIR, 'stone-normal.webp'));
  await sharp(aoRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(PBR_DIR, 'stone-ao.webp'));

  console.log('[pbr] Generated 512x512 honed stone floor PBR maps (WebP)');
}

async function generateOgCoverCard() {
  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#11100E"/>
    <rect x="44" y="44" width="1112" height="542" rx="10" fill="#161513" stroke="#34312B" stroke-width="2"/>
    <rect x="44" y="44" width="1112" height="6" fill="#EB8647"/>

    <text x="96" y="132" fill="#EB8647" font-family="monospace" font-size="18" font-weight="600">PORTAFOLIO INTERACTIVO WEB 3D · CALI, COLOMBIA</text>
    <text x="96" y="218" fill="#F3EFE6" font-family="Georgia, serif" font-size="64" font-weight="600">Junior Orlando Cantor Arévalo</text>
    <text x="96" y="274" fill="#B5AFA4" font-family="sans-serif" font-size="28">Ingeniería de Sistemas · Software Full-Stack, Ingeniería de Datos y WebGL2</text>

    <line x1="96" y1="318" x2="1104" y2="318" stroke="#34312B" stroke-width="2"/>

    <g transform="translate(96, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#EB8647" font-family="monospace" font-size="15">01 EXPERIENCIA EN DATOS</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Uplanner</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">Airflow · Polars · Streamlit</text>
    </g>

    <g transform="translate(444, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#5CB88D" font-family="monospace" font-size="15">02 DESARROLLO MÓVIL Y REST</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Global System Solutions</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">APIs REST · Auth · Producción</text>
    </g>

    <g transform="translate(792, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#EB8647" font-family="monospace" font-size="15">03 FORMACIÓN Y ARQUITECTURA</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Universidad del Valle</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">React · Three.js · AWS · GCP</text>
    </g>

    <text x="96" y="542" fill="#B5AFA4" font-family="monospace" font-size="17">linkedin.com/in/junior-cantor-arevalo · github.com/cantor11 · junior.cantor11@gmail.com</text>
  </svg>`;

  await sharp(Buffer.from(ogSvg))
    .png()
    .toFile(path.join(ROOT, 'public', 'og-cover.png'));
  console.log('[seo] Generated 1200x630 Open Graph cover at public/og-cover.png');
}

async function main() {
  copyDracoDecoders();
  await generateStudioCubemap();
  await generateFloorStonePbr();
  await generateOgCoverCard();
  const screens = await prepareScreenTextures();
  const pbr = await generatePbrTextures();

  await buildAndOptimize('workstation', buildWorkstation, pbr, screens);
  await buildAndOptimize('uplanner-datacenter', buildUplannerDatacenter, pbr, screens);
  await buildAndOptimize('gss-mobile', buildGssMobile, pbr, screens);
  await buildAndOptimize('skills-hub', buildSkillsHub, pbr, screens);
  await buildAndOptimize('projects-stage', buildProjectsStage, pbr, screens);
  await buildAndOptimize('contact-beacon', buildContactBeacon, pbr, screens);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

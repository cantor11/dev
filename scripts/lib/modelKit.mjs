import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Low-poly modelling kit shared by the asset pipeline (build-assets.mjs) and
 * the collision audit (audit-models.mjs): flat-shaded chamfered primitives
 * and the ModelBuilder that merges static parts per material.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(value) {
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
export function chamferBox(w, h, d, bevel = 0.012) {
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
export function chamferPrism(rTop, rBot, h, segments = 8, bevel = 0, angleOffset = Math.PI / segments) {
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
export function faceted(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}

export function normalizeGeometry(geometry, flipUvY = false) {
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

export function toQuaternion(rotation) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
}

export function composeMatrix({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 } = {}) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    toQuaternion(rotation),
    new THREE.Vector3(...s),
  );
}

/** World position of a point expressed in the local frame of a rotated part. */
export function offsetAlong(position, rotation, local) {
  const v = new THREE.Vector3(...local).applyQuaternion(toQuaternion(rotation));
  return [position[0] + v.x, position[1] + v.y, position[2] + v.z];
}

/** Transform for a part whose local Y axis spans from p1 to p2 (struts, legs). */
export function alignBetween(p1, p2) {
  const a = new THREE.Vector3(...p1);
  const b = new THREE.Vector3(...p2);
  const direction = b.clone().sub(a);
  const length = direction.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const mid = a.add(b).multiplyScalar(0.5);
  return { position: [mid.x, mid.y, mid.z], rotation: [e.x, e.y, e.z], length };
}

/** Applies `inner` in the local frame of `outer` (outer * inner). */
export function chainRotation(outer, inner) {
  const q = toQuaternion(outer).multiply(toQuaternion(inner));
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
}

/**
 * Collects model parts in model space (y = 0 is the floor).
 *
 * - Static parts are merged per material: one draw call per material.
 * - `node` keeps parts in their own named mesh so the app can find them.
 * - `pivot: [x, y, z]` puts that node's origin at the pivot, so rotating the
 *   node in the app spins it around that point.
 * - `parent` nests a node under another one (a gimbal ring inside its frame);
 *   the glTF stores the transform relative to the parent.
 * - `auditOnly` parts exist only for the collision audit (e.g. a piece the
 *   app renders in React) and are never exported.
 */
export class ModelBuilder {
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
      pivot: options.pivot ?? null,
      parent: options.parent ?? null,
      auditOnly: Boolean(options.auditOnly),
    });
    return this;
  }

  finalize() {
    const groups = new Map();

    for (const part of this.parts) {
      if (part.auditOnly) continue;
      const key = part.node ?? `${this.name}_${part.material}`;
      if (!groups.has(key)) {
        groups.set(key, { material: part.material, list: [], pivot: null, parent: null });
      }
      const group = groups.get(key);
      if (group.material !== part.material) {
        throw new Error(`Node ${key} mixes materials ${group.material} and ${part.material}`);
      }
      if (part.pivot) group.pivot = part.pivot;
      if (part.parent) group.parent = part.parent;
      group.list.push(part.geometry.clone().applyMatrix4(part.matrix));
    }

    const nodes = [...groups.entries()].map(([name, group]) => {
      const matrix = group.pivot
        ? new THREE.Matrix4().makeTranslation(group.pivot[0], group.pivot[1], group.pivot[2])
        : new THREE.Matrix4();
      const toLocal = matrix.clone().invert();
      const geometry = mergeGeometries(
        group.list.map((g) => g.applyMatrix4(toLocal)),
        false,
      );
      return { name, geometry, material: group.material, matrix, parent: group.parent };
    });

    // `matrix` stays in model space (used by the AO bake); `localMatrix` is
    // what the glTF node stores under its parent
    const byName = new Map(nodes.map((node) => [node.name, node]));
    for (const node of nodes) {
      const parent = node.parent ? byName.get(node.parent) : null;
      if (node.parent && !parent) throw new Error(`Unknown parent node ${node.parent}`);
      node.localMatrix = parent
        ? parent.matrix.clone().invert().multiply(node.matrix)
        : node.matrix.clone();
    }
    return nodes;
  }
}

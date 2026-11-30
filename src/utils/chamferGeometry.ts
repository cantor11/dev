import * as THREE from 'three';

/**
 * Runtime counterpart of the chamfered topology generated in
 * scripts/build-assets.mjs, used by interactive pieces rendered directly in
 * React so they share the faceted, machined look of the baked models.
 */

function polygonsToGeometry(polygons: THREE.Vector3[][]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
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
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2),
  );
  return geometry;
}

/** Box with a single flat chamfer on its 12 edges (44 triangles). */
export function createChamferBoxGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.012,
): THREE.BufferGeometry {
  const hx = width / 2;
  const hy = height / 2;
  const hz = depth / 2;
  const e = Math.min(bevel, hx * 0.45, hy * 0.45, hz * 0.45);
  const V = (sx: number, sy: number, sz: number, axis: 'x' | 'y' | 'z') =>
    new THREE.Vector3(
      axis === 'x' ? sx * hx : sx * (hx - e),
      axis === 'y' ? sy * hy : sy * (hy - e),
      axis === 'z' ? sz * hz : sz * (hz - e),
    );
  const S = [-1, 1];
  const polys: THREE.Vector3[][] = [];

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

/** Faceted prism or frustum with optional chamfered rims (vertical axis). */
export function createChamferPrismGeometry(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments = 8,
  bevel = 0,
): THREE.BufferGeometry {
  const hy = height / 2;
  const e = Math.min(bevel, hy * 0.45, Math.min(radiusTop, radiusBottom) * 0.45);
  const rings: [number, number][] =
    e > 0
      ? [
          [-hy, radiusBottom - e],
          [-hy + e, radiusBottom],
          [hy - e, radiusTop],
          [hy, radiusTop - e],
        ]
      : [
          [-hy, radiusBottom],
          [hy, radiusTop],
        ];
  const offset = Math.PI / segments;
  const ringPoints = rings.map(([y, r]) =>
    Array.from({ length: segments }, (_, i) => {
      const t = offset + (i / segments) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
    }),
  );
  const polys: THREE.Vector3[][] = [ringPoints[0], ringPoints[ringPoints.length - 1]];
  for (let k = 0; k < ringPoints.length - 1; k++) {
    const a = ringPoints[k];
    const b = ringPoints[k + 1];
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      polys.push([a[i], a[j], b[j], b[i]]);
    }
  }
  return polygonsToGeometry(polys);
}

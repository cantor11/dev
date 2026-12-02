import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Merges indexed and non-indexed geometries without leaking intermediate
 * non-indexed clones, and disposes every source geometry in `list`.
 */
export function mergeIndexedGeometries(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const converted: THREE.BufferGeometry[] = [];
  const prepared = list.map((geo) => {
    if (!geo.index) return geo;
    const clone = geo.toNonIndexed();
    converted.push(clone);
    return clone;
  });
  const merged = mergeGeometries(prepared);
  for (const geo of converted) geo.dispose();
  for (const geo of list) geo.dispose();
  return merged ?? new THREE.BoxGeometry();
}

/** Orients and centres a Y-aligned primitive geometry between points `from` and `to`. */
function orientBetween(geo: THREE.BufferGeometry, from: THREE.Vector3, to: THREE.Vector3): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(to, from);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  geo.translate((from.x + to.x) * 0.5, (from.y + to.y) * 0.5, (from.z + to.z) * 0.5);
  return geo;
}

export function createBoxBeam(
  from: THREE.Vector3,
  to: THREE.Vector3,
  width: number,
  depth = width,
): THREE.BufferGeometry {
  const length = from.distanceTo(to);
  return orientBetween(new THREE.BoxGeometry(width, length, depth), from, to);
}

export function createCylinderStrut(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  radialSegments = 5,
): THREE.BufferGeometry {
  const length = from.distanceTo(to);
  return orientBetween(new THREE.CylinderGeometry(radius, radius, length, radialSegments), from, to);
}

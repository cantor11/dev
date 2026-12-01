import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock } from '@/shaders/studioSurface';

const HEIGHT = 18;
const LEVELS = 9;
const BASE_HALF = 1.6;
const TOP_HALF = 0.35;

function beam(a: THREE.Vector3, b: THREE.Vector3, thickness: number): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const geo = new THREE.BoxGeometry(thickness, dir.length(), thickness);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  geo.translate(mid.x, mid.y, mid.z);
  return geo;
}

/** Tapered lattice mast: four legs, a ring per level and X bracing on each face. */
function buildTower(): THREE.BufferGeometry {
  const corners = (y: number) => {
    const h = THREE.MathUtils.lerp(BASE_HALF, TOP_HALF, y / HEIGHT);
    return [
      new THREE.Vector3(-h, y, -h),
      new THREE.Vector3(h, y, -h),
      new THREE.Vector3(h, y, h),
      new THREE.Vector3(-h, y, h),
    ];
  };
  const parts: THREE.BufferGeometry[] = [];
  for (let level = 0; level < LEVELS; level++) {
    const y0 = (level / LEVELS) * HEIGHT;
    const y1 = ((level + 1) / LEVELS) * HEIGHT;
    const low = corners(y0);
    const high = corners(y1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      parts.push(beam(low[i], high[i], 0.16));
      parts.push(beam(high[i], high[j], 0.09));
      if (level % 2 === 0) parts.push(beam(low[i], high[j], 0.06));
      else parts.push(beam(low[j], high[i], 0.06));
    }
  }
  // Antenna on top
  parts.push(beam(new THREE.Vector3(0, HEIGHT, 0), new THREE.Vector3(0, HEIGHT + 2.4, 0), 0.08));
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BoxGeometry();
}

/** A single mast behind the campus (the back-right slot holds the drafting compass). */
const TOWERS: [number, number, number][] = [[-30, 0, 40]];

/**
 * Transmission mast behind the campus with an aircraft warning light
 * (instanced, so more masts cost no extra draw calls).
 */
export function LatticeTowers({ isDark }: { isDark: boolean }) {
  const towersRef = useRef<THREE.InstancedMesh>(null);
  const lightsRef = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const geo = useMemo(() => ({ tower: buildTower(), light: new THREE.SphereGeometry(0.28, 10, 8) }), []);
  const lightColor = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    TOWERS.forEach((pos, i) => {
      dummy.position.set(...pos);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.updateMatrix();
      towersRef.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(pos[0], HEIGHT + 2.5, pos[2]);
      dummy.updateMatrix();
      lightsRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (towersRef.current) {
      towersRef.current.instanceMatrix.needsUpdate = true;
      towersRef.current.computeBoundingSphere();
    }
    if (lightsRef.current) {
      // Colours exist before the first render so the program compiles with them
      const off = new THREE.Color('#3a2014');
      TOWERS.forEach((_, i) => lightsRef.current?.setColorAt(i, off));
      lightsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(
    () => () => {
      geo.tower.dispose();
      geo.light.dispose();
    },
    [geo],
  );

  useFrame(() => {
    const lights = lightsRef.current;
    if (!lights) return;
    time.current += studioClock.delta;
    TOWERS.forEach((_, i) => {
      const on = Math.sin(time.current * 2.4 + i * Math.PI) > 0.55;
      lightColor.set(on ? (isDark ? '#ff9a5c' : '#c2501a') : isDark ? '#3a2014' : '#8a6a58');
      lights.setColorAt(i, lightColor);
    });
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
  });

  return (
    <group name="backdrop-towers">
      <instancedMesh ref={towersRef} args={[geo.tower, undefined, TOWERS.length]}>
        <meshStandardMaterial color={isDark ? '#2c2a26' : '#8f887c'} metalness={0.5} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={lightsRef} args={[geo.light, undefined, TOWERS.length]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

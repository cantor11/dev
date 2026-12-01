import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { studioClock } from '@/shaders/studioSurface';

const PIVOT_HEIGHT = 3.6;
const DISH_RADIUS = 3.3;
const FOCAL = 1.7;

function strut(from: THREE.Vector3, to: THREE.Vector3, radius: number): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(to, from);
  const geo = new THREE.CylinderGeometry(radius, radius, dir.length(), 5);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const mid = from.clone().add(to).multiplyScalar(0.5);
  geo.translate(mid.x, mid.y, mid.z);
  return geo;
}

function buildGeometries() {
  // Mount (turns in azimuth): pedestal, turret and the yoke arms
  const pedestal = new THREE.CylinderGeometry(1.25, 1.7, 1.3, 12);
  pedestal.translate(0, 0.65, 0);
  const turret = new THREE.CylinderGeometry(1.05, 1.1, 0.9, 12);
  turret.translate(0, 1.75, 0);
  const armL = new THREE.BoxGeometry(0.34, 2.2, 0.7);
  armL.translate(-DISH_RADIUS * 0.62, 2.95, 0);
  const armR = armL.clone();
  armR.translate(DISH_RADIUS * 1.24, 0, 0);
  const mount = mergeGeometries([pedestal, turret, armL, armR]);

  // Dish (tilts in elevation): paraboloid shell, feed horn and three struts
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const r = (i / 10) * DISH_RADIUS;
    profile.push(new THREE.Vector2(r, (r * r) / (4 * FOCAL)));
  }
  const shell = new THREE.LatheGeometry(profile, 24);
  const rimY = (DISH_RADIUS * DISH_RADIUS) / (4 * FOCAL);
  const focus = new THREE.Vector3(0, FOCAL, 0);
  const struts = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return strut(new THREE.Vector3(Math.cos(a) * DISH_RADIUS * 0.92, rimY * 0.85, Math.sin(a) * DISH_RADIUS * 0.92), focus, 0.04);
  });
  const feed = new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8);
  feed.translate(0, FOCAL, 0);
  const hub = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10);
  hub.translate(0, -0.1, 0);
  const axle = new THREE.CylinderGeometry(0.14, 0.14, DISH_RADIUS * 1.3, 6);
  axle.rotateZ(Math.PI / 2);
  const dish = mergeGeometries([shell, ...struts, feed, hub, axle].map((g) => (g.index ? g.toNonIndexed() : g)));

  [pedestal, turret, armL, armR, shell, ...struts, feed, hub, axle].forEach((g) => g.dispose());
  return { mount: mount ?? new THREE.BoxGeometry(), dish: dish ?? new THREE.BoxGeometry() };
}

/**
 * Radio telescope behind the campus that slowly scans the sky (azimuth and
 * elevation follow the ambient clock). Two draw calls.
 */
export function RadioTelescope({
  isDark,
  position = [4, 0, 44] as [number, number, number],
  scale = 1.35,
}: {
  isDark: boolean;
  position?: [number, number, number];
  scale?: number;
}) {
  const azimuthRef = useRef<THREE.Group>(null);
  const elevationRef = useRef<THREE.Group>(null);
  const time = useRef(0);
  const geo = useMemo(buildGeometries, []);

  useEffect(
    () => () => {
      geo.mount.dispose();
      geo.dish.dispose();
    },
    [geo],
  );

  useFrame(() => {
    time.current += studioClock.delta;
    const t = time.current;
    // Faces the campus so visitors see the inside of the dish
    if (azimuthRef.current) azimuthRef.current.rotation.y = Math.sin(t * 0.05) * 1.1;
    // Tilted back towards the sky, sweeping a little up and down
    if (elevationRef.current) elevationRef.current.rotation.x = -0.75 + Math.sin(t * 0.08) * 0.22;
  });

  return (
    <group position={position} scale={scale} name="backdrop-telescope">
      <group ref={azimuthRef}>
        <mesh geometry={geo.mount}>
          <meshStandardMaterial color={isDark ? '#2a2825' : '#5a554d'} metalness={0.45} roughness={0.5} />
        </mesh>
        <group ref={elevationRef} position={[0, PIVOT_HEIGHT, 0]}>
          <mesh geometry={geo.dish}>
            <meshStandardMaterial
              color={isDark ? '#b9b2a5' : '#e8e2d6'}
              metalness={0.2}
              roughness={0.55}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

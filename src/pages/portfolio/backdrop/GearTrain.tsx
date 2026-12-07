import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { GEAR_MODULE, TOOTH_CENTER, centerDistance, drivenAngle } from '@/utils/gears';

const FACE_WIDTH = 0.45;
const DRIVER_SPEED = 0.2;
const DRIVER_TEETH = 20;
const PINION_TEETH = 10;
const IDLER_TEETH = 14;

/** Directions (rad) from each driver to the gear it drives. */
const PINION_DIRECTIONS = [0.35, Math.PI + 0.5];
const IDLER_DIRECTION = -1.2;

function gearGeometry(teeth: number, holeRadius: number): THREE.BufferGeometry {
  const pitch = (GEAR_MODULE * teeth) / 2;
  const outer = pitch + GEAR_MODULE;
  const root = pitch - GEAR_MODULE * 1.2;
  const step = (Math.PI * 2) / teeth;
  const shape = new THREE.Shape();
  // Tooth profile over [0, 0.7] of each step, centred at TOOTH_CENTER (0.35)
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const points: [number, number][] = [
      [root, a],
      [outer, a + step * (TOOTH_CENTER - 0.13)],
      [outer, a + step * (TOOTH_CENTER + 0.13)],
      [root, a + step * 0.7],
    ];
    points.forEach(([r, angle], k) => {
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0 && k === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: FACE_WIDTH, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -FACE_WIDTH / 2);
  return geo;
}

/**
 * Open gear train on the left flank, floating free against the sky (no
 * backing plate): a 20-tooth driver turns two 10-tooth pinions, and one
 * pinion drives a 14-tooth idler. Every wheel is phased from
 * its driver (see utils/gears) so the teeth really mesh while they turn.
 */
export function GearTrain({
  isDark,
  position = [-44, 6.2, -2] as [number, number, number],
  rotationY = Math.PI / 2,
  scale = 1.15,
}: {
  isDark: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const driverRef = useRef<THREE.Mesh>(null);
  const pinionsRef = useRef<THREE.InstancedMesh>(null);
  const idlerRef = useRef<THREE.Mesh>(null);
  const angle = useRef(0);

  const layout = useMemo(() => {
    const d1 = centerDistance(DRIVER_TEETH, PINION_TEETH);
    const pinions = PINION_DIRECTIONS.map((theta) => ({ x: Math.cos(theta) * d1, y: Math.sin(theta) * d1, theta }));
    const d2 = centerDistance(PINION_TEETH, IDLER_TEETH);
    const idler = {
      x: pinions[0].x + Math.cos(IDLER_DIRECTION) * d2,
      y: pinions[0].y + Math.sin(IDLER_DIRECTION) * d2,
    };
    return { pinions, idler };
  }, []);

  const geo = useMemo(
    () => ({
      driver: gearGeometry(DRIVER_TEETH, 0.45),
      pinion: gearGeometry(PINION_TEETH, 0.25),
      idler: gearGeometry(IDLER_TEETH, 0.32),
    }),
    [],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pose = (driverAngle: number) => {
    if (driverRef.current) driverRef.current.rotation.z = driverAngle;
    let firstPinionAngle = 0;
    const mesh = pinionsRef.current;
    for (let i = 0; i < layout.pinions.length; i++) {
      const p = layout.pinions[i];
      const pinionAngle = drivenAngle(driverAngle, DRIVER_TEETH, PINION_TEETH, p.theta);
      if (i === 0) firstPinionAngle = pinionAngle;
      if (mesh) {
        dummy.position.set(p.x, p.y, 0);
        dummy.rotation.set(0, 0, pinionAngle);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
    }
    if (mesh) mesh.instanceMatrix.needsUpdate = true;
    if (idlerRef.current) {
      idlerRef.current.rotation.z = drivenAngle(firstPinionAngle, PINION_TEETH, IDLER_TEETH, IDLER_DIRECTION);
    }
  };

  useLayoutEffect(() => {
    const mesh = pinionsRef.current;
    if (mesh) {
      geo.pinion.computeBoundingSphere();
      const gear = geo.pinion.boundingSphere;
      if (gear) {
        const farthestAxle = Math.max(...layout.pinions.map(({ x, y }) => Math.hypot(x, y)));
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), farthestAxle + gear.center.length() + gear.radius);
      }
    }
    pose(0);
    // pose only touches refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, layout]);

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
    },
    [geo],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    angle.current += dt * DRIVER_SPEED;
    pose(angle.current);
  });

  return (
    <group position={position} rotation-y={rotationY} scale={scale} name="backdrop-gears">
      <mesh ref={driverRef} geometry={geo.driver}>
        <meshStandardMaterial color={isDark ? '#b8683a' : '#a65a2e'} metalness={0.6} roughness={0.38} />
      </mesh>
      <instancedMesh ref={pinionsRef} args={[geo.pinion, undefined, layout.pinions.length]}>
        <meshStandardMaterial color={isDark ? '#8f887c' : '#5a554d'} metalness={0.7} roughness={0.34} />
      </instancedMesh>
      <mesh ref={idlerRef} geometry={geo.idler} position={[layout.idler.x, layout.idler.y, 0]}>
        <meshStandardMaterial color={isDark ? '#5c9c7e' : '#3f7a5e'} metalness={0.45} roughness={0.45} />
      </mesh>
    </group>
  );
}

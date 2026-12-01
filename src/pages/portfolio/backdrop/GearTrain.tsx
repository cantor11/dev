import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';

/** Gear module (pitch diameter / teeth) shared so the wheels mesh. */
const MODULE = 0.3;
const BIG_TEETH = 20;
const SMALL_TEETH = 10;
const FACE_WIDTH = 0.45;
const BIG_SPEED = 0.16;

function gearGeometry(teeth: number, holeRadius: number): THREE.BufferGeometry {
  const pitch = (MODULE * teeth) / 2;
  const outer = pitch + MODULE;
  const root = pitch - MODULE * 1.2;
  const step = (Math.PI * 2) / teeth;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const points: [number, number][] = [
      [root, a],
      [outer, a + step * 0.22],
      [outer, a + step * 0.48],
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
 * Open gear train on the left flank of the campus: one large wheel driving
 * two pinions at twice its speed (ratio 20:10). Three draw calls.
 */
export function GearTrain({
  isDark,
  position = [-44, 6.2, -2] as [number, number, number],
  rotationY = Math.PI / 2,
  scale = 1.4,
}: {
  isDark: boolean;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  const bigRef = useRef<THREE.Mesh>(null);
  const pinionsRef = useRef<THREE.InstancedMesh>(null);
  const angle = useRef(0);

  const geo = useMemo(() => {
    const plate = new THREE.BoxGeometry(9.6, 6.4, 0.3);
    plate.translate(0, -0.4, -0.55);
    return { big: gearGeometry(BIG_TEETH, 0.45), small: gearGeometry(SMALL_TEETH, 0.25), plate };
  }, []);

  const centerDistance = (MODULE * (BIG_TEETH + SMALL_TEETH)) / 2;
  const pinions = useMemo(
    () => [
      { x: centerDistance * Math.cos(0.35), y: centerDistance * Math.sin(0.35) },
      { x: -centerDistance * Math.cos(-0.5), y: centerDistance * Math.sin(-0.5) },
    ],
    [centerDistance],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const writePinions = (bigAngle: number) => {
    const mesh = pinionsRef.current;
    if (!mesh) return;
    pinions.forEach((p, i) => {
      dummy.position.set(p.x, p.y, 0);
      // Opposite direction at the gear ratio; half a tooth offset so teeth interleave
      dummy.rotation.set(0, 0, -bigAngle * (BIG_TEETH / SMALL_TEETH) + Math.PI / SMALL_TEETH + i * 0.4);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    writePinions(0);
    // writePinions only touches refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      geo.big.dispose();
      geo.small.dispose();
      geo.plate.dispose();
    },
    [geo],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    angle.current += dt * BIG_SPEED;
    if (bigRef.current) bigRef.current.rotation.z = angle.current;
    writePinions(angle.current);
  });

  return (
    <group position={position} rotation-y={rotationY} scale={scale} name="backdrop-gears">
      <mesh geometry={geo.plate}>
        <meshStandardMaterial color={isDark ? '#1f1d1a' : '#cfc7b8'} metalness={0.3} roughness={0.7} />
      </mesh>
      <mesh ref={bigRef} geometry={geo.big}>
        <meshStandardMaterial color={isDark ? '#b8683a' : '#a65a2e'} metalness={0.6} roughness={0.38} />
      </mesh>
      <instancedMesh ref={pinionsRef} args={[geo.small, undefined, pinions.length]} frustumCulled={false}>
        <meshStandardMaterial color={isDark ? '#8f887c' : '#5a554d'} metalness={0.7} roughness={0.34} />
      </instancedMesh>
    </group>
  );
}

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { studioClock } from '@/shaders/studioSurface';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';
import {
  type Cubie,
  type RubikMove,
  applyMove,
  createSolvedCube,
  isInLayer,
  moveRotation,
  scramble,
  solutionFor,
} from '@/utils/rubik';

/** Six muted tones from the studio palette (no saturated toy colours). */
const FACE_COLORS: Record<string, string> = {
  px: '#c9773f',
  nx: '#7d3f20',
  py: '#e6dfd1',
  ny: '#9d978c',
  pz: '#5c9c7e',
  nz: '#4b5661',
};

const TURN_SECONDS = 0.5;
const PAUSE_BETWEEN_TURNS = 0.12;
const PAUSE_BETWEEN_PHASES = 2.2;
const INITIAL_SCRAMBLE = scramble(8, 5);
const BASE_TILT = 0.42;
const BASE_YAW = 0.62;

interface StickerSpec {
  cubieIndex: number;
  local: THREE.Matrix4;
  color: THREE.Color;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function buildStickers(cubies: Cubie[]): StickerSpec[] {
  const specs: StickerSpec[] = [];
  const faces: [keyof typeof FACE_COLORS, THREE.Vector3][] = [
    ['px', new THREE.Vector3(1, 0, 0)],
    ['nx', new THREE.Vector3(-1, 0, 0)],
    ['py', new THREE.Vector3(0, 1, 0)],
    ['ny', new THREE.Vector3(0, -1, 0)],
    ['pz', new THREE.Vector3(0, 0, 1)],
    ['nz', new THREE.Vector3(0, 0, -1)],
  ];
  const zAxis = new THREE.Vector3(0, 0, 1);
  cubies.forEach((cubie, cubieIndex) => {
    for (const [face, normal] of faces) {
      if (cubie.home.dot(normal) !== 1) continue;
      const rotation = new THREE.Quaternion().setFromUnitVectors(zAxis, normal);
      const local = new THREE.Matrix4().compose(
        normal.clone().multiplyScalar(0.475),
        rotation,
        new THREE.Vector3(1, 1, 1),
      );
      specs.push({ cubieIndex, local, color: new THREE.Color(FACE_COLORS[face]) });
    }
  });
  return specs;
}

/**
 * Giant cube far behind the campus that scrambles and solves itself one
 * layer turn at a time (two instanced draw calls for 26 cubies + 54 stickers).
 */
export function RubikCube({ position = [0, 9.5, -46] as [number, number, number], scale = 1.2 }) {
  const groupRef = useRef<THREE.Group>(null);
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const stickersRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(
    () => ({
      body: createChamferBoxGeometry(0.94, 0.94, 0.94, 0.08),
      sticker: createChamferBoxGeometry(0.74, 0.74, 0.03, 0.012),
    }),
    [],
  );
  const stickers = useMemo(() => buildStickers(createSolvedCube()), []);

  // Start mid-scramble so a frozen frame (reduced motion) still reads as a
  // cube in progress; the first phase solves it, then the cycle continues.
  const anim = useRef({
    cubies: INITIAL_SCRAMBLE.reduce(applyMove, createSolvedCube()),
    queue: [] as RubikMove[],
    current: null as RubikMove | null,
    lastScramble: INITIAL_SCRAMBLE,
    solving: true,
    progress: 0,
    wait: 1.2,
    seed: 11,
    time: 0,
  });

  const scratch = useMemo(
    () => ({
      cubieMatrices: Array.from({ length: 26 }, () => new THREE.Matrix4()),
      stickerMatrix: new THREE.Matrix4(),
      pos: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      one: new THREE.Vector3(1, 1, 1),
    }),
    [],
  );

  const writeMatrices = (move: RubikMove | null, fraction: number) => {
    const bodies = bodiesRef.current;
    const stickerMesh = stickersRef.current;
    if (!bodies || !stickerMesh) return;
    const turn = move ? moveRotation(move, fraction) : null;
    const { cubieMatrices, stickerMatrix, pos, quat, one } = scratch;
    const cubies = anim.current.cubies;
    for (let i = 0; i < cubies.length; i++) {
      const cubie = cubies[i];
      if (move && turn && isInLayer(cubie, move)) {
        pos.copy(cubie.position).applyQuaternion(turn);
        quat.copy(turn).multiply(cubie.quaternion);
        cubieMatrices[i].compose(pos, quat, one);
      } else {
        cubieMatrices[i].compose(cubie.position, cubie.quaternion, one);
      }
      bodies.setMatrixAt(i, cubieMatrices[i]);
    }
    for (let i = 0; i < stickers.length; i++) {
      const sticker = stickers[i];
      stickerMatrix.multiplyMatrices(cubieMatrices[sticker.cubieIndex], sticker.local);
      stickerMesh.setMatrixAt(i, stickerMatrix);
    }
    bodies.instanceMatrix.needsUpdate = true;
    stickerMesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    // A layer turn preserves each cubie's distance to the cube centre.
    const bodies = bodiesRef.current;
    const stickerMesh = stickersRef.current;
    if (bodies) bodies.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(3) * 1.47);
    if (stickerMesh) {
      stickerMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(3) + 0.475 + Math.hypot(0.37, 0.37, 0.015));
      stickers.forEach((sticker, i) => stickerMesh.setColorAt(i, sticker.color));
      if (stickerMesh.instanceColor) stickerMesh.instanceColor.needsUpdate = true;
    }
    writeMatrices(null, 0);
    // writeMatrices only touches refs; it runs once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stickers]);

  useEffect(
    () => () => {
      geometries.body.dispose();
      geometries.sticker.dispose();
    },
    [geometries],
  );

  useFrame(() => {
    const dt = studioClock.delta;
    if (dt === 0) return;
    const state = anim.current;
    state.time += dt;

    const group = groupRef.current;
    if (group) {
      group.rotation.y += dt * 0.07;
      group.rotation.x = BASE_TILT + Math.sin(state.time * 0.21) * 0.06;
      group.position.y = position[1] + Math.sin(state.time * 0.35) * 0.35;
    }

    if (!state.current) {
      state.wait -= dt;
      if (state.wait > 0) return;
      if (state.queue.length === 0) {
        if (state.solving) {
          state.queue = solutionFor(state.lastScramble);
        } else {
          state.lastScramble = scramble(14, state.seed++);
          state.queue = [...state.lastScramble];
        }
      }
      state.current = state.queue.shift() ?? null;
      state.progress = 0;
      return;
    }

    state.progress = Math.min(1, state.progress + dt / TURN_SECONDS);
    writeMatrices(state.current, easeInOut(state.progress));
    if (state.progress >= 1) {
      state.cubies = applyMove(state.cubies, state.current);
      state.current = null;
      if (state.queue.length === 0) {
        state.solving = !state.solving;
        state.wait = PAUSE_BETWEEN_PHASES;
      } else {
        state.wait = PAUSE_BETWEEN_TURNS;
      }
      writeMatrices(null, 0);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[BASE_TILT, BASE_YAW, 0]}
      scale={scale}
      name="backdrop-rubik"
    >
      <instancedMesh ref={bodiesRef} args={[geometries.body, undefined, 26]}>
        <meshStandardMaterial color="#1f1d1a" metalness={0.35} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={stickersRef} args={[geometries.sticker, undefined, stickers.length]}>
        <meshStandardMaterial metalness={0.1} roughness={0.42} />
      </instancedMesh>
    </group>
  );
}

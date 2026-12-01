import * as THREE from 'three';

/**
 * Pure model of a 3x3 cube: 26 cubies, each with an integer grid position in
 * {-1, 0, 1}^3 and an orientation. A move turns one layer 90 degrees around
 * an axis. The renderer interpolates the turning layer between two states.
 */

export type Axis = 'x' | 'y' | 'z';

export interface RubikMove {
  axis: Axis;
  layer: -1 | 0 | 1;
  /** +1 or -1 quarter turn (right hand rule around the axis). */
  dir: 1 | -1;
}

export interface Cubie {
  /** Solved-state position, used to colour the stickers. */
  home: THREE.Vector3;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

const AXIS_VECTORS: Record<Axis, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

export function createSolvedCube(): Cubie[] {
  const cubies: Cubie[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;
        cubies.push({
          home: new THREE.Vector3(x, y, z),
          position: new THREE.Vector3(x, y, z),
          quaternion: new THREE.Quaternion(),
        });
      }
    }
  }
  return cubies;
}

export function isInLayer(cubie: Cubie, move: RubikMove): boolean {
  return Math.round(cubie.position[move.axis]) === move.layer;
}

/** Rotation (as a quaternion) of a move at a given fraction of its quarter turn. */
export function moveRotation(move: RubikMove, fraction = 1): THREE.Quaternion {
  return new THREE.Quaternion().setFromAxisAngle(AXIS_VECTORS[move.axis], (move.dir * Math.PI * fraction) / 2);
}

/** Returns a new cube state with the move fully applied (positions snapped to the grid). */
export function applyMove(cubies: Cubie[], move: RubikMove): Cubie[] {
  const rotation = moveRotation(move);
  return cubies.map((cubie) => {
    if (!isInLayer(cubie, move)) {
      return { home: cubie.home, position: cubie.position.clone(), quaternion: cubie.quaternion.clone() };
    }
    const position = cubie.position.clone().applyQuaternion(rotation);
    position.set(Math.round(position.x), Math.round(position.y), Math.round(position.z));
    const quaternion = rotation.clone().multiply(cubie.quaternion).normalize();
    return { home: cubie.home, position, quaternion };
  });
}

export function invertMove(move: RubikMove): RubikMove {
  return { ...move, dir: move.dir === 1 ? -1 : 1 };
}

/** The sequence that undoes `moves` (reverse order, inverted turns). */
export function solutionFor(moves: RubikMove[]): RubikMove[] {
  return [...moves].reverse().map(invertMove);
}

/** Deterministic scramble that never turns the same axis twice in a row. */
export function scramble(length: number, seed: number): RubikMove[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const axes: Axis[] = ['x', 'y', 'z'];
  const moves: RubikMove[] = [];
  let lastAxis: Axis | null = null;
  while (moves.length < length) {
    const axis = axes[Math.floor(random() * 3)];
    if (axis === lastAxis) continue;
    lastAxis = axis;
    const layer = ([-1, 0, 1] as const)[Math.floor(random() * 3)];
    moves.push({ axis, layer, dir: random() < 0.5 ? 1 : -1 });
  }
  return moves;
}

export function isSolved(cubies: Cubie[]): boolean {
  return cubies.every(
    (cubie) =>
      cubie.position.distanceTo(cubie.home) < 1e-6 &&
      Math.abs(Math.abs(cubie.quaternion.w) - 1) < 1e-6,
  );
}

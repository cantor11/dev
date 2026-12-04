import { nextLcgState } from '@/utils/prng';
import { type Direction } from './games';

export const COIL_COLS = 21;
export const COIL_ROWS = 12;
const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DELTAS: Record<Direction, readonly [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

export interface CoilState {
  phase: 'ready' | 'running' | 'over' | 'win';
  body: number[];
  charge: number;
  direction: Direction;
  turn: Direction;
  score: number;
  rng: number;
}

function placeCharge(body: number[], seed: number): { charge: number; rng: number } {
  const open = Array.from({ length: COIL_COLS * COIL_ROWS }, (_, index) => index).filter((index) => !body.includes(index));
  const rng = nextLcgState(seed);
  return { charge: open.length ? open[rng % open.length] : -1, rng };
}

export function createCoil(seed: number): CoilState {
  const head = Math.floor(COIL_ROWS / 2) * COIL_COLS + 6;
  const body = [head, head - 1, head - 2];
  return { phase: 'ready', body, ...placeCharge(body, seed), direction: 'right', turn: 'right', score: 0 };
}

export function steerCoil(state: CoilState, direction: Direction): CoilState {
  if (state.phase === 'over' || state.phase === 'win' || direction === OPPOSITE[state.direction]) return state;
  return { ...state, phase: 'running', turn: direction };
}

export function coilTickSeconds(score: number): number {
  return Math.max(0.074, 0.22 - score * 0.009);
}

export function stepCoil(state: CoilState): CoilState {
  if (state.phase !== 'running') return state;
  const [head] = state.body;
  const [dx, dy] = DELTAS[state.turn];
  const x = head % COIL_COLS + dx;
  const y = Math.floor(head / COIL_COLS) + dy;
  if (x < 0 || x >= COIL_COLS || y < 0 || y >= COIL_ROWS) return { ...state, phase: 'over' };

  const next = y * COIL_COLS + x;
  const charged = next === state.charge;
  const body = charged ? state.body : state.body.slice(0, -1);
  if (body.includes(next)) return { ...state, phase: 'over' };

  const moved = { ...state, direction: state.turn, body: [next, ...body] };
  if (!charged) return moved;
  const placement = placeCharge(moved.body, moved.rng);
  return { ...moved, ...placement, phase: placement.charge < 0 ? 'win' : 'running', score: state.score + 1 };
}

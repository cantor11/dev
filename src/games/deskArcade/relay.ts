import { nextLcgState } from '@/utils/prng';

export const RELAY_COLS = 4;
export const RELAY_COUNT = 12;
export const RELAY_LIVES = 3;

export interface RelayState {
  round: number;
  score: number;
  lives: number;
  signal: number;
  fault: number;
  rng: number;
}

function chooseSlots(rng: number, previous: number): Pick<RelayState, 'signal' | 'fault' | 'rng'> {
  const next = nextLcgState(rng);
  const candidate = (next >>> 12) % (previous < 0 ? RELAY_COUNT : RELAY_COUNT - 1);
  const signal = previous < 0 ? candidate : candidate + Number(candidate >= previous);
  const nextFault = nextLcgState(next);
  const other = (nextFault >>> 12) % (RELAY_COUNT - 1);
  const fault = other + Number(other >= signal);
  return { signal, fault, rng: nextFault };
}

export function createRelay(seed: number): RelayState {
  return { round: 0, score: 0, lives: RELAY_LIVES, ...chooseSlots(seed, -1) };
}

export function relayDuration(score: number): number {
  return Math.max(425, 1650 - score * 58);
}

/** A missed pulse or a wrong target consumes one fuse. Each pulse accepts one hit. */
export function advanceRelay(state: RelayState, hit: number | null): RelayState {
  if (!state.lives) return state;
  const correct = hit === state.signal;
  return {
    round: state.round + 1,
    score: state.score + Number(correct),
    lives: state.lives - Number(!correct),
    ...chooseSlots(state.rng, state.signal),
  };
}

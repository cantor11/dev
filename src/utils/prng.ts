/** Linear congruential step returning the next unsigned 32-bit state. */
export function nextLcgState(state: number): number {
  return (Math.imul(state, 1664525) + 1013904223) >>> 0;
}

/** Deterministic [0, 1) generator backed by a 32-bit LCG. */
export function createLcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = nextLcgState(state);
    return state / 0x100000000;
  };
}

/** Deterministic [0, 1) generator backed by Mulberry32. */
export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

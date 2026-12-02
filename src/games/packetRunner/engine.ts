import { nextLcgState } from '@/utils/prng';

/**
 * Packet Runner: an original one-button arcade game for the desk monitor.
 * A data packet crosses the gates of an ETL pipeline (Extract, Transform,
 * Load). The engine is pure and deterministic so it can be unit tested:
 * `step(state, dt, input)` returns the next state plus the events of the tick.
 *
 * World units: x in [0, WIDTH], y in [0, 1] growing downwards (canvas space).
 */

export type RunnerPhase = 'ready' | 'running' | 'over';
export type RunnerEvent = 'flap' | 'score' | 'crash';

export interface Gate {
  /** Left edge of the gate column. */
  x: number;
  /** Centre of the opening. */
  gapY: number;
  gapHeight: number;
  passed: boolean;
  /** 0 Extract, 1 Transform, 2 Load. */
  stage: 0 | 1 | 2;
}

export interface RunnerState {
  phase: RunnerPhase;
  y: number;
  vy: number;
  gates: Gate[];
  score: number;
  /** Total distance scrolled (drives the background parallax). */
  distance: number;
  /** Seconds spent in the current phase. */
  phaseTime: number;
  rng: number;
  nextStage: 0 | 1 | 2;
}

export interface RunnerInput {
  flap: boolean;
}

export interface StepResult {
  state: RunnerState;
  events: RunnerEvent[];
}

export const RUNNER = {
  WIDTH: 2,
  PACKET_X: 0.52,
  PACKET_RADIUS: 0.032,
  GATE_WIDTH: 0.13,
  GATE_SPACING: 0.66,
  GRAVITY: 2.5,
  FLAP_VELOCITY: -0.88,
  MAX_FALL: 1.6,
  BASE_SPEED: 0.42,
  MAX_SPEED: 0.72,
  BASE_GAP: 0.36,
  MIN_GAP: 0.27,
  /** Seconds before a crashed run accepts the retry input. */
  RETRY_DELAY: 0.6,
  MAX_STEP: 1 / 60,
} as const;

function nextRandom(rng: number): [number, number] {
  const next = nextLcgState(rng);
  return [next, next / 4294967296];
}

function speedFor(score: number): number {
  return Math.min(RUNNER.MAX_SPEED, RUNNER.BASE_SPEED + score * 0.012);
}

function gapFor(score: number): number {
  return Math.max(RUNNER.MIN_GAP, RUNNER.BASE_GAP - score * 0.003);
}

function spawnGate(state: RunnerState, x: number): RunnerState {
  const [rng, r] = nextRandom(state.rng);
  const gapHeight = gapFor(state.score);
  const margin = 0.08 + gapHeight / 2;
  const gate: Gate = {
    x,
    gapY: margin + r * (1 - margin * 2),
    gapHeight,
    passed: false,
    stage: state.nextStage,
  };
  return {
    ...state,
    rng,
    nextStage: ((state.nextStage + 1) % 3) as 0 | 1 | 2,
    gates: [...state.gates, gate],
  };
}

export function createRunner(seed = 1): RunnerState {
  let state: RunnerState = {
    phase: 'ready',
    y: 0.5,
    vy: 0,
    gates: [],
    score: 0,
    distance: 0,
    phaseTime: 0,
    rng: seed >>> 0,
    nextStage: 0,
  };
  // First gate a little over one screen away, then evenly spaced
  for (let i = 0; i < 3; i++) {
    state = spawnGate(state, RUNNER.WIDTH * 0.85 + i * RUNNER.GATE_SPACING);
  }
  return state;
}

/** True when the packet overlaps the solid part of a gate. */
export function hitsGate(y: number, gate: Gate): boolean {
  const r = RUNNER.PACKET_RADIUS;
  const overlapsX = RUNNER.PACKET_X + r > gate.x && RUNNER.PACKET_X - r < gate.x + RUNNER.GATE_WIDTH;
  if (!overlapsX) return false;
  const top = gate.gapY - gate.gapHeight / 2;
  const bottom = gate.gapY + gate.gapHeight / 2;
  return y - r < top || y + r > bottom;
}

function advance(state: RunnerState, dt: number, flap: boolean): StepResult {
  const events: RunnerEvent[] = [];
  let s: RunnerState = { ...state, phaseTime: state.phaseTime + dt };

  if (s.phase === 'ready') {
    if (flap) {
      events.push('flap');
      s = { ...s, phase: 'running', phaseTime: 0, vy: RUNNER.FLAP_VELOCITY };
    } else {
      // Idle bob so the packet reads as alive before the first input
      s = { ...s, y: 0.5 + Math.sin(s.phaseTime * 3) * 0.02 };
    }
    return { state: s, events };
  }

  if (s.phase === 'over') {
    if (flap && s.phaseTime >= RUNNER.RETRY_DELAY) {
      const fresh = createRunner(s.rng);
      events.push('flap');
      return {
        state: { ...fresh, phase: 'running', vy: RUNNER.FLAP_VELOCITY },
        events,
      };
    }
    return { state: s, events };
  }

  // Running
  let vy = flap ? RUNNER.FLAP_VELOCITY : Math.min(RUNNER.MAX_FALL, s.vy + RUNNER.GRAVITY * dt);
  if (flap) events.push('flap');
  let y = s.y + vy * dt;
  if (y < RUNNER.PACKET_RADIUS) {
    // The ceiling is soft: the packet slides along it
    y = RUNNER.PACKET_RADIUS;
    vy = Math.max(0, vy);
  }

  const speed = speedFor(s.score);
  let score = s.score;
  const gates = s.gates.map((gate) => {
    const moved = { ...gate, x: gate.x - speed * dt };
    if (!moved.passed && moved.x + RUNNER.GATE_WIDTH < RUNNER.PACKET_X - RUNNER.PACKET_RADIUS) {
      score += 1;
      events.push('score');
      return { ...moved, passed: true };
    }
    return moved;
  });

  s = {
    ...s,
    y,
    vy,
    score,
    distance: s.distance + speed * dt,
    gates: gates.filter((gate) => gate.x + RUNNER.GATE_WIDTH > -0.05),
  };

  const last = s.gates[s.gates.length - 1];
  if (!last || last.x < RUNNER.WIDTH + 0.1 - RUNNER.GATE_SPACING) {
    s = spawnGate(s, (last ? last.x : RUNNER.WIDTH) + RUNNER.GATE_SPACING);
  }

  const crashed = y + RUNNER.PACKET_RADIUS >= 1 || s.gates.some((gate) => hitsGate(y, gate));
  if (crashed) {
    events.push('crash');
    s = { ...s, phase: 'over', phaseTime: 0, y: Math.min(y, 1 - RUNNER.PACKET_RADIUS) };
  }
  return { state: s, events };
}

/**
 * Advances the game by `dt` seconds. Long frames are split into fixed
 * sub-steps so a hitch never tunnels the packet through a gate. The input is
 * applied on the first sub-step only.
 */
export function step(state: RunnerState, dt: number, input: RunnerInput): StepResult {
  const total = Math.max(0, Math.min(dt, 0.25));
  const steps = Math.max(1, Math.ceil(total / RUNNER.MAX_STEP));
  const subDt = total / steps;
  let current = state;
  const events: RunnerEvent[] = [];
  for (let i = 0; i < steps; i++) {
    const result = advance(current, subDt, input.flap && i === 0);
    current = result.state;
    events.push(...result.events);
    if (current.phase === 'over' && result.events.includes('crash')) break;
  }
  return { state: current, events };
}

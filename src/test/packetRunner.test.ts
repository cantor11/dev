import { describe, expect, it } from 'vitest';
import { advanceRunnerClock, createRunnerClock } from '@/games/packetRunner/clock';
import {
  RUNNER,
  createRunner,
  hitsGate,
  step,
  type RunnerState,
} from '@/games/packetRunner/engine';

function run(state: RunnerState, seconds: number, flapEvery = 0): { state: RunnerState; events: string[] } {
  let current = state;
  const events: string[] = [];
  const dt = 1 / 60;
  let sinceFlap = 0;
  for (let t = 0; t < seconds; t += dt) {
    sinceFlap += dt;
    const flap = flapEvery > 0 && sinceFlap >= flapEvery;
    if (flap) sinceFlap = 0;
    const result = step(current, dt, { flap });
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

describe('Packet Runner engine', () => {
  it('advances the same physics at 60 and 120 display frames per second', () => {
    const start = step(createRunner(19), 0, { flap: true }).state;
    const at60 = createRunnerClock(start);
    const at120 = createRunnerClock(start);
    for (let index = 0; index < 30; index++) {
      advanceRunnerClock(at60, 1 / 60, false);
      advanceRunnerClock(at120, 1 / 120, false);
      advanceRunnerClock(at120, 1 / 120, false);
    }
    expect(at120.current).toEqual(at60.current);
    expect(at120.current.distance).toBeCloseTo(RUNNER.BASE_SPEED / 2);
  });

  it('keeps input until the next physics tick and bounds recovery after a hitch', () => {
    const start = step(createRunner(7), 0, { flap: true }).state;
    const clock = createRunnerClock(start);
    expect(advanceRunnerClock(clock, 1 / 120, true)).toEqual([]);
    expect(advanceRunnerClock(clock, 1 / 120, false)).toEqual(['flap']);
    const before = clock.current.distance;
    expect(advanceRunnerClock(clock, 1, false)).not.toContain('flap');
    expect(clock.current.distance - before).toBeLessThanOrEqual(RUNNER.BASE_SPEED * 0.1 + 1e-8);
  });

  it('waits in ready without scrolling until the first input', () => {
    const start = createRunner(7);
    const idle = run(start, 2).state;
    expect(idle.phase).toBe('ready');
    expect(idle.gates[0].x).toBe(start.gates[0].x);

    const { state, events } = step(idle, 1 / 60, { flap: true });
    expect(state.phase).toBe('running');
    expect(state.vy).toBeLessThan(0);
    expect(events).toContain('flap');
  });

  it('falls with gravity and crashes on the floor without input', () => {
    const running = step(createRunner(3), 1 / 60, { flap: true }).state;
    const { state, events } = run(running, 3);
    expect(state.phase).toBe('over');
    expect(events).toContain('crash');
    expect(state.score).toBe(0);
  });

  it('scores once per gate the packet clears', () => {
    const base = step(createRunner(5), 1 / 60, { flap: true }).state;
    // One gate right in front of the packet with the opening around it
    const state: RunnerState = {
      ...base,
      y: 0.5,
      vy: 0,
      gates: [{ x: RUNNER.PACKET_X + 0.04, gapY: 0.5, gapHeight: 0.5, passed: false, stage: 0 }],
    };
    const result = run(state, 0.7, 0.2);
    expect(result.state.phase).toBe('running');
    expect(result.state.score).toBe(1);
    expect(result.events.filter((e) => e === 'score')).toHaveLength(1);
  });

  it('detects collisions with the solid part of a gate only', () => {
    const gate = { x: RUNNER.PACKET_X - 0.05, gapY: 0.5, gapHeight: 0.3, passed: false, stage: 1 as const };
    expect(hitsGate(0.5, gate)).toBe(false);
    expect(hitsGate(0.2, gate)).toBe(true);
    expect(hitsGate(0.8, gate)).toBe(true);
    expect(hitsGate(0.2, { ...gate, x: RUNNER.PACKET_X + 0.3 })).toBe(false);
  });

  it('cycles the gates through Extract, Transform and Load', () => {
    const stages = createRunner(9).gates.map((gate) => gate.stage);
    expect(stages).toEqual([0, 1, 2]);
  });

  it('only retries after the delay, starting a fresh run with score 0', () => {
    const running = step(createRunner(11), 1 / 60, { flap: true }).state;
    const over = run(running, 3).state;
    expect(over.phase).toBe('over');

    const tooSoon = step({ ...over, phaseTime: 0 }, 1 / 60, { flap: true }).state;
    expect(tooSoon.phase).toBe('over');

    const retried = step({ ...over, phaseTime: RUNNER.RETRY_DELAY }, 1 / 60, { flap: true });
    expect(retried.state.phase).toBe('running');
    expect(retried.state.score).toBe(0);
    expect(retried.events).toContain('flap');
  });

  it('is deterministic for a given seed', () => {
    const a = run(step(createRunner(42), 1 / 60, { flap: true }).state, 2, 0.28).state;
    const b = run(step(createRunner(42), 1 / 60, { flap: true }).state, 2, 0.28).state;
    expect(a).toEqual(b);
  });
});

import { RUNNER, step, type RunnerEvent, type RunnerState } from './engine';

const TICK = RUNNER.MAX_STEP;
const MAX_CATCH_UP = 6 * TICK;

export function createRunnerClock(state: RunnerState) {
  return { previous: state, current: state, remainder: 0, flap: false };
}

export type RunnerClock = ReturnType<typeof createRunnerClock>;

/** Keep the simulation at 60 Hz independently of the display refresh rate. */
export function advanceRunnerClock(clock: RunnerClock, seconds: number, flap: boolean): RunnerEvent[] {
  clock.remainder += Math.min(Math.max(seconds, 0), MAX_CATCH_UP);
  if (flap) clock.flap = true;
  const events: RunnerEvent[] = [];
  while (clock.remainder >= TICK && clock.current.phase === 'running') {
    clock.previous = clock.current;
    const result = step(clock.current, TICK, { flap: clock.flap });
    clock.current = result.state;
    clock.flap = false;
    clock.remainder -= TICK;
    events.push(...result.events);
  }
  return events;
}

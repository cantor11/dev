import { describe, expect, it } from 'vitest';
import {
  INITIAL_SCRIBBLE_STATE,
  SCRIBBLE_DIAGONAL,
  SCRIBBLE_TIMING,
  entranceFrame,
  exitFrame,
  isScribbleSettled,
  stepScribble,
} from '@/pages/landing/scribbleTimeline';
import { cubicBezier } from '@/utils/cubicBezier';

describe('cubicBezier timing function', () => {
  it('matches CSS endpoints and the linear identity', () => {
    const linear = cubicBezier(0, 0, 1, 1);
    expect(linear(0.37)).toBeCloseTo(0.37, 4);
    const ease = cubicBezier(0.645, 0.045, 0.355, 1);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeGreaterThan(0.4);
    expect(ease(0.5)).toBeLessThan(0.6);
  });
});

describe('Cover scribble timeline (normalized progress)', () => {
  it('holds a solid cover with the mark for the first 250 ms', () => {
    const frame = entranceFrame(SCRIBBLE_TIMING.holdMs - 1);
    expect(frame.dashOffsetRatio).toBeCloseTo(0, 6);
    expect(frame.groundOpacity).toBe(1);
    expect(frame.markOpacity).toBe(1);
    expect(frame.strokeWidth).toBeCloseTo(0.31 * SCRIBBLE_DIAGONAL, 3);
  });

  it('fades the ground in the first 18% of the unwind and hides the mark after 950 ms', () => {
    const atGroundEnd = entranceFrame(SCRIBBLE_TIMING.holdMs + 0.18 * SCRIBBLE_TIMING.unwindMs);
    expect(atGroundEnd.groundOpacity).toBeCloseTo(0, 5);
    const beforeMark = entranceFrame(SCRIBBLE_TIMING.holdMs + 940);
    expect(beforeMark.markOpacity).toBe(1);
    const afterMark = entranceFrame(SCRIBBLE_TIMING.holdMs + 950 + SCRIBBLE_TIMING.markFadeMs);
    expect(afterMark.markOpacity).toBe(0);
  });

  it('ends fully unwound with the thin stroke and reports completion', () => {
    const end = entranceFrame(SCRIBBLE_TIMING.holdMs + SCRIBBLE_TIMING.unwindMs);
    expect(end.dashOffsetRatio).toBe(-1);
    expect(end.strokeWidth).toBeCloseTo(0.08 * SCRIBBLE_DIAGONAL, 3);
    expect(end.done).toBe(true);
  });

  it('reverses mid-entrance from the current progress without jumping', () => {
    let state = INITIAL_SCRIBBLE_STATE;
    state = stepScribble(state, SCRIBBLE_TIMING.holdMs, 'uncover');
    expect(state.progress).toBe(0);
    state = stepScribble(state, 800, 'uncover');
    expect(state.progress).toBeCloseTo(0.4, 5);
    const reversed = stepScribble(state, 16, 'cover');
    expect(reversed.progress).toBeLessThan(0.4);
    expect(reversed.progress).toBeGreaterThan(0.38);
    let covering = reversed;
    while (!isScribbleSettled(covering, 'cover')) covering = stepScribble(covering, 16, 'cover');
    expect(covering.progress).toBe(0);
    expect(covering.markOpacity).toBe(1);
  });

  it('winds back to an opaque cover on exit', () => {
    const start = exitFrame(0);
    expect(start.dashOffsetRatio).toBe(-1);
    const end = exitFrame(SCRIBBLE_TIMING.exitMs);
    expect(end.dashOffsetRatio).toBeCloseTo(0, 6);
    expect(end.groundOpacity).toBe(1);
    expect(end.done).toBe(true);
  });
});

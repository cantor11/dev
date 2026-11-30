import { clamp01, cubicBezier } from '@/utils/cubicBezier';

/**
 * Normalized-progress model of the cover scribble. One pure render function
 * maps elapsed time to every visual property, so entrance, exit, pause and
 * reduced motion all share the same state machine and are unit-testable.
 */

export const SCRIBBLE_VIEWBOX = { width: 3222, height: 3114 } as const;

/** Diagonal-based reference length from the spec: sqrt((w^2 + h^2) / 2). */
export const SCRIBBLE_DIAGONAL = Math.sqrt(
  (SCRIBBLE_VIEWBOX.width ** 2 + SCRIBBLE_VIEWBOX.height ** 2) / 2,
);

export const SCRIBBLE_PATH =
  'M299.654 453.865C505.574 319.225 711.494 184.585 836.054 109.945C960.614 35.3048 997.574 24.7448 944.014 110.385C890.454 196.025 745.254 378.185 571.454 634.385C397.654 890.585 199.654 1215.3 110.854 1382.58C22.0544 1549.86 48.4544 1549.86 77.8944 1540.62C107.334 1531.38 139.014 1512.9 367.854 1319.9C596.694 1126.9 1021.73 759.945 1255.21 555.065C1488.69 350.185 1517.73 318.505 1527.41 306.145C1537.09 293.785 1526.53 301.705 1346.85 618.625C1167.17 935.545 818.694 1561.22 635.214 1896.74C451.734 2232.26 443.814 2258.66 447.654 2268.3C451.494 2277.94 467.334 2270.02 511.134 2236.9C554.934 2203.78 626.214 2145.7 966.534 1817.46C1306.85 1489.22 1914.05 892.585 2263.81 557.505C2613.57 222.425 2687.49 166.985 2741.41 129.185C2795.33 91.3848 2827.01 72.9048 2843.33 67.3448C2859.65 61.7848 2859.65 69.7048 2849.09 96.2248C2838.53 122.745 2817.41 167.625 2584.77 544.505C2352.13 921.385 1370.37 2165.43 1139.25 2537.83C908.134 2910.23 902.854 2926.07 902.774 2939.51C902.694 2952.95 907.974 2963.51 1255.21 2613.87C1602.45 2264.23 2829.73 1017.54 2903.53 1071.46C2977.33 1125.38 2176.12 2817.04 2128 3037C2079.88 3256.96 2911.24 2018.56 3172 1793';

export const SCRIBBLE_TIMING = {
  holdMs: 250,
  unwindMs: 2000,
  markHideMs: 950,
  markFadeMs: 180,
  groundFadePortion: 0.18,
  /** The exit replays the same curve backwards, shorter so the CTA feels immediate. */
  exitMs: 1100,
} as const;

const dashEase = cubicBezier(0.645, 0.045, 0.355, 1);
const widthEase = cubicBezier(0.75, 0.15, 0.15, 1);

const WIDTH_START = 0.31 * SCRIBBLE_DIAGONAL;
const WIDTH_END = 0.08 * SCRIBBLE_DIAGONAL;

export interface ScribbleFrame {
  /** Multiplier of the measured path length (0 = fully drawn, -1 = fully unwound). */
  dashOffsetRatio: number;
  strokeWidth: number;
  groundOpacity: number;
  markOpacity: number;
  done: boolean;
}

/** Visual state for a given unwind progress (0 = covered, 1 = uncovered). */
export function scribbleFrameAt(progress: number, markOpacity: number): ScribbleFrame {
  const p = clamp01(progress);
  return {
    dashOffsetRatio: -dashEase(p),
    strokeWidth: WIDTH_START + (WIDTH_END - WIDTH_START) * widthEase(p),
    groundOpacity: 1 - clamp01(p / SCRIBBLE_TIMING.groundFadePortion),
    markOpacity,
    done: p >= 1,
  };
}

/** Entrance: hold the solid cover, then unwind over 2000 ms. */
export function entranceFrame(elapsedMs: number): ScribbleFrame {
  const unwindMs = elapsedMs - SCRIBBLE_TIMING.holdMs;
  const progress = unwindMs / SCRIBBLE_TIMING.unwindMs;
  const markOpacity =
    unwindMs < SCRIBBLE_TIMING.markHideMs
      ? 1
      : 1 - clamp01((unwindMs - SCRIBBLE_TIMING.markHideMs) / SCRIBBLE_TIMING.markFadeMs);
  return scribbleFrameAt(progress, markOpacity);
}

/** Exit: wind the scribble back until the screen is covered again. */
export function exitFrame(elapsedMs: number): ScribbleFrame {
  const t = clamp01(elapsedMs / SCRIBBLE_TIMING.exitMs);
  const frame = scribbleFrameAt(1 - t, markOpacityWhileCovering(1 - t));
  return { ...frame, done: t >= 1 };
}

function markOpacityWhileCovering(progress: number): number {
  return clamp01((0.45 - progress) / 0.3);
}

export type ScribbleDirection = 'uncover' | 'cover';

export interface ScribbleState {
  /** 0 = screen covered, 1 = composition fully uncovered. */
  progress: number;
  /** Remaining solid-cover hold before the first unwind. */
  holdLeftMs: number;
  markOpacity: number;
}

export const INITIAL_SCRIBBLE_STATE: ScribbleState = {
  progress: 0,
  holdLeftMs: SCRIBBLE_TIMING.holdMs,
  markOpacity: 1,
};

/**
 * Advances the shared progress in either direction. Reversing mid-way keeps
 * the current progress, so a fast click on the CTA during the entrance winds
 * the cover back from wherever it is instead of jumping.
 */
export function stepScribble(state: ScribbleState, dtMs: number, direction: ScribbleDirection): ScribbleState {
  if (direction === 'uncover') {
    if (state.holdLeftMs > 0) {
      return { ...state, holdLeftMs: Math.max(0, state.holdLeftMs - dtMs) };
    }
    const progress = clamp01(state.progress + dtMs / SCRIBBLE_TIMING.unwindMs);
    const unwoundMs = progress * SCRIBBLE_TIMING.unwindMs;
    const markOpacity = Math.min(
      state.markOpacity,
      1 - clamp01((unwoundMs - SCRIBBLE_TIMING.markHideMs) / SCRIBBLE_TIMING.markFadeMs),
    );
    return { progress, holdLeftMs: 0, markOpacity };
  }
  const progress = clamp01(state.progress - dtMs / SCRIBBLE_TIMING.exitMs);
  return { progress, holdLeftMs: 0, markOpacity: markOpacityWhileCovering(progress) };
}

export function isScribbleSettled(state: ScribbleState, direction: ScribbleDirection): boolean {
  return direction === 'uncover' ? state.progress >= 1 : state.progress <= 0;
}

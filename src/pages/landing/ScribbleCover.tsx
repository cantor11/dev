import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import {
  INITIAL_SCRIBBLE_STATE,
  SCRIBBLE_PATH,
  SCRIBBLE_VIEWBOX,
  type ScribbleDirection,
  type ScribbleState,
  isScribbleSettled,
  scribbleFrameAt,
  stepScribble,
} from '@/pages/landing/scribbleTimeline';

/** Technical-pen copper line drawn along the centre of the graphite ribbon. */
const LINE_COLOR = '#eb8647';
const REDUCED_MOTION_FADE_MS = 700;
/** With reduced motion the finished scribble is held still before it fades. */
const REDUCED_MOTION_HOLD_MS = 650;

interface ScribbleCoverProps {
  direction: ScribbleDirection;
  /** Playback waits for fonts and the hero image so the reveal never shows a half-painted page. */
  ready: boolean;
  onSettled: (direction: ScribbleDirection) => void;
  /** Progress at mount: 0 for the first entrance, 1 when remounted to wind back. */
  initialProgress?: 0 | 1;
  /** Graphite tone of ground and ribbon (lifted on the dark theme so the unwind reads). */
  coverColor?: string;
}

/**
 * First-entrance cover for the landing: a thick graphite ribbon following the
 * scribble path unwinds (stroke-dashoffset 0 to -length) while its width
 * shrinks, revealing the editorial composition underneath. The same player
 * winds it back when the visitor enters the 3D portfolio.
 */
export function ScribbleCover({
  direction,
  ready,
  onSettled,
  initialProgress = 0,
  coverColor = '#11100e',
}: ScribbleCoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<SVGRectElement>(null);
  const ribbonRef = useRef<SVGPathElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const lengthRef = useRef(1);
  const stateRef = useRef<ScribbleState>(
    initialProgress === 1
      ? { progress: 1, holdLeftMs: 0, markOpacity: 0 }
      : { ...INITIAL_SCRIBBLE_STATE },
  );
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

  const paint = useCallback((state: ScribbleState) => {
    const frame = scribbleFrameAt(state.progress, state.markOpacity);
    const offset = `${frame.dashOffsetRatio * lengthRef.current}`;
    ribbonRef.current?.setAttribute('stroke-dashoffset', offset);
    ribbonRef.current?.setAttribute('stroke-width', `${frame.strokeWidth}`);
    lineRef.current?.setAttribute('stroke-dashoffset', offset);
    groundRef.current?.setAttribute('opacity', `${frame.groundOpacity}`);
    if (markRef.current) markRef.current.style.opacity = `${state.markOpacity}`;
    // Fully uncovered: take the cover out of compositing entirely
    if (rootRef.current) rootRef.current.style.visibility = state.progress >= 1 ? 'hidden' : 'visible';
  }, []);

  // Measure the path once mounted; its length drives dasharray and dashoffset
  useLayoutEffect(() => {
    const ribbon = ribbonRef.current;
    const length =
      ribbon && typeof ribbon.getTotalLength === 'function' ? ribbon.getTotalLength() : 40000;
    lengthRef.current = length;
    ribbon?.setAttribute('stroke-dasharray', `${length}`);
    lineRef.current?.setAttribute('stroke-dasharray', `${length}`);
    paint(stateRef.current);
  }, [paint]);

  // The pen line keeps ~1.5 px on screen. Its width lives in viewBox units on
  // purpose: non-scaling-stroke would also move the dash pattern to screen
  // space and desynchronise it from the ribbon.
  useEffect(() => {
    const updateLineWidth = () => {
      const sx = window.innerWidth / SCRIBBLE_VIEWBOX.width;
      const sy = window.innerHeight / SCRIBBLE_VIEWBOX.height;
      lineRef.current?.setAttribute('stroke-width', `${1.8 / Math.sqrt(Math.max(sx * sy, 1e-6))}`);
    };
    updateLineWidth();
    window.addEventListener('resize', updateLineWidth, { passive: true });
    return () => window.removeEventListener('resize', updateLineWidth);
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (isScribbleSettled(stateRef.current, direction)) {
      onSettledRef.current(direction);
      return;
    }

    if (readPrefersReducedMotion()) {
      // Reduced motion: no travelling stroke, the cover simply fades away
      const root = rootRef.current;
      if (direction === 'uncover' && root) {
        // The cover stays readable for a moment (no motion), then cross-fades
        const holdId = window.setTimeout(() => {
          root.style.transition = `opacity ${REDUCED_MOTION_FADE_MS}ms ease-out`;
          root.style.opacity = '0';
        }, REDUCED_MOTION_HOLD_MS);
        const doneId = window.setTimeout(() => {
          stateRef.current = { progress: 1, holdLeftMs: 0, markOpacity: 0 };
          paint(stateRef.current);
          onSettledRef.current(direction);
        }, REDUCED_MOTION_HOLD_MS + REDUCED_MOTION_FADE_MS);
        return () => {
          window.clearTimeout(holdId);
          window.clearTimeout(doneId);
        };
      }
      stateRef.current = {
        progress: direction === 'uncover' ? 1 : 0,
        holdLeftMs: 0,
        markOpacity: direction === 'uncover' ? 0 : 1,
      };
      paint(stateRef.current);
      onSettledRef.current(direction);
      return;
    }

    let raf = 0;
    let last = 0;
    let settled = false;

    const tick = (now: number) => {
      const dt = last === 0 ? 0 : Math.min(now - last, 50);
      last = now;
      stateRef.current = stepScribble(stateRef.current, dt, direction);
      paint(stateRef.current);
      if (isScribbleSettled(stateRef.current, direction)) {
        settled = true;
        raf = 0;
        onSettledRef.current(direction);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!settled && raf === 0) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [direction, ready, paint]);

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-60">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${SCRIBBLE_VIEWBOX.width} ${SCRIBBLE_VIEWBOX.height}`}
        preserveAspectRatio="none"
        fill="none"
      >
        <rect
          ref={groundRef}
          width={SCRIBBLE_VIEWBOX.width}
          height={SCRIBBLE_VIEWBOX.height}
          fill={coverColor}
        />
        <path
          ref={ribbonRef}
          d={SCRIBBLE_PATH}
          stroke={coverColor}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={lineRef}
          d={SCRIBBLE_PATH}
          stroke={LINE_COLOR}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div ref={markRef} className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="font-display text-5xl font-medium italic tracking-tight text-[#eb8647] sm:text-6xl">
            JC
          </span>
          <span className="h-px w-10 bg-[#eb8647]" />
        </div>
      </div>
    </div>
  );
}

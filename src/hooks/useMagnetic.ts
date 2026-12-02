import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

const FOLLOW = 0.16;

interface MagneticOptions {
  /** How far outside the element the pull starts, in px. */
  reach?: number;
  /** Largest drift, in px. Keep it below the gap to the nearest neighbour. */
  maxShift?: number;
  /** Share of the pointer offset the element follows. */
  strength?: number;
}

/**
 * Magnetic pull for a primary CTA wrapper on fine-pointer devices when motion
 * is enabled. Attach to a wrapper so the button keeps its own press scale.
 */
export function useMagnetic<T extends HTMLElement>({ reach = 36, maxShift = 7, strength = 0.22 }: MagneticOptions = {}) {
  const ref = useRef<T>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || reducedMotion) return;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;
    let cachedRect: DOMRect | null = null;

    const invalidateRect = () => {
      cachedRect = null;
    };

    const tick = () => {
      current.x += (target.x - current.x) * FOLLOW;
      current.y += (target.y - current.y) * FOLLOW;
      el.style.transform = `translate3d(${current.x.toFixed(2)}px, ${current.y.toFixed(2)}px, 0)`;
      const settled = Math.abs(target.x - current.x) < 0.05 && Math.abs(target.y - current.y) < 0.05;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      if (!cachedRect) cachedRect = el.getBoundingClientRect();
      const rect = cachedRect;
      const inside =
        event.clientX > rect.left - reach &&
        event.clientX < rect.right + reach &&
        event.clientY > rect.top - reach &&
        event.clientY < rect.bottom + reach;
      const clamp = (v: number) => Math.max(-maxShift, Math.min(maxShift, v));
      target.x = inside ? clamp((event.clientX - (rect.left + rect.width / 2)) * strength) : 0;
      target.y = inside ? clamp((event.clientY - (rect.top + rect.height / 2)) * strength) : 0;
      kick();
    };
    const onLeaveWindow = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true, capture: true });
    window.addEventListener('resize', invalidateRect, { passive: true });
    document.addEventListener('pointerleave', onLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', invalidateRect, true);
      window.removeEventListener('resize', invalidateRect);
      document.removeEventListener('pointerleave', onLeaveWindow);
      cancelAnimationFrame(frame);
      el.style.transform = '';
    };
  }, [reach, maxShift, strength, reducedMotion]);

  return ref;
}

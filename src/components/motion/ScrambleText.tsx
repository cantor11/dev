import { useEffect, useRef, useState } from 'react';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { scrambleFrame } from '@/utils/scramble';

const DURATION_MS = 380;

/**
 * Decodes a label letter by letter when it changes (about 380 ms), like a
 * signal locking in. The final text reserves the width, so nothing shifts;
 * screen readers only get the final text. Instant with reduced motion.
 */
export function ScrambleText({
  text,
  className,
  animateOnMount = false,
}: {
  text: string;
  className?: string;
  /** Decode on mount too (for labels that remount on every change). */
  animateOnMount?: boolean;
}) {
  const [shown, setShown] = useState(text);
  const first = useRef(!animateOnMount);

  useEffect(() => {
    if (first.current || readPrefersReducedMotion()) {
      first.current = false;
      setShown(text);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      setShown(progress >= 1 ? text : scrambleFrame(text, progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return (
    <span className={`relative inline-block ${className ?? ''}`}>
      <span className="invisible">{text}</span>
      <span aria-hidden="true" className="absolute inset-0 whitespace-nowrap">
        {shown}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

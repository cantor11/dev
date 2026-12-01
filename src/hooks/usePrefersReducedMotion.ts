import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const MOTION_KEY = 'jc-portfolio-motion';
const MOTION_EVENT = 'jc-motion-change';

/**
 * Motion the visitor chose inside the site ("Movimiento ambiental"), if any.
 * An explicit choice wins over the operating system setting, so someone with
 * animations disabled in Windows can still turn them on here (and the other
 * way round). Without a choice, the OS `prefers-reduced-motion` is followed.
 */
export function readMotionChoice(): 'on' | 'off' | null {
  try {
    const value = typeof window === 'undefined' ? null : window.localStorage.getItem(MOTION_KEY);
    return value === 'on' || value === 'off' ? value : null;
  } catch {
    return null;
  }
}

export function saveMotionChoice(enabled: boolean): void {
  try {
    window.localStorage.setItem(MOTION_KEY, enabled ? 'on' : 'off');
  } catch {
    // Blocked storage: the choice lasts for this visit only
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(MOTION_EVENT));
}

function readSystemReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(QUERY).matches);
}

/** True when motion should be reduced: the visitor's choice first, then the OS. */
export function readPrefersReducedMotion(): boolean {
  const choice = readMotionChoice();
  if (choice) return choice === 'off';
  return readSystemReducedMotion();
}

/**
 * Mirrors the effective preference on <html data-motion="full|reduced"> so the
 * stylesheet follows the in-site choice as well, not only the OS media query.
 */
export function installMotionAttribute(): void {
  if (typeof document === 'undefined') return;
  const apply = () => {
    document.documentElement.dataset.motion = readPrefersReducedMotion() ? 'reduced' : 'full';
  };
  apply();
  window.matchMedia?.(QUERY).addEventListener?.('change', apply);
  window.addEventListener(MOTION_EVENT, apply);
}

/** Live value that follows both the OS setting and the in-site choice. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(readPrefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => setReduced(readPrefersReducedMotion());
    const mql = window.matchMedia?.(QUERY);
    update();
    mql?.addEventListener?.('change', update);
    window.addEventListener(MOTION_EVENT, update);
    return () => {
      mql?.removeEventListener?.('change', update);
      window.removeEventListener(MOTION_EVENT, update);
    };
  }, []);

  return reduced;
}

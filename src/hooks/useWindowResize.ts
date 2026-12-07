import { type RefObject, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { RootState } from '@react-three/fiber';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { computeTargetDpr } from '@/utils/qualityDpr';

/**
 * Synchronizes R3F viewport size, quality-capped DPR, and camera projection
 * matrix within a single animation frame (<= 16ms) with debouncing on resize
 * and mobile orientation changes.
 */
export function useWindowResize(
  state: RootState | null,
  debounceMs = 12,
  dprFactorRef?: RefObject<number>,
  renderScaleRef?: RefObject<number>,
): void {
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!state) return;

    const applyResize = () => {
      const width = window.innerWidth;
      const height = Math.max(window.innerHeight, 1);
      const preset = usePortfolioStore.getState().qualityPreset;
      const clampedDpr = computeTargetDpr(preset, dprFactorRef?.current ?? 1);

      state.setDpr(clampedDpr * (renderScaleRef?.current ?? 1));
      state.setSize(width, height);

      if (state.camera instanceof THREE.PerspectiveCamera) {
        state.camera.aspect = width / height;
        state.camera.updateProjectionMatrix();
      }
      state.invalidate();
    };

    const handleResize = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
        }
        rafRef.current = window.requestAnimationFrame(applyResize);
      }, debounceMs);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [state, debounceMs, dprFactorRef, renderScaleRef]);
}

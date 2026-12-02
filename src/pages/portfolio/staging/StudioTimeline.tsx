import { useEffect, useRef } from 'react';
import { useProgress } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { lofi } from '@/audio/lofiEngine';
import { decaySpeechPulse } from '@/audio/speechPulse';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { studioClock, studioUniforms } from '@/shaders/studioSurface';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const REVEAL_SECONDS = 2.2;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Drives the shared studio uniforms before any other frame subscriber
 * (priority -1 keeps R3F's automatic render loop): the ambient clock that
 * freezes when ambient motion is paused, the construction reveal once the
 * scene is ready, and the copper accent that follows the active theme.
 */
export function StudioTimeline() {
  const theme = usePortfolioStore((s) => s.theme);
  const revealClockRef = useRef(0);

  // Reset the shared GLSL construction reveal on every 3D mount so alternating
  // 3D -> 2D -> 3D (or Cover -> 3D) always builds the meshes cleanly from 0
  useEffect(() => {
    revealClockRef.current = 0;
    studioUniforms.uStudioReveal.value = readPrefersReducedMotion() ? 1 : 0;
    return () => {
      studioUniforms.uStudioReveal.value = 0;
    };
  }, []);

  useEffect(() => {
    studioUniforms.uStudioAccent.value.set(theme === 'dark' ? '#eb8647' : '#b84a14');
  }, [theme]);

  useFrame((_, delta) => {
    const { ambientMotion, isAssetReady } = usePortfolioStore.getState();
    const dt = Math.min(delta, 0.1);

    studioClock.delta = ambientMotion ? dt : 0;
    studioUniforms.uStudioTime.value += studioClock.delta;
    // Audio-reactive emitters follow the lofi loudness (0 when muted or paused)
    // and the contact assistant while it is answering
    const speech = decaySpeechPulse(dt);
    studioUniforms.uStudioAudio.value = ambientMotion ? Math.max(lofi.getLevel(), speech) : 0;

    const reveal = studioUniforms.uStudioReveal;
    // Wait until the loading overlay is gone so the construction is actually seen
    if (!isAssetReady || useProgress.getState().active || reveal.value >= 1) return;

    if (readPrefersReducedMotion()) {
      reveal.value = 1;
      return;
    }
    revealClockRef.current += dt;
    reveal.value = easeInOutCubic(Math.min(1, revealClockRef.current / REVEAL_SECONDS));
  }, -1);

  return null;
}

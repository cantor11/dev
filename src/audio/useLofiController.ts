import { useEffect } from 'react';
import { ensureAudioBus, resumeAudioBus } from '@/audio/audioBus';
import { lofi } from '@/audio/lofiEngine';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/** Starts or resumes the loop when the visitor wants sound (call inside a gesture). */
export function startLofiIfEnabled(): void {
  if (usePortfolioStore.getState().soundEnabled) lofi.start();
}

/** Toggle used by both the landing and the 3D HUD; runs inside the click gesture. */
export function toggleLofi(): void {
  const { soundEnabled, setSoundEnabled } = usePortfolioStore.getState();
  const next = !soundEnabled;
  setSoundEnabled(next);
  if (next) lofi.start();
  else lofi.pause();
}

/**
 * One-click mute for the whole site (music and interface effects together).
 * If anything is audible it silences everything; otherwise it turns both on.
 */
export function toggleAllSound(): void {
  const { soundEnabled, sfxEnabled, setSoundEnabled, setSfxEnabled } = usePortfolioStore.getState();
  const turnOn = !(soundEnabled || sfxEnabled);
  setSoundEnabled(turnOn);
  setSfxEnabled(turnOn);
  if (turnOn) {
    ensureAudioBus();
    resumeAudioBus();
    lofi.start();
  } else {
    // The fade-out ends by suspending the shared context (nothing keeps it alive)
    lofi.pause();
  }
}

/**
 * App-level wiring for the lofi loop:
 * - mirrors the engine status into the store for the UI;
 * - unlocks audio on the first pointer or key gesture (autoplay policy);
 * - suspends while the tab is hidden and resumes on return if still enabled.
 */
export function useLofiController(): void {
  const setAudioStatus = usePortfolioStore((s) => s.setAudioStatus);

  useEffect(() => lofi.subscribe(setAudioStatus), [setAudioStatus]);

  useEffect(() => {
    const unlock = () => {
      // The shared context is unlocked even with the music muted, so effects work on their own
      if (usePortfolioStore.getState().sfxEnabled) {
        ensureAudioBus();
        resumeAudioBus();
      }
      startLofiIfEnabled();
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  useEffect(() => {
    let pausedByVisibility = false;
    const onVisibility = () => {
      if (document.hidden && lofi.getStatus() === 'playing') {
        pausedByVisibility = true;
        lofi.pause();
      } else if (!document.hidden && pausedByVisibility) {
        pausedByVisibility = false;
        startLofiIfEnabled();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}

import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { LoaderPanel } from '@/components/hud/LoaderPanel';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/** Six blinds staggered 55 ms apart, each closing in 480 ms (300 ms fade with reduced motion). */
const EXIT_MS = 900;
const REDUCED_EXIT_MS = 320;
const CACHED_SWEEP_MS = 560;

export function LoadingOverlay() {
  const { active, progress, loaded, total } = useProgress();
  const isAssetReady = usePortfolioStore((s) => s.isAssetReady);
  const sceneError = usePortfolioStore((s) => s.sceneError);
  const locale = usePortfolioStore((s) => s.locale);

  // A failed scene never becomes ready: step aside so its recovery card is reachable
  const isVisible = !sceneError && (!isAssetReady || active);
  const [mounted, setMounted] = useState(isVisible);
  const [cachedProgress, setCachedProgress] = useState(() => (readPrefersReducedMotion() ? 100 : 12));

  // Keep the panel mounted while it fades out so the scene is uncovered smoothly.
  // When a scene error occurs, unmount immediately so RecoveryCard is never obscured.
  useEffect(() => {
    if (sceneError) {
      setMounted(false);
      return;
    }
    if (isVisible) {
      setMounted(true);
      return;
    }
    const id = window.setTimeout(() => {
      setMounted(false);
      const scene = usePortfolioStore.getState();
      if (scene.appPhase === 'world' && scene.sceneEntrance === 'loading') {
        scene.setSceneEntrance('revealed');
      }
    }, readPrefersReducedMotion() ? REDUCED_EXIT_MS : EXIT_MS);
    return () => window.clearTimeout(id);
  }, [isVisible, sceneError]);

  // Smooth drafting-ring sweep when re-entering 3D with cached GLBs
  useEffect(() => {
    if (!isVisible || active || readPrefersReducedMotion()) return;
    let rafId = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / CACHED_SWEEP_MS);
      const eased = 1 - (1 - t) ** 3;
      setCachedProgress(Math.round(12 + eased * 84));
      if (t < 1) rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, active]);

  if (!mounted || sceneError) return null;

  const detail = active
    ? locale === 'es'
      ? `Recursos ${loaded} de ${total}`
      : `Assets ${loaded} of ${total}`
    : locale === 'es'
      ? 'Montando la maqueta'
      : 'Assembling the scale model';

  const displayProgress = !isVisible ? 100 : active ? Math.max(8, progress) : cachedProgress;

  return <LoaderPanel progress={displayProgress} detail={detail} leaving={!isVisible} />;
}

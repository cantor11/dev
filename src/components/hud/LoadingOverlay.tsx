import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { LoaderPanel } from '@/components/hud/LoaderPanel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/** Six blinds staggered 55 ms apart, each closing in 480 ms. */
const EXIT_MS = 900;

export function LoadingOverlay() {
  const { active, progress, loaded, total } = useProgress();
  const isAssetReady = usePortfolioStore((s) => s.isAssetReady);
  const sceneError = usePortfolioStore((s) => s.sceneError);
  const locale = usePortfolioStore((s) => s.locale);

  // A failed scene never becomes ready: step aside so its recovery card is reachable
  const isVisible = !sceneError && (!isAssetReady || active);
  const [mounted, setMounted] = useState(isVisible);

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
    const id = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(id);
  }, [isVisible, sceneError]);

  if (!mounted || sceneError) return null;

  const detail = active
    ? locale === 'es'
      ? `Recursos ${loaded} de ${total}`
      : `Assets ${loaded} of ${total}`
    : locale === 'es'
      ? 'Montando la maqueta'
      : 'Assembling the scale model';

  return <LoaderPanel progress={active ? Math.max(8, progress) : 100} detail={detail} leaving={!isVisible} />;
}

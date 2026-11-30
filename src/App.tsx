import { Suspense, lazy } from 'react';
import { startLofiIfEnabled, useLofiController } from '@/audio/useLofiController';
import { LoaderPanel } from '@/components/hud/LoaderPanel';
import { LandingPage } from '@/pages/landing/LandingPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/**
 * The 3D page (three, R3F, postprocessing) is a separate chunk: the 2D cover
 * paints without it, and the cover prefetches it in idle time so the GLB
 * preloads start before the visitor clicks "Ver portafolio".
 */
const loadPortfolioPage = () => import('@/pages/portfolio/PortfolioPage');

const PortfolioPage = lazy(() =>
  loadPortfolioPage().then((module) => ({ default: module.PortfolioPage })),
);

function prefetchPortfolio(): void {
  void loadPortfolioPage();
}

export function App() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const locale = usePortfolioStore((s) => s.locale);
  useLofiController();

  if (appPhase === 'landing') {
    return <LandingPage onPrefetch={prefetchPortfolio} onEnterIntent={startLofiIfEnabled} />;
  }

  return (
    <Suspense
      fallback={
        <LoaderPanel
          progress={8}
          detail={locale === 'es' ? 'Cargando motor WebGL2' : 'Loading WebGL2 engine'}
        />
      }
    >
      <PortfolioPage />
    </Suspense>
  );
}

export default App;

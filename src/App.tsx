import { Suspense, lazy, useEffect, useState } from 'react';
import { startLofiIfEnabled, useLofiController } from '@/audio/useLofiController';
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary';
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
  // Best effort: a failed prefetch is retried (and reported) by the real load
  loadPortfolioPage().catch(() => undefined);
}

/** HTML version of the portfolio: a small chunk with no three.js in it. */
const ClassicPage = lazy(() =>
  import('@/pages/classic/ClassicPage').then((module) => ({ default: module.ClassicPage })),
);

/** Bilingual Google Drive CV picker: loaded on first click so the 2D cover stays lean. */
const ResumeModal = lazy(() =>
  import('@/components/modals/ResumeModal').then((module) => ({ default: module.ResumeModal })),
);

export function App() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const locale = usePortfolioStore((s) => s.locale);
  const resumeModalOpen = usePortfolioStore((s) => s.resumeModalOpen);
  const [resumeMounted, setResumeMounted] = useState(false);
  useLofiController();

  useEffect(() => {
    if (resumeModalOpen) setResumeMounted(true);
  }, [resumeModalOpen]);

  const view =
    appPhase === 'landing' ? (
      <LandingPage onPrefetch={prefetchPortfolio} onEnterIntent={startLofiIfEnabled} />
    ) : appPhase === 'classic' ? (
      // Each lazy view gets its own boundary: a failed chunk or render error shows
      // a way forward (retry, classic view, resume) instead of a blank page
      <AppErrorBoundary key="classic">
        <Suspense fallback={<div className="h-dvh bg-[var(--bg-stage)]" />}>
          <ClassicPage />
        </Suspense>
      </AppErrorBoundary>
    ) : (
      <AppErrorBoundary key="world">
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
      </AppErrorBoundary>
    );

  return (
    <>
      {view}
      {resumeMounted && (
        <Suspense fallback={null}>
          <ResumeModal />
        </Suspense>
      )}
    </>
  );
}

export default App;

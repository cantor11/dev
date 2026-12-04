import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { startLofiIfEnabled, useLofiController } from '@/audio/useLofiController';
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary';
import { LoaderPanel } from '@/components/hud/LoaderPanel';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { LandingPage } from '@/pages/landing/LandingPage';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { inertWhen } from '@/utils/inert';

/**
 * The 3D page (three, R3F, postprocessing) is a separate chunk: the 2D cover
 * paints without it, and the cover prefetches it on 3D intent so the GLB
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
const loadClassicPage = () => import('@/pages/classic/ClassicPage');
const ClassicPage = lazy(() =>
  loadClassicPage().then((module) => ({ default: module.ClassicPage })),
);

/** CLI boot + pure-ASCII transition into the 2D classic view (separate lazy chunk). */
const ClassicBootOverlay = lazy(() =>
  import('@/pages/classic/ClassicBootOverlay').then((module) => ({ default: module.ClassicBootOverlay })),
);

/** Bilingual Google Drive CV picker: loaded on first click so the 2D cover stays lean. */
const ResumeModal = lazy(() =>
  import('@/components/modals/ResumeModal').then((module) => ({ default: module.ResumeModal })),
);

export function App() {
  const appPhase = usePortfolioStore((s) => s.appPhase);
  const classicBootActive = usePortfolioStore((s) => s.classicBootActive);
  const finishClassicBoot = usePortfolioStore((s) => s.finishClassicBoot);
  const locale = usePortfolioStore((s) => s.locale);
  const resumeModalOpen = usePortfolioStore((s) => s.resumeModalOpen);
  const [resumeMounted, setResumeMounted] = useState(false);
  const [classicChunkReady, setClassicChunkReady] = useState(false);
  const titleMotionPlayed = useRef(false);
  const reducedMotion = usePrefersReducedMotion();
  const showTabMotion = appPhase !== 'landing' && !classicBootActive && !reducedMotion;
  useLofiController();

  useEffect(() => {
    if (!showTabMotion || titleMotionPlayed.current || document.hidden) return;
    titleMotionPlayed.current = true;

    const title = document.title;
    const ticker = `${title} · `;
    let offset = 0;
    const timer = window.setInterval(() => {
      offset += 1;
      if (offset === ticker.length) {
        stop();
        return;
      }
      document.title = ticker.slice(offset) + ticker.slice(0, offset);
    }, 160);

    function stop() {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', stopWhenHidden);
      document.title = title;
    }

    function stopWhenHidden() {
      if (document.hidden) stop();
    }

    document.addEventListener('visibilitychange', stopWhenHidden);
    return stop;
  }, [showTabMotion]);

  useEffect(() => {
    if (resumeModalOpen) setResumeMounted(true);
  }, [resumeModalOpen]);

  useEffect(() => {
    if (appPhase !== 'classic' || classicChunkReady) return;
    let active = true;
    loadClassicPage()
      .then(() => {
        if (active) setClassicChunkReady(true);
      })
      .catch(() => {
        if (active) setClassicChunkReady(true);
      });
    return () => {
      active = false;
    };
  }, [appPhase, classicChunkReady]);

  const view =
    appPhase === 'landing' ? (
      <LandingPage onPrefetch={prefetchPortfolio} onEnterIntent={startLofiIfEnabled} />
    ) : appPhase === 'classic' ? (
      // Each lazy view gets its own boundary: a failed chunk or render error shows
      // a way forward (retry, classic view, resume) instead of a blank page
      <AppErrorBoundary key="classic">
        <div
          className="h-dvh w-full"
          aria-hidden={classicBootActive || undefined}
          {...inertWhen(classicBootActive)}
        >
          <Suspense fallback={<div className="h-dvh bg-[var(--bg-stage)]" />}>
            <ClassicPage />
          </Suspense>
        </div>
        {classicBootActive && (
          <Suspense fallback={<div className="fixed inset-0 z-50 bg-[var(--bg-stage)]" />}>
            <ClassicBootOverlay chunkReady={classicChunkReady} onComplete={finishClassicBoot} />
          </Suspense>
        )}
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

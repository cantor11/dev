import '@/styles/hud.css';
import { SceneCanvas } from '@/components/canvas/SceneCanvas';
import { BottomTelemetryHUD } from '@/components/hud/BottomTelemetryHUD';
import { ContextLostNotice } from '@/components/hud/ContextLostNotice';
import { LoadingOverlay } from '@/components/hud/LoadingOverlay';
import { ReactiveCursor } from '@/components/hud/ReactiveCursor';
import { TopNavHUD } from '@/components/hud/TopNavHUD';
import { DetailDialog25D } from '@/components/modals/DetailDialog25D';
import { Backdrop } from '@/pages/portfolio/backdrop/Backdrop';
import { CameraRig } from '@/pages/portfolio/controls/CameraRig';
import { PortfolioLights } from '@/pages/portfolio/lights/PortfolioLights';
import { PortfolioPostProcessing } from '@/pages/portfolio/postprocessing/PortfolioPostProcessing';
import { PortfolioStaging } from '@/pages/portfolio/staging/PortfolioStaging';
import { StudioTimeline } from '@/pages/portfolio/staging/StudioTimeline';
import { StationsWorld } from '@/pages/portfolio/world/StationsWorld';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const ArcadeOverlay = lazy(() => import('@/components/hud/ArcadeOverlay').then((module) => ({ default: module.ArcadeOverlay })));

export function PortfolioPage() {
  const locale = usePortfolioStore((s) => s.locale);
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);
  const stage = useRef<HTMLDivElement>(null);
  const sceneEntrance = usePortfolioStore((s) => s.sceneEntrance);
  const setAmbientMotion = usePortfolioStore((s) => s.setAmbientMotion);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    // Automatic: follows the OS or the saved choice, without saving anything
    setAmbientMotion(!prefersReducedMotion, { remember: false });
  }, [prefersReducedMotion, setAmbientMotion]);

  return (
    <div data-arcade={arcadeActive || undefined} className="relative h-dvh w-screen overflow-hidden bg-[var(--bg-stage)]">
      {/* A button, not a #link: the hash is the station route */}
      <button
        type="button"
        className="skip-link"
        onClick={() => document.getElementById('station-heading')?.focus()}
      >
        {locale === 'es' ? 'Saltar a las acciones de la estación' : 'Skip to the station actions'}
      </button>
      <TopNavHUD />

      <div ref={stage} className="portfolio-stage absolute inset-0">
        <main
          data-entrance={sceneEntrance}
          className="h-full w-full select-none"
          aria-label={
            locale === 'es'
              ? 'Escenario 3D interactivo del portafolio de Junior Cantor'
              : 'Interactive 3D portfolio stage for Junior Cantor'
          }
        >
          <h1 className="sr-only">
            {locale === 'es' ? 'Junior Cantor, portafolio 3D' : 'Junior Cantor, 3D portfolio'}
          </h1>
          <SceneCanvas>
            <StudioTimeline />
            <PortfolioStaging />
            <Backdrop />
            <PortfolioLights />
            <CameraRig />
            <StationsWorld />
            <PortfolioPostProcessing />
          </SceneCanvas>
        </main>
        {arcadeActive && <Suspense fallback={null}><ArcadeOverlay stage={stage} /></Suspense>}
      </div>

      <BottomTelemetryHUD />
      <ReactiveCursor />
      <DetailDialog25D />
      <ContextLostNotice />
      <LoadingOverlay />
    </div>
  );
}

import { lazy, Suspense, useRef } from 'react';
import type * as THREE from 'three';
import { GlbModel } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { getStationById } from '@/data/portfolioData';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { WorkstationScreens } from '@/pages/portfolio/world/WorkstationScreens';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const DeskArcade = lazy(() => import('./DeskArcade').then((module) => ({ default: module.DeskArcade })));

export function AboutStation() {
  const station = getStationById('sobre-mi');
  const locale = usePortfolioStore((s) => s.locale);
  const arcadeActive = usePortfolioStore((s) => s.arcadeActive);
  const stationRef = useRef<THREE.Group>(null);

  return (
    <group ref={stationRef} name="station-sobre-mi" position={station.position}>
      <InteractiveNode nodeId="workstation-hero">
        <GlbModel url="/models-3d/workstation.glb" />
      </InteractiveNode>
      <WorkstationScreens stationRef={stationRef} />
      {arcadeActive && <Suspense fallback={null}><DeskArcade /></Suspense>}

      <StationLabel
        position={[0, 2.08, -0.25]}
        text={locale === 'es' ? 'Junior Cantor · Sistemas y Datos' : 'Junior Cantor · Systems & Data'}
      />
    </group>
  );
}

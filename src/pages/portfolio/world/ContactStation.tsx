import * as THREE from 'three';
import { GlbModel, type ModelFrameHandler } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { getStationById } from '@/data/portfolioData';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const BEACON_NODES = ['ct_beacon_ring'] as const;
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/** The tilted halo precesses around the mast; hovering the lectern speeds it up. */
const animateBeacon: ModelFrameHandler = (nodes, dt, hover) => {
  nodes.ct_beacon_ring?.rotateOnWorldAxis(WORLD_UP, dt * (0.55 + hover * 1.2));
};

export function ContactStation() {
  const station = getStationById('contacto');
  const locale = usePortfolioStore((s) => s.locale);

  return (
    <group name="station-contacto" position={station.position}>
      <InteractiveNode nodeId="contact-terminal">
        <GlbModel url="/models-3d/contact-beacon.glb" nodes={BEACON_NODES} onFrame={animateBeacon} />
      </InteractiveNode>

      <StationLabel
        position={[0, 2.66, 0]}
        text={locale === 'es' ? 'Contacto y Hoja de Vida' : 'Contact & Resume'}
      />
    </group>
  );
}

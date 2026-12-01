import { useEffect, useMemo } from 'react';
import { GlbModel, type ModelFrameHandler } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { StudioGroup } from '@/components/canvas/StudioGroup';
import { getStationById } from '@/data/portfolioData';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';

const GIMBAL_NODES = ['pr_ring_outer', 'pr_ring_inner', 'pr_web3d_core'] as const;

/**
 * Web 3D gimbal. The glTF nests the nodes (outer ring > inner ring > core), so
 * each rotation is local to its parent like a real gimbal: the outer ring
 * turns on the frame axle (X), the inner ring on its pins (Y) and the faceted
 * core on its own axle (X).
 */
const animateGimbal: ModelFrameHandler = (nodes, dt, hover) => {
  const boost = 1 + hover * 1.6;
  nodes.pr_ring_outer?.rotateX(dt * 0.55 * boost);
  nodes.pr_ring_inner?.rotateY(dt * 0.85 * boost);
  nodes.pr_web3d_core?.rotateX(dt * 0.4 * boost);
};

/** Polars transform stage of the data manifold, selectable on its own. */
function DataStageModule() {
  const geometries = useMemo(
    () => ({
      body: createChamferBoxGeometry(0.38, 0.26, 0.38, 0.016),
      band: createChamferBoxGeometry(0.394, 0.04, 0.394, 0.006),
      slot: createChamferBoxGeometry(0.22, 0.016, 0.01, 0.003),
    }),
    [],
  );

  useEffect(
    () => () => {
      geometries.body.dispose();
      geometries.band.dispose();
      geometries.slot.dispose();
    },
    [geometries],
  );

  return (
    <StudioGroup scanKey="projects-data">
      <mesh geometry={geometries.body} castShadow receiveShadow>
        <meshStandardMaterial color="#3d3a35" metalness={0.62} roughness={0.44} />
      </mesh>
      <mesh geometry={geometries.band} position={[0, 0.06, 0]} castShadow>
        <meshStandardMaterial
          color="#5cb88d"
          emissive="#2f7a57"
          emissiveIntensity={0.7}
          metalness={0.2}
          roughness={0.34}
        />
      </mesh>
      {[-0.05, -0.01].map((y) => (
        <mesh key={y} geometry={geometries.slot} position={[0, y, 0.191]}>
          <meshStandardMaterial color="#1c1a17" metalness={0.4} roughness={0.7} />
        </mesh>
      ))}
    </StudioGroup>
  );
}

export function ProjectsStation() {
  const station = getStationById('proyectos');
  const locale = usePortfolioStore((s) => s.locale);

  return (
    <group name="station-proyectos" position={station.position}>
      {/* The data module sits on the same plinth, so it is nested: hovering the
          stage scales and lifts everything together, hovering the module lifts
          only the module (same pattern as the skills hub and its crown) */}
      <InteractiveNode nodeId="projects-web3d">
        <GlbModel url="/models-3d/projects-stage.glb" nodes={GIMBAL_NODES} onFrame={animateGimbal} />
        <InteractiveNode nodeId="projects-data" position={[0.88, 1.18, -0.02]}>
          <DataStageModule />
        </InteractiveNode>
      </InteractiveNode>

      <StationLabel
        position={[0, 2.38, 0]}
        text={locale === 'es' ? 'Proyectos Web 3D y Datos' : 'Web 3D & Data Projects'}
      />
    </group>
  );
}

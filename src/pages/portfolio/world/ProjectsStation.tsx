import { useEffect, useMemo } from 'react';
import { GlbModel, type ModelFrameHandler } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { StudioGroup } from '@/components/canvas/StudioGroup';
import { getStationById } from '@/data/portfolioData';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { createChamferBoxGeometry } from '@/utils/chamferGeometry';

const GIMBAL_NODES = ['pr_ring_outer', 'pr_ring_inner', 'pr_web3d_core'] as const;

/** Web 3D gimbal: outer ring turns on the axle, inner ring on Y, faceted core tumbles. */
const animateGimbal: ModelFrameHandler = (nodes, dt, hover) => {
  const boost = 1 + hover * 1.6;
  nodes.pr_ring_outer?.rotateX(dt * 0.55 * boost);
  nodes.pr_ring_inner?.rotateY(dt * 0.85 * boost);
  const core = nodes.pr_web3d_core;
  if (core) {
    core.rotation.y += dt * 0.4 * boost;
    core.rotation.x += dt * 0.16 * boost;
  }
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
      <InteractiveNode nodeId="projects-web3d">
        <GlbModel url="/models-3d/projects-stage.glb" nodes={GIMBAL_NODES} onFrame={animateGimbal} />
      </InteractiveNode>

      <InteractiveNode nodeId="projects-data" position={[0.88, 1.18, -0.02]}>
        <DataStageModule />
      </InteractiveNode>

      <StationLabel
        position={[0, 2.38, 0]}
        text={locale === 'es' ? 'Proyectos Web 3D y Datos' : 'Web 3D & Data Projects'}
      />
    </group>
  );
}

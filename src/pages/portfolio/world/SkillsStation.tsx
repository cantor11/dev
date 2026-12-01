import { useEffect, useMemo } from 'react';
import { GlbModel } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { StudioGroup } from '@/components/canvas/StudioGroup';
import { getStationById } from '@/data/portfolioData';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { createChamferPrismGeometry } from '@/utils/chamferGeometry';

/** Archival crown on top of the chronological totem (certifications). */
function CertificationCrown() {
  const geometries = useMemo(
    () => ({
      crown: createChamferPrismGeometry(0.28, 0.31, 0.14, 8, 0.014),
      lens: createChamferPrismGeometry(0.14, 0.18, 0.05, 8, 0.008),
    }),
    [],
  );

  useEffect(
    () => () => {
      geometries.crown.dispose();
      geometries.lens.dispose();
    },
    [geometries],
  );

  return (
    <StudioGroup scanKey="certifications-totem">
      <mesh geometry={geometries.crown} castShadow receiveShadow>
        <meshStandardMaterial color="#c9773f" metalness={0.82} roughness={0.3} />
      </mesh>
      {/* Named like the baked beacon so the shared GLSL patch makes it breathe */}
      <mesh geometry={geometries.lens} position={[0, 0.095, 0]} castShadow>
        <meshStandardMaterial
          name="beaconLens"
          color="#e2915a"
          emissive="#d47b45"
          emissiveIntensity={0.85}
          metalness={0.2}
          roughness={0.26}
        />
      </mesh>
    </StudioGroup>
  );
}

export function SkillsStation() {
  const station = getStationById('habilidades');
  const locale = usePortfolioStore((s) => s.locale);

  return (
    <group name="station-habilidades" position={station.position}>
      {/*
        The crown sits on top of the totem, so it is nested in the hub node:
        when the hub lifts and scales on hover the crown rides with it, and it
        still keeps its own hover and selection (its handlers stop propagation).
      */}
      <InteractiveNode nodeId="skills-core">
        <GlbModel url="/models-3d/skills-hub.glb" />
        <InteractiveNode nodeId="certifications-totem" position={[0, 2.27, -0.05]}>
          <CertificationCrown />
        </InteractiveNode>
      </InteractiveNode>

      <StationLabel
        position={[0, 2.66, -0.05]}
        text={locale === 'es' ? 'Stack y Certificaciones' : 'Engineering Stack & Certs'}
      />
    </group>
  );
}

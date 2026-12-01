import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { DataMotes } from './DataMotes';
import { DraftingCompass } from './DraftingCompass';
import { GearTrain } from './GearTrain';
import { GiantCalculator } from './GiantCalculator';
import { LatticeTowers } from './LatticeTowers';
import { RadioTelescope } from './RadioTelescope';
import { RoboticArm } from './RoboticArm';
import { RubikCube } from './RubikCube';
import { Satellites } from './Satellites';
import { ServerSkyline } from './ServerSkyline';
import { SkylineLife } from './SkylineLife';
import { SwatchFan } from './SwatchFan';

/**
 * Engineering set pieces around the campus. Everything lives on layer 0 (the
 * raycaster only tests layer 1), animates from the shared ambient clock so
 * "Movimiento ambiental" freezes it, and the performance preset drops the
 * motes, the data beams and the animated windows.
 */
export function Backdrop() {
  const theme = usePortfolioStore((s) => s.theme);
  const qualityPreset = usePortfolioStore((s) => s.qualityPreset);
  const isDark = theme === 'dark';
  const rich = qualityPreset !== 'performance';

  return (
    <group name="campus-backdrop">
      <ServerSkyline isDark={isDark} animated={rich} />
      {/* Blinking rooftop lights always; the data network only with Balanced or Maximum */}
      <SkylineLife isDark={isDark} network={rich} />
      <RubikCube position={[0, 5, -54]} scale={1.5} />
      <Satellites isDark={isDark} beams={rich} />
      <RoboticArm isDark={isDark} />
      {/* Pieces around the campus, seen when orbiting away from the stations */}
      {/* One piece per direction around the campus, none repeated */}
      <GiantCalculator isDark={isDark} />
      <SwatchFan isDark={isDark} />
      <DraftingCompass isDark={isDark} />
      <RadioTelescope isDark={isDark} />
      <GearTrain isDark={isDark} />
      <LatticeTowers isDark={isDark} />
      {rich && <DataMotes isDark={isDark} />}
    </group>
  );
}

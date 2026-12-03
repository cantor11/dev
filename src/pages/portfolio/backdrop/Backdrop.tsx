import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { DataMotes } from '@/pages/portfolio/backdrop/DataMotes';
import { DraftingCompass } from '@/pages/portfolio/backdrop/DraftingCompass';
import { GearTrain } from '@/pages/portfolio/backdrop/GearTrain';
import { GiantCalculator } from '@/pages/portfolio/backdrop/GiantCalculator';
import { LatticeTowers } from '@/pages/portfolio/backdrop/LatticeTowers';
import { RadioTelescope } from '@/pages/portfolio/backdrop/RadioTelescope';
import { RoboticArm } from '@/pages/portfolio/backdrop/RoboticArm';
import { RubikCube } from '@/pages/portfolio/backdrop/RubikCube';
import { Satellites } from '@/pages/portfolio/backdrop/Satellites';
import { ServerSkyline } from '@/pages/portfolio/backdrop/ServerSkyline';
import { SkylineBoulevard } from '@/pages/portfolio/backdrop/SkylineBoulevard';
import { SkylineLife } from '@/pages/portfolio/backdrop/SkylineLife';
import { SwatchFan } from '@/pages/portfolio/backdrop/SwatchFan';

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
      <SkylineBoulevard isDark={isDark} />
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

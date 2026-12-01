import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { DataMotes } from './DataMotes';
import { RoboticArm } from './RoboticArm';
import { RubikCube } from './RubikCube';
import { Satellites } from './Satellites';
import { ServerSkyline } from './ServerSkyline';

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
      <RubikCube position={[0, 5, -54]} scale={1.5} />
      <Satellites isDark={isDark} beams={rich} />
      <RoboticArm isDark={isDark} />
      {rich && <DataMotes isDark={isDark} />}
    </group>
  );
}

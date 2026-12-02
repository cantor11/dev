import { createLcg } from '@/utils/prng';

/** Deterministic data-center skyline around the campus, shared by the towers and their lights. */

const TOWER_COUNT = 64;
const CENTER: [number, number] = [0, -5];

interface TowerSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  yaw: number;
}

/** Ring of towers (seeded LCG so the skyline never reshuffles between visits). */
export function buildSkyline(count = TOWER_COUNT, seed = 7): TowerSpec[] {
  const random = createLcg(seed);
  const towers: TowerSpec[] = [];
  let slot = 0;
  // Walk the ring and leave random gaps so the horizon breathes between blocks
  while (towers.length < count) {
    const angle = (slot / (count * 1.25)) * Math.PI * 2 + (random() - 0.5) * 0.05;
    slot += 1;
    if (random() < 0.2) continue;
    const radius = 72 + random() * 22;
    const tall = random() < 0.15;
    towers.push({
      x: CENTER[0] + Math.cos(angle) * radius,
      z: CENTER[1] + Math.sin(angle) * radius,
      width: 4 + random() * 4,
      depth: 4 + random() * 4,
      height: tall ? 11 + random() * 5 : 3.5 + random() * 5.5,
      // Face the campus so window grids read straight on
      yaw: -angle + Math.PI / 2,
    });
  }
  return towers;
}

/** Rooftops that carry an aviation light: every tall tower plus a few mid-rise ones. */
export function beaconTowers(towers: readonly TowerSpec[]): TowerSpec[] {
  return towers.filter((tower, i) => tower.height > 10.5 || (tower.height > 7.5 && i % 4 === 0));
}

export interface SkylineLink {
  from: [number, number, number];
  to: [number, number, number];
  /** Control point of the quadratic arc (raised above the midpoint). */
  via: [number, number, number];
}

/**
 * Data links between rooftops: each joins a tower to one a few slots along the
 * ring (neighbours read as a network, not as lines across the whole sky).
 */
export function skylineLinks(towers: readonly TowerSpec[], count = 12, seed = 11): SkylineLink[] {
  const random = createLcg(seed);
  const links: SkylineLink[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (links.length < count && guard < count * 20) {
    guard += 1;
    const a = Math.floor(random() * towers.length);
    const b = (a + 2 + Math.floor(random() * 5)) % towers.length;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (used.has(key)) continue;
    used.add(key);
    const ta = towers[a];
    const tb = towers[b];
    const from: [number, number, number] = [ta.x, ta.height + 0.2, ta.z];
    const to: [number, number, number] = [tb.x, tb.height + 0.2, tb.z];
    const span = Math.hypot(tb.x - ta.x, tb.z - ta.z);
    const via: [number, number, number] = [
      (ta.x + tb.x) / 2,
      Math.max(ta.height, tb.height) + 2 + span * 0.18,
      (ta.z + tb.z) / 2,
    ];
    links.push({ from, to, via });
  }
  return links;
}

/** Point at `t` (0 to 1) on a link's quadratic arc. */
export function linkPoint(link: SkylineLink, t: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const u = 1 - t;
  for (let k = 0; k < 3; k++) {
    out[k] = u * u * link.from[k] + 2 * u * t * link.via[k] + t * t * link.to[k];
  }
  return out;
}

/** Aviation-light flash: a short bright blink once per period, dark otherwise (0 to 1). */
export function beaconFlash(time: number, phase: number, period = 2.4): number {
  const local = (((time + phase) % period) + period) % period;
  return local < 0.18 ? Math.sin((local / 0.18) * Math.PI) : 0;
}

/** Cached default skyline shared between ServerSkyline and SkylineLife. */
export const STUDIO_SKYLINE: readonly TowerSpec[] = buildSkyline();

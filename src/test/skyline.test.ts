import { describe, expect, it } from 'vitest';
import { beaconFlash, beaconTowers, buildSkyline, linkPoint, skylineLinks } from '@/utils/skyline';

describe('Skyline life', () => {
  const towers = buildSkyline();

  it('is deterministic and puts lights on the tall rooftops', () => {
    expect(buildSkyline()).toEqual(towers);
    const beacons = beaconTowers(towers);
    expect(beacons.length).toBeGreaterThan(5);
    expect(beacons.every((t) => t.height > 7.5)).toBe(true);
  });

  it('links distinct rooftops with arcs that start and end on them and rise in between', () => {
    const links = skylineLinks(towers);
    expect(links).toHaveLength(12);
    const keys = new Set(links.map((l) => `${l.from.join()}|${l.to.join()}`));
    expect(keys.size).toBe(12);
    for (const link of links) {
      expect(linkPoint(link, 0)).toEqual(link.from);
      expect(linkPoint(link, 1).map((v) => +v.toFixed(6))).toEqual(link.to.map((v) => +v.toFixed(6)));
      const mid = linkPoint(link, 0.5);
      expect(mid[1]).toBeGreaterThan(Math.max(link.from[1], link.to[1]));
    }
  });

  it('flashes briefly once per period and stays dark otherwise', () => {
    const samples = Array.from({ length: 240 }, (_, i) => beaconFlash(i * 0.01, 0));
    const lit = samples.filter((v) => v > 0).length;
    expect(lit).toBeGreaterThan(5);
    expect(lit).toBeLessThan(30);
    expect(Math.max(...samples)).toBeLessThanOrEqual(1);
  });
});

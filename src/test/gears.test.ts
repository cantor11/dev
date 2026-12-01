import { describe, expect, it } from 'vitest';
import { TOOTH_CENTER, centerDistance, drivenAngle } from '@/utils/gears';

/** Signed distance (in steps) from `angle` to the nearest multiple of `step`, in [-0.5, 0.5). */
function offsetInSteps(angle: number, step: number): number {
  const turns = angle / step;
  return turns - Math.round(turns);
}

describe('Gear train meshing', () => {
  it('spaces each pair by the sum of their pitch radii', () => {
    expect(centerDistance(20, 10)).toBeCloseTo(4.5, 6);
    expect(centerDistance(10, 14)).toBeCloseTo(3.6, 6);
  });

  it('puts a driven gap in front of a driver tooth at the contact point', () => {
    for (const [driver, driven, theta] of [
      [20, 10, 0.35],
      [20, 10, Math.PI + 0.5],
      [10, 14, -1.2],
    ]) {
      const driverStep = (Math.PI * 2) / driver;
      const drivenStep = (Math.PI * 2) / driven;
      // Driver turned so one of its teeth is centred on the line of centres
      const driverAngle = theta - TOOTH_CENTER * driverStep;
      const driven0 = drivenAngle(driverAngle, driver, driven, theta);
      // The driven gap (tooth centre + half a step) faces back along the line
      const gapCentre = driven0 + (TOOTH_CENTER + 0.5) * drivenStep;
      expect(Math.abs(offsetInSteps(gapCentre - (theta + Math.PI), drivenStep))).toBeLessThan(1e-9);
    }
  });

  it('turns the driven gear the other way at the tooth ratio', () => {
    const a = drivenAngle(0, 20, 10, 0.35);
    const b = drivenAngle(0.1, 20, 10, 0.35);
    expect(b - a).toBeCloseTo(-0.2, 9);
  });
});

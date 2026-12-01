import { describe, expect, it } from 'vitest';
import {
  MAX_PARCELS,
  PARCEL_SIZE,
  TRAY,
  dropPosition,
  restingPosition,
  slotForOrder,
} from '@/pages/portfolio/world/gss/orderDropPlan';

describe('GSS order drop plan', () => {
  it('adds a body for the first twelve orders and then recycles the oldest', () => {
    expect(slotForOrder(1)).toBe(0);
    expect(slotForOrder(MAX_PARCELS)).toBe(MAX_PARCELS - 1);
    expect(slotForOrder(MAX_PARCELS + 1)).toBe(0);
    expect(slotForOrder(MAX_PARCELS * 2 + 3)).toBe(2);
  });

  it('drops every parcel above the tray, inside its walls', () => {
    const [cx, , cz] = TRAY.center;
    for (let order = 1; order <= 40; order++) {
      const [x, y, z] = dropPosition(order);
      expect(Math.abs(x - cx)).toBeLessThan(TRAY.width / 2 - PARCEL_SIZE[0] / 2);
      expect(Math.abs(z - cz)).toBeLessThan(TRAY.depth / 2 - PARCEL_SIZE[2] / 2);
      expect(y).toBeGreaterThan(1);
    }
  });

  it('gives reduced motion resting slots that never overlap', () => {
    const slots = Array.from({ length: MAX_PARCELS }, (_, i) => restingPosition(i));
    for (let a = 0; a < slots.length; a++) {
      for (let b = a + 1; b < slots.length; b++) {
        const [ax, ay, az] = slots[a];
        const [bx, by, bz] = slots[b];
        const apart =
          Math.abs(ax - bx) >= PARCEL_SIZE[0] ||
          Math.abs(ay - by) >= PARCEL_SIZE[1] ||
          Math.abs(az - bz) >= PARCEL_SIZE[2];
        expect(apart).toBe(true);
      }
    }
    // Lowest layer rests on the tray floor
    expect(slots[0][1]).toBeCloseTo(TRAY.floor + PARCEL_SIZE[1] / 2, 5);
  });
});

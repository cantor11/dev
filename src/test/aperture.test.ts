import { describe, expect, it } from 'vitest';
import { insetFrom } from '@/utils/aperture';

const box = { top: 100, left: 300, right: 1140, bottom: 800 };

describe('Dialog aperture', () => {
  it('crops the card down to the trigger rectangle', () => {
    const trigger = { top: 830, left: 1080, right: 1200, bottom: 860 };
    // Trigger below and to the right of the card: clamped to its bottom-right corner
    expect(insetFrom(box, trigger)).toBe('inset(698px 0px 0px 780px round 6px)');
  });

  it('grows from a point inside the card', () => {
    const point = { top: 436, left: 706, right: 734, bottom: 464 };
    expect(insetFrom(box, point)).toBe('inset(336px 406px 336px 406px round 6px)');
  });

  it('never produces negative or inverted insets', () => {
    const far = { top: -500, left: -500, right: -400, bottom: -400 };
    const inset = insetFrom(box, far);
    const values = inset.match(/-?\d+(?=px)/g)!.map(Number);
    expect(values.every((v) => v >= 0)).toBe(true);
    expect(values[0] + values[2]).toBeLessThan(700);
    expect(values[1] + values[3]).toBeLessThan(840);
  });
});

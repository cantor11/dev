import { afterEach, describe, expect, it } from 'vitest';
import {
  ASCII_COLS,
  ASCII_FINALE_MS,
  ASCII_ROWS,
  BOOT_LOAD_MS,
  CLI_BOOT_STEPS,
  PURE_ASCII_PATTERN,
  bootPercentAt,
  clampPercent,
  formatAsciiBar,
  renderAsciiFinale,
  renderStandbyFrame,
  renderStaticLockup,
  spinnerAt,
} from '@/pages/classic/asciiBootEngine';
import { saveMotionChoice } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('asciiBootEngine (pure 7-bit ASCII)', () => {
  it('keeps all boot steps, bars, spinners, standby, and finale frames strictly within 7-bit ASCII', () => {
    for (const step of CLI_BOOT_STEPS) {
      expect(step.label).toMatch(PURE_ASCII_PATTERN);
      expect(step.metric).toMatch(PURE_ASCII_PATTERN);
    }

    for (const pct of [0, 17, 50, 96, 100]) {
      expect(formatAsciiBar(pct).text).toMatch(PURE_ASCII_PATTERN);
    }

    for (const ms of [0, 90, 180, 270, 360]) {
      expect(spinnerAt(ms)).toMatch(PURE_ASCII_PATTERN);
    }

    const standby = renderStandbyFrame();
    expect(standby).toMatch(PURE_ASCII_PATTERN);
    expect(standby.split('\n')).toHaveLength(ASCII_ROWS);
    for (const line of standby.split('\n')) {
      expect(line).toHaveLength(ASCII_COLS);
    }

    for (const ms of [0, 240, 520, 760, 920, 1100, ASCII_FINALE_MS]) {
      const frame = renderAsciiFinale(ms);
      expect(frame).toMatch(PURE_ASCII_PATTERN);
      const lines = frame.split('\n');
      expect(lines).toHaveLength(ASCII_ROWS);
      for (const line of lines) {
        expect(line).toHaveLength(ASCII_COLS);
      }
    }

    const staticFrame = renderStaticLockup(true);
    expect(staticFrame).toMatch(PURE_ASCII_PATTERN);
    expect(staticFrame).toContain('JUNIOR CANTOR');
    expect(staticFrame).toContain('2D WORKSPACE ONLINE');
  });

  it('produces deterministic output for identical timestamps and evolves across phases', () => {
    const a = renderAsciiFinale(320);
    const b = renderAsciiFinale(320);
    const later = renderAsciiFinale(580);
    const morph = renderAsciiFinale(880);
    const settled = renderAsciiFinale(ASCII_FINALE_MS);

    expect(a).toBe(b);
    expect(a).not.toBe(later);
    expect(later).not.toBe(morph);
    expect(morph).not.toBe(settled);
    expect(a).toContain('3D->2D PROJECTION');
    expect(settled).toContain('[ READY ]');
  });

  it('clamps percentages cleanly and holds at 96% until the lazy chunk is ready', () => {
    expect(clampPercent(-20)).toBe(0);
    expect(clampPercent(150)).toBe(100);
    expect(clampPercent(Number.NaN)).toBe(0);

    expect(bootPercentAt(0, false)).toBe(0);
    expect(bootPercentAt(BOOT_LOAD_MS, false)).toBe(96);
    expect(bootPercentAt(BOOT_LOAD_MS, true)).toBe(100);
    expect(formatAsciiBar(100, 20).text).toBe('[####################] 100%');
    expect(formatAsciiBar(0, 20).text).toBe('[....................]   0%');
  });
});

describe('usePortfolioStore classicBootActive', () => {
  afterEach(() => {
    usePortfolioStore.getState().returnToLanding();
    window.localStorage.removeItem('jc-portfolio-motion');
  });

  it('enables boot only for intentional animated entry with full motion', () => {
    saveMotionChoice(true);

    usePortfolioStore.getState().openClassic('none', { animate: true });
    expect(usePortfolioStore.getState().appPhase).toBe('classic');
    expect(usePortfolioStore.getState().classicBootActive).toBe(true);

    usePortfolioStore.getState().finishClassicBoot();
    expect(usePortfolioStore.getState().classicBootActive).toBe(false);
  });

  it('bypasses boot on fallback notices and when reduced motion is active', () => {
    saveMotionChoice(true);
    usePortfolioStore.getState().openClassic('no-webgl', { animate: true });
    expect(usePortfolioStore.getState().classicBootActive).toBe(false);

    saveMotionChoice(false);
    usePortfolioStore.getState().openClassic('none', { animate: true });
    expect(usePortfolioStore.getState().classicBootActive).toBe(false);
  });
});

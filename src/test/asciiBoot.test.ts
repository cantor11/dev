import { afterEach, describe, expect, it } from 'vitest';
import {
  ASCII_FINALE_MS,
  BOOT_LOAD_MS,
  CLI_BOOT_STEPS,
  GRID_SPECS,
  PURE_ASCII_PATTERN,
  bootPercentAt,
  clampPercent,
  formatAsciiBar,
  mergeDualLayers,
  renderAsciiBootLive,
  renderAsciiFinale,
  renderStaticLockup,
  spinnerAt,
} from '@/pages/classic/asciiBootEngine';
import { saveMotionChoice } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('asciiBootEngine (dual-layer pure 7-bit ASCII)', () => {
  it('keeps all boot steps, live gyro frames, shockwave morph, and lockups strictly within 7-bit ASCII', () => {
    for (const step of CLI_BOOT_STEPS) {
      expect(step.label).toMatch(PURE_ASCII_PATTERN);
      expect(step.metric).toMatch(PURE_ASCII_PATTERN);
    }

    for (const pct of [0, 17, 50, 96, 100]) {
      expect(formatAsciiBar(pct).text).toMatch(PURE_ASCII_PATTERN);
    }

    for (const ms of [0, 80, 160, 240, 320]) {
      expect(spinnerAt(ms)).toMatch(PURE_ASCII_PATTERN);
    }

    for (const profile of ['desktop', 'mobile'] as const) {
      const spec = GRID_SPECS[profile];

      for (const [ms, pct] of [
        [0, 0],
        [450, 52],
        [1100, 96],
      ] as const) {
        const live = renderAsciiBootLive(ms, pct, profile);
        expect(live.base).toMatch(PURE_ASCII_PATTERN);
        expect(live.accent).toMatch(PURE_ASCII_PATTERN);
        expect(live.base.split('\n')).toHaveLength(spec.rows);
        expect(live.accent.split('\n')).toHaveLength(spec.rows);
      }

      for (const ms of [0, 280, 560, 820, 1080, 1320, ASCII_FINALE_MS]) {
        const frame = renderAsciiFinale(ms, profile);
        expect(frame.base).toMatch(PURE_ASCII_PATTERN);
        expect(frame.accent).toMatch(PURE_ASCII_PATTERN);

        const bLines = frame.base.split('\n');
        const aLines = frame.accent.split('\n');
        expect(bLines).toHaveLength(spec.rows);
        expect(aLines).toHaveLength(spec.rows);

        for (let y = 0; y < spec.rows; y += 1) {
          expect(bLines[y]).toHaveLength(spec.cols);
          expect(aLines[y]).toHaveLength(spec.cols);
          // Mutually exclusive cells: never overprint base and accent on the same cell
          for (let x = 0; x < spec.cols; x += 1) {
            expect(bLines[y][x] !== ' ' && aLines[y][x] !== ' ').toBe(false);
          }
        }
      }

      const settled = mergeDualLayers(renderStaticLockup(profile, true));
      expect(settled).toMatch(PURE_ASCII_PATTERN);
      expect(settled).toContain('J U N I O R');
    }
  });

  it('produces deterministic output for identical timestamps and evolves across all 3 acts', () => {
    const a = renderAsciiFinale(260, 'desktop');
    const b = renderAsciiFinale(260, 'desktop');
    const wave = renderAsciiFinale(780, 'desktop');
    const settled = renderAsciiFinale(ASCII_FINALE_MS, 'desktop');

    expect(a).toEqual(b);
    expect(mergeDualLayers(a)).not.toBe(mergeDualLayers(wave));
    expect(mergeDualLayers(wave)).not.toBe(mergeDualLayers(settled));
    expect(mergeDualLayers(a)).toContain('3D GYRO -> 2D ASCII PROJECTION');
    expect(mergeDualLayers(settled)).toContain('[ 2D WORKSPACE READY ]');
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

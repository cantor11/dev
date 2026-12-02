import type { QualityPreset } from '@/stores/usePortfolioStore';

export function maxDprForPreset(preset: QualityPreset): number {
  if (preset === 'performance') return 1;
  if (preset === 'balanced') return 1.5;
  return 2;
}

export function computeTargetDpr(preset: QualityPreset, dprFactor = 1): number {
  const maxCap = maxDprForPreset(preset);
  const deviceDpr = typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 1) : 1;
  return Math.max(1, Math.min(deviceDpr, maxCap) * dprFactor);
}

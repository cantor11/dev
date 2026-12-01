import { peekAudioBus, setAudioKeepAlive } from '@/audio/audioBus';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/**
 * Interface sound effects synthesized on the shared audio bus: no files, short
 * and quiet so they confirm actions without competing with the lofi loop.
 * Sound is always optional: every action also has a visual response.
 */

export type SfxName =
  | 'tick'
  | 'select'
  | 'open'
  | 'close'
  | 'whoosh'
  | 'flap'
  | 'score'
  | 'crash'
  | 'type'
  | 'thud';

interface SfxOptions {
  /** Length of the camera flight for `whoosh` (ms). */
  durationMs?: number;
  /** 0..1 strength for `thud` (physics impacts). */
  intensity?: number;
}

/** Minimum gap between two plays of the same sound (ms). */
export const SFX_MIN_INTERVAL_MS: Partial<Record<SfxName, number>> = {
  tick: 120,
  type: 45,
  thud: 60,
  flap: 40,
};

export function createSfxThrottle(intervals: Partial<Record<SfxName, number>>) {
  const last = new Map<SfxName, number>();
  return (name: SfxName, now: number): boolean => {
    const min = intervals[name] ?? 0;
    const previous = last.get(name);
    if (previous !== undefined && now - previous < min) return false;
    last.set(name, now);
    return true;
  };
}

const allow = createSfxThrottle(SFX_MIN_INTERVAL_MS);

setAudioKeepAlive(() => usePortfolioStore.getState().sfxEnabled);

function tone(
  ctx: AudioContext,
  out: AudioNode,
  { type, from, to, start, length, peak }: {
    type: OscillatorType;
    from: number;
    to: number;
    start: number;
    length: number;
    peak: number;
  },
) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.012, length / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(out);
  osc.start(start);
  osc.stop(start + length + 0.02);
  osc.onended = () => gain.disconnect();
}

function noise(
  ctx: AudioContext,
  out: AudioNode,
  buffer: AudioBuffer,
  { filter, from, to, q = 0.8, start, length, peak }: {
    filter: BiquadFilterType;
    from: number;
    to: number;
    q?: number;
    start: number;
    length: number;
    peak: number;
  },
) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.Q.value = q;
  biquad.frequency.setValueAtTime(from, start);
  biquad.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(biquad).connect(gain).connect(out);
  source.start(start, Math.random() * 1.2);
  source.stop(start + length + 0.02);
  source.onended = () => gain.disconnect();
}

/** Plays a sound if effects are on and the audio context is already unlocked. */
export function playSfx(name: SfxName, options: SfxOptions = {}): void {
  if (!usePortfolioStore.getState().sfxEnabled) return;
  const bus = peekAudioBus();
  if (!bus || bus.ctx.state !== 'running') return;
  if (!allow(name, performance.now())) return;

  const { ctx, sfx: out, noise: buffer } = bus;
  const t = ctx.currentTime + 0.005;

  switch (name) {
    case 'tick':
      tone(ctx, out, { type: 'sine', from: 1850, to: 1400, start: t, length: 0.03, peak: 0.022 });
      break;
    case 'select':
      tone(ctx, out, { type: 'triangle', from: 660, to: 660, start: t, length: 0.06, peak: 0.045 });
      tone(ctx, out, { type: 'triangle', from: 990, to: 990, start: t + 0.05, length: 0.08, peak: 0.04 });
      break;
    case 'open':
      tone(ctx, out, { type: 'sine', from: 440, to: 660, start: t, length: 0.16, peak: 0.035 });
      noise(ctx, out, buffer, { filter: 'bandpass', from: 900, to: 2600, start: t, length: 0.18, peak: 0.012 });
      break;
    case 'close':
      tone(ctx, out, { type: 'sine', from: 620, to: 410, start: t, length: 0.14, peak: 0.03 });
      break;
    case 'whoosh': {
      const length = Math.min(2.2, Math.max(0.5, (options.durationMs ?? 1400) / 1000));
      noise(ctx, out, buffer, { filter: 'bandpass', from: 380, to: 2200, q: 1.4, start: t, length: length * 0.55, peak: 0.03 });
      noise(ctx, out, buffer, { filter: 'bandpass', from: 2200, to: 520, q: 1.4, start: t + length * 0.45, length: length * 0.55, peak: 0.022 });
      break;
    }
    case 'flap':
      tone(ctx, out, { type: 'sine', from: 520, to: 820, start: t, length: 0.07, peak: 0.045 });
      break;
    case 'score':
      tone(ctx, out, { type: 'triangle', from: 880, to: 880, start: t, length: 0.07, peak: 0.04 });
      tone(ctx, out, { type: 'triangle', from: 1320, to: 1320, start: t + 0.06, length: 0.1, peak: 0.035 });
      break;
    case 'crash':
      noise(ctx, out, buffer, { filter: 'lowpass', from: 1200, to: 180, start: t, length: 0.32, peak: 0.07 });
      tone(ctx, out, { type: 'sine', from: 170, to: 60, start: t, length: 0.3, peak: 0.07 });
      break;
    case 'type':
      noise(ctx, out, buffer, { filter: 'highpass', from: 3200, to: 3200, start: t, length: 0.012, peak: 0.012 });
      break;
    case 'thud': {
      const intensity = Math.min(1, Math.max(0.1, options.intensity ?? 0.5));
      tone(ctx, out, { type: 'sine', from: 130, to: 55, start: t, length: 0.14, peak: 0.09 * intensity });
      noise(ctx, out, buffer, { filter: 'lowpass', from: 500, to: 160, start: t, length: 0.1, peak: 0.04 * intensity });
      break;
    }
  }
}

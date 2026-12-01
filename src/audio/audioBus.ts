/**
 * Single Web Audio graph for the whole app: one AudioContext with a master
 * gain and two sub-buses (music for the lofi loop, sfx for interface sounds).
 * The context is only created inside a user gesture (autoplay policy) and is
 * suspended when nothing needs it, so muted audio costs no CPU.
 */

export interface AudioBus {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
  /** Two seconds of white noise shared by percussive sounds. */
  noise: AudioBuffer;
}

type AudioContextCtor = typeof AudioContext;

let bus: AudioBus | null = null;
let keepAlive: () => boolean = () => false;

export function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as typeof window & { webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function createNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0xbeef;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 4294967296) * 2 - 1;
  }
  return buffer;
}

/** Returns the bus, creating it on first call. Call it from a user gesture. */
export function ensureAudioBus(): AudioBus | null {
  if (bus) return bus;
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);
  const music = ctx.createGain();
  music.connect(master);
  const sfx = ctx.createGain();
  sfx.gain.value = 0.9;
  sfx.connect(master);
  bus = { ctx, master, music, sfx, noise: createNoise(ctx) };
  return bus;
}

/** The bus if it already exists (never creates one outside a gesture). */
export function peekAudioBus(): AudioBus | null {
  return bus;
}

export function resumeAudioBus(): void {
  if (bus && bus.ctx.state !== 'running') void bus.ctx.resume();
}

/** Registers who still needs sound when the music pauses (the SFX layer). */
export function setAudioKeepAlive(check: () => boolean): void {
  keepAlive = check;
}

/** Suspends the context only if no layer still needs it. */
export function suspendAudioBusIfIdle(): void {
  if (bus && !keepAlive() && bus.ctx.state === 'running') void bus.ctx.suspend();
}

if (import.meta.hot) {
  // Dev only: a hot-replaced module would otherwise leave an orphan context
  // playing that no control can reach (only closing the tab stopped it)
  import.meta.hot.dispose(() => {
    void bus?.ctx.close();
    bus = null;
  });
}

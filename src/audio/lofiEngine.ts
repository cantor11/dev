/**
 * Procedural lofi loop built only with the Web Audio API: no audio files, no
 * licensing, roughly zero bytes. Electric-piano chords on a ii-V-I-vi
 * progression, a sine bass, swung drums from filtered noise, constant vinyl
 * crackle and a sparse pentatonic melody, mixed through a tape-like lowpass
 * and a gentle compressor. A lookahead scheduler queues notes on the audio
 * clock, so timing stays stable even if the main thread stalls.
 */

export type LofiStatus = 'idle' | 'playing' | 'paused';

const BPM = 72;
const SECONDS_PER_BEAT = 60 / BPM;
const SIXTEENTH = SECONDS_PER_BEAT / 4;
const STEPS_PER_BAR = 16;
const LOOKAHEAD_S = 0.15;
const TICK_MS = 25;
const SWING = 0.18;
const MASTER_LEVEL = 0.3;
const FADE_IN_S = 2.4;
const FADE_OUT_S = 0.35;

interface Chord {
  bass: number;
  notes: number[];
}

// MIDI note numbers: Dm9 / G13 / Cmaj9 / Am9 voiced without the root in the keys
const PROGRESSION: Chord[] = [
  { bass: 38, notes: [53, 57, 60, 64] },
  { bass: 43, notes: [53, 59, 64, 69] },
  { bass: 36, notes: [52, 55, 59, 62] },
  { bass: 45, notes: [55, 60, 64, 71] },
];

const PENTATONIC = [72, 74, 76, 79, 81];

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as typeof window & { webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export class LofiEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private keysBus: GainNode | null = null;
  private drumsBus: GainNode | null = null;
  private wowDepth: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private suspendTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private bar = 0;
  private random = mulberry32(0x1f2e3d);
  private levelBuffer: Float32Array<ArrayBuffer> | null = null;
  private smoothedLevel = 0;
  private status: LofiStatus = 'idle';
  private listeners = new Set<(status: LofiStatus) => void>();

  get isSupported(): boolean {
    return getAudioContextCtor() !== null;
  }

  getStatus(): LofiStatus {
    return this.status;
  }

  subscribe(listener: (status: LofiStatus) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Must run inside a user gesture the first time (browser autoplay policy). */
  start(): void {
    const Ctor = getAudioContextCtor();
    if (!Ctor) return;
    if (!this.ctx) this.build(Ctor);
    const ctx = this.ctx!;

    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    void ctx.resume();

    const now = ctx.currentTime;
    const gain = this.master!.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(MASTER_LEVEL, now + FADE_IN_S);

    if (this.timer === null) {
      this.nextStepTime = Math.max(this.nextStepTime, now + 0.08);
      this.timer = window.setInterval(() => this.schedule(), TICK_MS);
    }
    this.setStatus('playing');
  }

  /** Fades out, then suspends the context so muted audio costs no CPU. */
  pause(): void {
    if (!this.ctx || this.status !== 'playing') {
      if (this.status === 'idle') return;
      this.setStatus('paused');
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gain = this.master!.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + FADE_OUT_S);

    this.stopScheduler();
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      if (this.status !== 'playing') void ctx.suspend();
    }, FADE_OUT_S * 1000 + 60);
    this.setStatus('paused');
  }

  /** Smoothed loudness in [0, 1] for audio-reactive visuals (0 when silent). */
  getLevel(): number {
    if (!this.analyser || !this.levelBuffer || this.status !== 'playing') {
      this.smoothedLevel *= 0.9;
      return this.smoothedLevel;
    }
    this.analyser.getFloatTimeDomainData(this.levelBuffer);
    let sum = 0;
    for (let i = 0; i < this.levelBuffer.length; i++) sum += this.levelBuffer[i] ** 2;
    const rms = Math.sqrt(sum / this.levelBuffer.length);
    const target = Math.min(1, rms * 6);
    this.smoothedLevel += (target - this.smoothedLevel) * (target > this.smoothedLevel ? 0.5 : 0.12);
    return this.smoothedLevel;
  }

  private setStatus(status: LofiStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.listeners) listener(status);
  }

  private stopScheduler(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private build(Ctor: AudioContextCtor): void {
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    const tape = ctx.createBiquadFilter();
    tape.type = 'lowpass';
    tape.frequency.value = 4200;
    tape.Q.value = 0.4;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;

    master.connect(tape).connect(compressor).connect(analyser).connect(ctx.destination);
    this.master = master;
    this.analyser = analyser;
    this.levelBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));

    // Keys bus with a slow tremolo
    const keysBus = ctx.createGain();
    keysBus.gain.value = 0.92;
    const tremolo = ctx.createOscillator();
    tremolo.frequency.value = 4.2;
    const tremoloDepth = ctx.createGain();
    tremoloDepth.gain.value = 0.08;
    tremolo.connect(tremoloDepth).connect(keysBus.gain);
    tremolo.start();
    keysBus.connect(master);
    this.keysBus = keysBus;

    const drumsBus = ctx.createGain();
    drumsBus.gain.value = 0.8;
    drumsBus.connect(master);
    this.drumsBus = drumsBus;

    // Tape wow and flutter: a slow LFO in cents, connected to every key oscillator
    const wow = ctx.createOscillator();
    wow.frequency.value = 0.32;
    const wowDepth = ctx.createGain();
    wowDepth.gain.value = 6;
    wow.connect(wowDepth);
    wow.start();
    this.wowDepth = wowDepth;

    this.noise = this.createNoiseBuffer(ctx, 2);
    this.startVinyl(ctx);
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const rand = mulberry32(0xbeef);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    return buffer;
  }

  private startVinyl(ctx: AudioContext): void {
    const seconds = 6;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const rand = mulberry32(0xc0ffee);
    let crackle = 0;
    for (let i = 0; i < data.length; i++) {
      if (rand() < 0.00055) crackle = (0.25 + rand() * 0.45) * (rand() < 0.5 ? -1 : 1);
      crackle *= 0.86;
      data[i] = (rand() * 2 - 1) * 0.012 + crackle;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 5200;
    const level = ctx.createGain();
    level.gain.value = 0.35;
    source.connect(tone).connect(level).connect(this.master!);
    source.start();
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextStepTime < ctx.currentTime + LOOKAHEAD_S) {
      this.playStep(this.step, this.bar, this.nextStepTime);
      this.nextStepTime += SIXTEENTH;
      this.step += 1;
      if (this.step === STEPS_PER_BAR) {
        this.step = 0;
        this.bar = (this.bar + 1) % 16;
      }
    }
  }

  private playStep(step: number, bar: number, stepTime: number): void {
    const swung = step % 4 === 2 ? stepTime + SWING * SIXTEENTH * 2 : stepTime;
    const chord = PROGRESSION[bar % PROGRESSION.length];
    const humanize = () => (this.random() - 0.5) * 0.012;

    if (step === 0) {
      chord.notes.forEach((note, i) => {
        this.playKey(swung + i * 0.018 + humanize(), note, 0.7 + this.random() * 0.25, SECONDS_PER_BEAT * 3.2);
      });
      this.playBass(stepTime, chord.bass, SECONDS_PER_BEAT * 1.6);
    }
    if (step === 10) {
      this.playBass(swung, chord.bass + (bar % 2 === 0 ? 0 : 7), SECONDS_PER_BEAT * 0.9);
      if (bar % 2 === 1) {
        chord.notes.slice(1).forEach((note, i) => {
          this.playKey(swung + i * 0.014 + humanize(), note, 0.42, SECONDS_PER_BEAT * 1.4);
        });
      }
    }

    // Drums: kick on 1 and the "and" of 3, soft snare on 2 and 4, swung hats
    if (step === 0 || step === 10) this.playKick(step === 0 ? stepTime : swung);
    if (step === 4 || step === 12) this.playSnare(stepTime + humanize());
    if (step % 2 === 0) this.playHat(swung + humanize(), step % 4 === 0 ? 1 : 0.6);

    // Sparse melody on the second half of every 8-bar phrase
    if (bar % 8 >= 4 && (step === 2 || step === 6 || step === 11) && this.random() < 0.42) {
      const note = PENTATONIC[Math.floor(this.random() * PENTATONIC.length)];
      this.playKey(swung + humanize(), note, 0.38, SECONDS_PER_BEAT * 0.8);
    }
  }

  private playKey(time: number, midi: number, velocity: number, duration: number): void {
    const ctx = this.ctx!;
    const frequency = midiToFrequency(midi);
    const voice = ctx.createGain();
    voice.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1500 + velocity * 900;
    tone.Q.value = 0.3;

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = frequency;
    const bell = ctx.createOscillator();
    bell.type = 'triangle';
    bell.frequency.value = frequency;
    bell.detune.value = 5;
    const bellLevel = ctx.createGain();
    bellLevel.gain.value = 0.32;

    this.wowDepth!.connect(body.detune);
    this.wowDepth!.connect(bell.detune);
    body.connect(tone);
    bell.connect(bellLevel).connect(tone);
    tone.connect(voice).connect(this.keysBus!);

    const peak = 0.12 * velocity;
    const end = time + duration + 0.9;
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(peak, time + 0.012);
    voice.gain.exponentialRampToValueAtTime(peak * 0.35, time + 0.9);
    voice.gain.exponentialRampToValueAtTime(0.0001, end);

    body.start(time);
    bell.start(time);
    body.stop(end + 0.05);
    bell.stop(end + 0.05);
    body.onended = () => {
      this.wowDepth?.disconnect(body.detune);
      this.wowDepth?.disconnect(bell.detune);
      voice.disconnect();
    };
  }

  private playBass(time: number, midi: number, duration: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = midiToFrequency(midi);
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 240;
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(0.34, time + 0.015);
    voice.gain.exponentialRampToValueAtTime(0.12, time + duration * 0.6);
    voice.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(tone).connect(voice).connect(this.master!);
    osc.start(time);
    osc.stop(time + duration + 0.05);
    osc.onended = () => voice.disconnect();
  }

  private playKick(time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.exponentialRampToValueAtTime(0.55, time + 0.006);
    voice.gain.exponentialRampToValueAtTime(0.0001, time + 0.38);
    osc.connect(voice).connect(this.drumsBus!);
    osc.start(time);
    osc.stop(time + 0.42);
    osc.onended = () => voice.disconnect();
  }

  private playNoise(time: number, filter: BiquadFilterNode, peak: number, decay: number): void {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0.0001, time);
    voice.gain.exponentialRampToValueAtTime(peak, time + 0.004);
    voice.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    source.connect(filter).connect(voice).connect(this.drumsBus!);
    source.start(time, this.random() * 1.5);
    source.stop(time + decay + 0.02);
    source.onended = () => voice.disconnect();
  }

  private playSnare(time: number): void {
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    filter.Q.value = 0.8;
    this.playNoise(time, filter, 0.11, 0.16);
  }

  private playHat(time: number, velocity: number): void {
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7600;
    this.playNoise(time, filter, 0.035 * velocity, 0.04);
  }
}

/** Single engine for the whole app: it survives the landing to 3D handoff. */
export const lofi = new LofiEngine();

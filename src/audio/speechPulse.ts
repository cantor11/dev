/**
 * Level (0..1) that makes the contact beacon breathe while the assistant
 * "speaks". The panel bumps it once per revealed word and StudioTimeline
 * decays it every frame, mixing it with the lofi loudness into uStudioAudio.
 */
export const speechPulse = { level: 0 };

export function bumpSpeechPulse(amount = 0.85): void {
  speechPulse.level = Math.min(1, Math.max(speechPulse.level, amount));
}

export function decaySpeechPulse(dt: number): number {
  speechPulse.level = Math.max(0, speechPulse.level - dt * 3.2);
  return speechPulse.level;
}

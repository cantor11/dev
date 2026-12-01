const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#';

/** Text shown at a given progress: resolved letters, then random glyphs. */
export function scrambleFrame(text: string, progress: number, random: () => number = Math.random): string {
  const chars = Array.from(text);
  const resolved = Math.floor(progress * chars.length);
  return chars
    .map((char, i) => {
      if (i < resolved || char === ' ') return char;
      return GLYPHS[Math.floor(random() * GLYPHS.length)];
    })
    .join('');
}

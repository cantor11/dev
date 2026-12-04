export const SCREEN_WIDTH = 384;
export const SCREEN_HEIGHT = 192;

export const PIXEL = {
  ink: '#101215',
  panel: '#27272d',
  edge: '#635047',
  shade: '#221b22',
  cream: '#f5e2c5',
  muted: '#b8a99e',
  copper: '#ea995e',
  rust: '#a95343',
  green: '#79c7a7',
  pine: '#356956',
  violet: '#b9b5e5',
  red: '#f47e71',
} as const;

// Five pixels per row, high bit on the left. Drawn on the same grid as the sprites.
const GLYPHS: Record<string, number[]> = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14],
  D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
  G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17], I: [14,4,4,4,4,4,14],
  J: [7,2,2,2,18,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14],
  P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
  V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14],
  '2': [14,17,1,2,4,8,31], '3': [30,1,1,14,1,1,30],
  '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
  '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8],
  '8': [14,17,17,14,17,17,14], '9': [14,17,17,15,1,1,14],
  '-': [0,0,0,31,0,0,0], '/': [1,1,2,4,8,16,16], ':': [0,4,4,0,4,4,0],
  '.': [0,0,0,0,0,4,4], '!': [4,4,4,4,4,0,4],
};

export function pixelText(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale: number, color: string,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  const letters = text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
  const width = (letters.length * 6 - 1) * scale;
  const start = Math.round(x - (align === 'center' ? width / 2 : align === 'right' ? width : 0));
  ctx.fillStyle = color;
  for (let i = 0; i < letters.length; i++) {
    const glyph = GLYPHS[letters[i]];
    if (!glyph) continue;
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row] & (16 >> col)) ctx.fillRect(start + (i * 6 + col) * scale, y + row * scale, scale, scale);
      }
    }
  }
}

export function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function frame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, edge: string, fill: string): void {
  rect(ctx, x, y, w, h, edge);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
}

const COURIER = [
  '..111111.....',
  '.122222111...',
  '122233222211.',
  '1222332422211',
  '1222222422221',
  '111112222221.',
  '.3331111111..',
  '..3331.......',
];
const RELAY = [
  '..222222..',
  '.21111112.',
  '2113333112',
  '2133333312',
  '2133333312',
  '2113333112',
  '.21111112.',
  '..222222..',
];
const CABLE = [
  '.....2222...',
  '.....2112...',
  '.2222211242.',
  '.2111111122.',
  '.212222222..',
  '.212........',
  '.2111222222.',
  '.2222222222.',
];

export function sprite(
  ctx: CanvasRenderingContext2D, kind: 'runner' | 'mines' | 'coil', x: number, y: number, size: number,
  flap = false,
): void {
  const rows = kind === 'runner' ? COURIER : kind === 'mines' ? RELAY : CABLE;
  const colors = kind === 'runner'
    ? ['', PIXEL.rust, PIXEL.copper, PIXEL.cream, PIXEL.ink]
    : kind === 'mines' ? ['', PIXEL.pine, PIXEL.green, PIXEL.cream] : ['', PIXEL.pine, PIXEL.green, PIXEL.cream, PIXEL.ink];
  const ox = Math.round(x - rows[0].length * size / 2);
  const oy = Math.round(y - rows.length * size / 2);
  rows.forEach((line, row) => {
    for (let col = 0; col < line.length; col++) {
      const color = colors[Number(line[col])];
      if (color) rect(ctx, ox + col * size, oy + (flap && row >= 6 ? row - 1 : row) * size, size, size, color);
    }
  });
}

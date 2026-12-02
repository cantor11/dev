/**
 * Pure 7-bit ASCII (0x20-0x7E) CLI boot timeline and 3D-to-monogram renderer.
 * Every public function takes explicit time/progress inputs (no wall-clock reads)
 * so frames are 100% deterministic for unit tests and Playwright captures.
 */

export const BOOT_LOAD_MS = 1350;
export const ASCII_FINALE_MS = 1280;
export const ASCII_EXIT_MS = 260;
export const ASCII_FPS = 24;

export const ASCII_COLS = 58;
export const ASCII_ROWS = 15;

/** Strictly printable 7-bit ASCII dark-to-light luminance ramp (10 levels). */
export const ASCII_RAMP = ' .:-=+*#%@';

/** Monospace character width-to-height ratio so 3D projections keep 1:1 proportions. */
const CELL_ASPECT = 0.5;

const SPINNER_FRAMES = ['|', '/', '-', '\\'] as const;

export interface BootStep {
  readonly id: string;
  readonly threshold: number;
  readonly label: string;
  readonly metric: string;
}

/** Static English CLI boot steps independent of active UI locale. */
export const CLI_BOOT_STEPS: readonly BootStep[] = [
  {
    id: 'schema',
    threshold: 0.14,
    label: 'Mounting portfolio-data::bilingual-schema (ES/EN)',
    metric: '12ms',
  },
  {
    id: 'cases',
    threshold: 0.34,
    label: 'Indexing 6 case-studies & github.com/cantor11 refs',
    metric: '18ms',
  },
  {
    id: 'shell',
    threshold: 0.56,
    label: 'Spawning classic-terminal (interactive shell)',
    metric: '14ms',
  },
  {
    id: 'a11y',
    threshold: 0.78,
    label: 'Verifying semantic layout & WCAG 2.2 AA tree',
    metric: '11ms',
  },
  {
    id: 'handoff',
    threshold: 0.96,
    label: 'Handing off framebuffer -> 2D workspace',
    metric: '09ms',
  },
];

export const PURE_ASCII_PATTERN = /^[\x20-\x7E\n]+$/;

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Eased boot progress curve (0..100). Holds at 96% until the lazy ClassicPage chunk resolves. */
export function bootPercentAt(elapsedMs: number, chunkReady: boolean): number {
  const t = Math.max(0, Math.min(1, elapsedMs / BOOT_LOAD_MS));
  // Smooth ease-out cubic so early steps stream briskly and settle cleanly near 100%
  const eased = 1 - Math.pow(1 - t, 2.2);
  const raw = Math.round(eased * 100);
  if (!chunkReady) return Math.min(96, raw);
  return clampPercent(raw);
}

export function spinnerAt(elapsedMs: number): string {
  const idx = Math.floor(Math.max(0, elapsedMs) / 90) % SPINNER_FRAMES.length;
  return SPINNER_FRAMES[idx];
}

/** Formats a pure 7-bit ASCII progress bar, e.g. `[##################------] 075%`. */
export function formatAsciiBar(percent: number, width = 28): { filled: string; empty: string; text: string } {
  const pct = clampPercent(percent);
  const safeWidth = Math.max(10, Math.round(width));
  const filledCount = Math.round((pct / 100) * safeWidth);
  const filled = '#'.repeat(filledCount);
  const empty = '.'.repeat(safeWidth - filledCount);
  const pctText = `${String(pct).padStart(3, ' ')}%`;
  return { filled, empty, text: `[${filled}${empty}] ${pctText}` };
}

function fitRow(text: string, cols: number): string {
  if (text.length === cols) return text;
  if (text.length > cols) return text.slice(0, cols);
  return text.padEnd(cols, ' ');
}

/** Inner 56x13 artwork for the settled JC monogram lockup (strict 7-bit ASCII). */
const LOCKUP_INNER: readonly string[] = [
  '  :: JC-STUDIO/OS ::                         [ READY ]  ',
  '                                                        ',
  '              #######        #########                  ',
  '                 ###       ###       ##                 ',
  '                 ###       ###                          ',
  '                 ###       ###                          ',
  '           ##    ###       ###                          ',
  '           ###   ###       ###       ##                 ',
  '            #######          #########                  ',
  '                                                        ',
  '         JUNIOR CANTOR  //  SYSTEMS, DATA & AI          ',
  '       ------------------------------------------       ',
  '       [  OK  ] 2D WORKSPACE ONLINE  >>  tty0 _         ',
];

function buildFrame(innerLines: readonly string[], blinkCursor: boolean): string {
  const innerCols = ASCII_COLS - 2;
  const border = `+${'-'.repeat(innerCols)}+`;
  const rows: string[] = [border];
  for (let i = 0; i < ASCII_ROWS - 2; i += 1) {
    let line = innerLines[i] ?? '';
    if (i === innerLines.length - 1 && !blinkCursor && line.includes('tty0 _')) {
      line = line.replace('tty0 _', 'tty0  ');
    }
    rows.push(`|${fitRow(line, innerCols)}|`);
  }
  rows.push(border);
  return rows.join('\n');
}

const STANDBY_INNER: readonly string[] = [
  '  :: JC-STUDIO/OS ::                       [ BOOTING ]  ',
  '                                                        ',
  '                                                        ',
  '                                                        ',
  '              [ initializing ascii viewport ]           ',
  '                                                        ',
  '                3D -> 2D projection standby             ',
  '                                                        ',
  '                                                        ',
  '                                                        ',
  '                                                        ',
  '                                                        ',
  '  ZBUF:56x13   ASPECT:0.50   ASCII-7BIT       STANDBY   ',
];

export function renderStandbyFrame(): string {
  return buildFrame(STANDBY_INNER, false);
}

export function renderStaticLockup(blinkCursor = true): string {
  return buildFrame(LOCKUP_INNER, blinkCursor);
}

/**
 * Projects a flat-shaded + wireframe 3D architectural cube onto an inner 56x13
 * ASCII grid using Z-buffering and monospace cell aspect correction (0.5).
 */
function renderCubeInner(tMs: number): string[] {
  const W = ASCII_COLS - 2;
  const H = ASCII_ROWS - 2;
  const chars = new Array<string>(W * H).fill(' ');
  const zbuf = new Float32Array(W * H).fill(-Infinity);

  // Subtle architectural drafting crosshairs in the background
  const cx = (W - 1) * 0.5;
  const cy = (H - 1) * 0.5;
  for (let x = 3; x < W - 3; x += 6) {
    chars[Math.round(cy) * W + x] = '.';
  }
  for (let y = 1; y < H - 1; y += 3) {
    chars[y * W + Math.round(cx)] = ':';
  }

  // Smooth rotation angles (radians) driven deterministically by elapsed time
  const sec = Math.max(0, tMs) * 0.001;
  const ax = 0.52 + sec * 1.45;
  const ay = 0.35 + sec * 2.25;
  const az = 0.18 + Math.sin(sec * 1.6) * 0.25;

  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);

  const rotate = (x: number, y: number, z: number): [number, number, number] => {
    // Rotate X
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;
    // Rotate Y
    const x2 = x * cosY + z1 * sinY;
    const z2 = -x * sinY + z1 * cosY;
    // Rotate Z
    const x3 = x2 * cosZ - y1 * sinZ;
    const y3 = x2 * sinZ + y1 * cosZ;
    return [x3, y3, z2];
  };

  // Directional key light (normalized)
  const lx = 0.44;
  const ly = -0.58;
  const lz = 0.68;

  const half = 1.05;
  const camZ = 4.4;
  const focalX = 24.5;
  const focalY = focalX * CELL_ASPECT;

  const plot = (x: number, y: number, z: number, ch: string) => {
    const invZ = 1 / (camZ - z);
    const sx = Math.round(cx + x * focalX * invZ);
    const sy = Math.round(cy + y * focalY * invZ);
    if (sx < 1 || sx >= W - 1 || sy < 1 || sy >= H - 1) return;
    const idx = sy * W + sx;
    if (z > zbuf[idx]) {
      zbuf[idx] = z;
      chars[idx] = ch;
    }
  };

  // 6 cube faces sampled densely so surfaces stay solid with crisp wireframe borders
  const faces: ReadonlyArray<{
    normal: [number, number, number];
    map: (u: number, v: number) => [number, number, number];
  }> = [
    { normal: [0, 0, 1], map: (u, v) => [u, v, half] },
    { normal: [0, 0, -1], map: (u, v) => [-u, v, -half] },
    { normal: [1, 0, 0], map: (u, v) => [half, v, -u] },
    { normal: [-1, 0, 0], map: (u, v) => [-half, v, u] },
    { normal: [0, 1, 0], map: (u, v) => [u, half, -v] },
    { normal: [0, -1, 0], map: (u, v) => [u, -half, v] },
  ];

  const step = 0.105;
  for (const face of faces) {
    const [nx, ny, nz] = rotate(face.normal[0], face.normal[1], face.normal[2]);
    // Backface cull for razor-sharp silhouette
    if (nz < -0.12) continue;

    const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
    const faceLum = 0.22 + ndotl * 0.68;
    const faceChar = ASCII_RAMP[Math.min(ASCII_RAMP.length - 1, Math.round(faceLum * (ASCII_RAMP.length - 1)))];

    for (let u = -half; u <= half + 1e-4; u += step) {
      for (let v = -half; v <= half + 1e-4; v += step) {
        const nearU = Math.abs(Math.abs(u) - half) < step * 0.85;
        const nearV = Math.abs(Math.abs(v) - half) < step * 0.85;
        const isCorner = nearU && nearV;
        const isEdge = nearU || nearV;
        const ch = isCorner ? '@' : isEdge ? (ndotl > 0.35 ? '#' : '+') : faceChar;
        const [px, py, pz] = face.map(u, v);
        const [rx, ry, rz] = rotate(px, py, pz);
        plot(rx, ry, rz, ch);
      }
    }
  }

  // Telemetry header/footer inside the pure-ASCII viewport (2-space left/right margins)
  const deg = String(Math.round((sec * 180) % 360)).padStart(3, '0');
  const topMeta = `  :: 3D->2D PROJECTION ::                   ROT ${deg}deg  `;
  const botMeta = '  ZBUF:56x13   ASPECT:0.50   ASCII-7BIT       FPS:24    ';
  const rows: string[] = [];
  for (let y = 0; y < H; y += 1) {
    if (y === 0) {
      rows.push(fitRow(topMeta, W));
    } else if (y === H - 1) {
      rows.push(fitRow(botMeta, W));
    } else {
      rows.push(chars.slice(y * W, (y + 1) * W).join(''));
    }
  }
  return rows;
}

/**
 * Deterministic pure-ASCII finale frame at `tMs` within `0..ASCII_FINALE_MS`:
 * - 0..56%: rotating 3D architectural cube in Z-buffered pure ASCII
 * - 56..80%: left-to-right copper scanline morph into the JC monogram lockup
 * - 80..100%: settled JC // 2D WORKSPACE ONLINE banner
 */
export function renderAsciiFinale(tMs: number): string {
  const clamped = Math.max(0, Math.min(ASCII_FINALE_MS, tMs));
  const progress = clamped / ASCII_FINALE_MS;

  if (progress < 0.56) {
    return buildFrame(renderCubeInner(clamped), true);
  }

  if (progress >= 0.82) {
    const blink = Math.floor(clamped / 240) % 2 === 0;
    return buildFrame(LOCKUP_INNER, blink);
  }

  const morphT = (progress - 0.56) / (0.82 - 0.56);
  const easedMorph = morphT * morphT * (3 - 2 * morphT);
  const W = ASCII_COLS - 2;
  const H = ASCII_ROWS - 2;
  const cubeRows = renderCubeInner(clamped);
  const sweepFront = easedMorph * (W + 8) - 4;

  const merged: string[] = [];
  for (let y = 0; y < H; y += 1) {
    const fromRow = cubeRows[y];
    const toRow = fitRow(LOCKUP_INNER[y] ?? '', W);
    let out = '';
    for (let x = 0; x < W; x += 1) {
      const dist = x - sweepFront + (y - H * 0.5) * 0.35;
      if (dist < -2.2) {
        out += toRow[x];
      } else if (dist > 2.2) {
        out += fromRow[x];
      } else {
        // Pure-ASCII scanline front transitioning between 3D cube and 2D monogram
        const band = (dist + 2.2) / 4.4;
        const glyphIdx = Math.min(ASCII_RAMP.length - 1, Math.max(1, Math.round((1 - Math.abs(band - 0.5) * 2) * 8)));
        out += dist < 0 && toRow[x] !== ' ' ? toRow[x] : ASCII_RAMP[glyphIdx];
      }
    }
    merged.push(out);
  }
  return buildFrame(merged, true);
}

/**
 * Pure 7-bit ASCII (0x20-0x7E) dual-layer 3-Act CLI boot & 3D-to-monogram engine.
 *
 * Renders two mutually exclusive character grids (`base` parchment + `accent` copper)
 * stacked via two `<pre>` elements so every glyph stays crisp 7-bit ASCII text with
 * zero per-cell DOM spans, zero canvas blur, and deterministic frame output.
 */

export const BOOT_LOAD_MS = 1200;
export const ASCII_FINALE_MS = 1550;
export const ASCII_EXIT_MS = 300;
export const ASCII_FPS = 30;

export type GridProfile = 'desktop' | 'mobile';

export interface GridSpec {
  readonly cols: number;
  readonly rows: number;
  readonly cubeHalf: number;
  readonly ringOuter: number;
  readonly ringInner: number;
  readonly focalX: number;
}

export const GRID_SPECS: Record<GridProfile, GridSpec> = {
  desktop: {
    cols: 86,
    rows: 21,
    cubeHalf: 1.06,
    ringOuter: 2.38,
    ringInner: 1.78,
    focalX: 34.0,
  },
  mobile: {
    cols: 52,
    rows: 17,
    cubeHalf: 0.94,
    ringOuter: 1.98,
    ringInner: 1.5,
    focalX: 22.5,
  },
};

export interface AsciiDualFrame {
  /** Parchment layer (`#f3efe6`). Holds spaces wherever `accent` draws a glyph. */
  readonly base: string;
  /** Copper highlight layer (`#eb8647`). Holds spaces wherever `base` draws a glyph. */
  readonly accent: string;
}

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
  { id: 'schema', threshold: 0.14, label: 'portfolio-data::bilingual-schema', metric: '12ms' },
  { id: 'cases', threshold: 0.32, label: 'case-studies & github/cantor11 [6]', metric: '18ms' },
  { id: 'shell', threshold: 0.52, label: 'classic-terminal::interactive-tty', metric: '14ms' },
  { id: 'a11y', threshold: 0.72, label: 'semantic-dom & wcag-2.2-aa tree', metric: '11ms' },
  { id: 'zbuf', threshold: 0.88, label: 'ascii-7bit::dual-layer-zbuffer', metric: '08ms' },
  { id: 'handoff', threshold: 0.96, label: 'framebuffer -> 2d-classic stage', metric: '06ms' },
];

export const PURE_ASCII_PATTERN = /^[\x20-\x7E\n]+$/;

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Eased boot progress curve (0..100). Holds at 96% until the lazy ClassicPage chunk resolves. */
export function bootPercentAt(elapsedMs: number, chunkReady: boolean): number {
  const t = Math.max(0, Math.min(1, elapsedMs / BOOT_LOAD_MS));
  const eased = 1 - Math.pow(1 - t, 2.15);
  const raw = Math.round(eased * 100);
  if (!chunkReady) return Math.min(96, raw);
  return clampPercent(raw);
}

export function spinnerAt(elapsedMs: number): string {
  const idx = Math.floor(Math.max(0, elapsedMs) / 80) % SPINNER_FRAMES.length;
  return SPINNER_FRAMES[idx];
}

/** Formats a pure 7-bit ASCII progress bar, e.g. `[##################......] 075%`. */
export function formatAsciiBar(percent: number, width = 32): { filled: string; empty: string; text: string } {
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

interface LockupDef {
  readonly lines: readonly string[];
  readonly isAccentCell: (row: number, col: number, ch: string) => boolean;
}

/** Desktop 84x19 inner monumental architectural lockup (86x21 with outer frame). */
const DESKTOP_LOCKUP: LockupDef = {
  lines: [
    '  :: JC-STUDIO/OS v2.6 ::                                  [ 2D WORKSPACE READY ]   ',
    '  --------------------------------------------------------------------------------  ',
    '                                                                                    ',
    '                      ##############          ##############                        ',
    '                      ##############        ##################                      ',
    '                              ######       ######        ######                     ',
    '                              ######       #####                                    ',
    '                              ######       #####                                    ',
    '                    #####     ######       #####                                    ',
    '                    ######    ######       ######        ######                     ',
    '                     ##############         ##################                      ',
    '                       ##########             ##############                        ',
    '                                                                                    ',
    '                     J U N I O R   O R L A N D O   C A N T O R                      ',
    '               ======================================================               ',
    '                 SYSTEMS ENGINEERING  //  DATA PIPELINES  //  AI                    ',
    '                                                                                    ',
    '               [  OK  ] SEMANTIC HTML STAGE ONLINE  >>  tty0 ACTIVE _               ',
    '                                                                                    ',
  ],
  isAccentCell: (row, _col, ch) => {
    if (ch === ' ') return false;
    // Giant JC emblem + double architectural rule + prompt chevrons glow in copper
    if (row >= 3 && row <= 11) return true;
    if (row === 14) return true;
    if (row === 0 && (ch === ':' || ch === '[' || ch === ']')) return true;
    if (row === 15 && ch === '/') return true;
    if (row === 17 && (ch === '>' || ch === '_')) return true;
    return false;
  },
};

/** Mobile 50x15 inner compact architectural lockup (52x17 with outer frame). */
const MOBILE_LOCKUP: LockupDef = {
  lines: [
    ' :: JC-STUDIO/OS ::                [ 2D READY ]   ',
    ' ------------------------------------------------ ',
    '            ##########      ###########           ',
    '                ####       ####     ####          ',
    '                ####       ####                   ',
    '          ###   ####       ####                   ',
    '          ####  ####       ####     ####          ',
    '           ########         ###########           ',
    '                                                  ',
    '             J U N I O R   C A N T O R            ',
    '       ====================================       ',
    '         SYSTEMS  //  DATA  //  APPLIED AI        ',
    '                                                  ',
    '       [ OK ] WORKSPACE ONLINE >> tty0 _          ',
    '                                                  ',
  ],
  isAccentCell: (row, _col, ch) => {
    if (ch === ' ') return false;
    if (row >= 2 && row <= 7) return true;
    if (row === 10) return true;
    if (row === 0 && (ch === ':' || ch === '[' || ch === ']')) return true;
    if (row === 11 && ch === '/') return true;
    if (row === 13 && (ch === '>' || ch === '_')) return true;
    return false;
  },
};

interface CellGrid {
  readonly cols: number;
  readonly rows: number;
  readonly chars: string[];
  readonly accent: Uint8Array;
}

function packDualFrame(grid: CellGrid, spec: GridSpec): AsciiDualFrame {
  const innerW = spec.cols - 2;
  const innerH = spec.rows - 2;
  const topBorderBase = `+-${'-'.repeat(innerW - 2)}-+`;

  const baseRows: string[] = [];
  const accentRows: string[] = [];

  // Outer border with copper corner `+` crop marks
  const buildBorder = () => {
    let b = '';
    let a = '';
    for (let x = 0; x < spec.cols; x += 1) {
      const ch = topBorderBase[x];
      const isCorner = x === 0 || x === spec.cols - 1 || x === 1 || x === spec.cols - 2;
      if (isCorner && ch === '+') {
        b += ' ';
        a += '+';
      } else {
        b += ch;
        a += ' ';
      }
    }
    return { b, a };
  };

  const border = buildBorder();
  baseRows.push(border.b);
  accentRows.push(border.a);

  for (let y = 0; y < innerH; y += 1) {
    let bLine = '|';
    let aLine = ' ';
    for (let x = 0; x < innerW; x += 1) {
      const idx = y * innerW + x;
      const ch = grid.chars[idx] || ' ';
      if (ch !== ' ' && grid.accent[idx] === 1) {
        bLine += ' ';
        aLine += ch;
      } else {
        bLine += ch;
        aLine += ' ';
      }
    }
    bLine += '|';
    aLine += ' ';
    baseRows.push(bLine);
    accentRows.push(aLine);
  }

  baseRows.push(border.b);
  accentRows.push(border.a);

  return {
    base: baseRows.join('\n'),
    accent: accentRows.join('\n'),
  };
}

/** Merges base + accent layers into a single composite string for content assertions. */
export function mergeDualLayers(frame: AsciiDualFrame): string {
  const bLines = frame.base.split('\n');
  const aLines = frame.accent.split('\n');
  return bLines
    .map((bRow, y) => {
      const aRow = aLines[y] ?? '';
      let out = '';
      for (let x = 0; x < bRow.length; x += 1) {
        const ac = aRow[x] ?? ' ';
        out += ac !== ' ' ? ac : bRow[x];
      }
      return out;
    })
    .join('\n');
}

function buildLockupGrid(profile: GridProfile, blinkCursor: boolean, shimmerPhase = -1): CellGrid {
  const spec = GRID_SPECS[profile];
  const def = profile === 'desktop' ? DESKTOP_LOCKUP : MOBILE_LOCKUP;
  const W = spec.cols - 2;
  const H = spec.rows - 2;
  const chars = new Array<string>(W * H).fill(' ');
  const accent = new Uint8Array(W * H);

  const shimmerX = shimmerPhase >= 0 ? shimmerPhase * (W + 18) - 9 : -999;
  const jcStartRow = profile === 'desktop' ? 3 : 2;
  const jcEndRow = profile === 'desktop' ? 11 : 7;

  for (let y = 0; y < H; y += 1) {
    let line = fitRow(def.lines[y] ?? '', W);
    if (!blinkCursor && line.includes('_')) {
      line = line.replace('_', ' ');
    }
    for (let x = 0; x < W; x += 1) {
      let ch = line[x];
      const isAcc = def.isAccentCell(y, x, ch);
      // Specular glint sweeping diagonally across the settled copper JC monogram
      if (isAcc && y >= jcStartRow && y <= jcEndRow && ch === '#') {
        const dist = Math.abs(x - (y - jcStartRow) * 1.4 - shimmerX);
        if (dist < 2.2) ch = '@';
      }
      const idx = y * W + x;
      chars[idx] = ch;
      accent[idx] = isAcc ? 1 : 0;
    }
  }

  return { cols: W, rows: H, chars, accent };
}

/**
 * Renders the Z-buffered 3D Architectural Core + Dual Tilted Orbital Data Rings
 * + 8 Orbiting Copper Comets, masked by an expanding radar iris (`openRatio` 0..1).
 */
function buildGyroGrid(tMs: number, openRatio: number, profile: GridProfile, statusTag: string): CellGrid {
  const spec = GRID_SPECS[profile];
  const W = spec.cols - 2;
  const H = spec.rows - 2;
  const chars = new Array<string>(W * H).fill(' ');
  const accent = new Uint8Array(W * H);
  const zbuf = new Float32Array(W * H).fill(-Infinity);

  const cx = (W - 1) * 0.5;
  const cy = (H - 1) * 0.5;
  const maxR = Math.hypot(cx, cy / CELL_ASPECT);
  const irisR = Math.max(3.5, Math.min(1, openRatio) * maxR * 1.04);

  // Subtle architectural polar crosshairs & degree ticks inside open iris
  const midY = Math.round(cy);
  const midX = Math.round(cx);
  for (let x = 3; x < W - 3; x += 4) {
    const d = Math.abs(x - cx);
    if (d <= irisR) {
      chars[midY * W + x] = x % 8 === 3 ? '+' : '.';
    }
  }
  for (let y = 2; y < H - 2; y += 2) {
    const d = Math.abs(y - cy) / CELL_ASPECT;
    if (d <= irisR) {
      chars[y * W + midX] = ':';
    }
  }

  // Expanding copper radar scanner rim during Act I boot (0% -> 99%)
  if (openRatio < 0.995) {
    for (let y = 1; y < H - 1; y += 1) {
      for (let x = 1; x < W - 1; x += 1) {
        const d = Math.hypot(x - cx, (y - cy) / CELL_ASPECT);
        const rimDelta = Math.abs(d - irisR);
        if (rimDelta < 1.15) {
          const idx = y * W + x;
          chars[idx] = rimDelta < 0.45 ? '*' : ':';
          accent[idx] = 1;
        }
      }
    }
  }

  const sec = Math.max(0, tMs) * 0.001;
  const ax = 0.54 + sec * 1.55;
  const ay = 0.38 + sec * 2.35;
  const az = 0.2 + Math.sin(sec * 1.7) * 0.28;

  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);

  const rotateCube = (x: number, y: number, z: number): [number, number, number] => {
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;
    const x2 = x * cosY + z1 * sinY;
    const z2 = -x * sinY + z1 * cosY;
    const x3 = x2 * cosZ - y1 * sinZ;
    const y3 = x2 * sinZ + y1 * cosZ;
    return [x3, y3, z2];
  };

  const camZ = 5.4;
  const focalX = spec.focalX;
  const focalY = focalX * CELL_ASPECT;

  const plot = (x: number, y: number, z: number, ch: string, isCopper: boolean) => {
    const invZ = 1 / (camZ - z);
    const sx = Math.round(cx + x * focalX * invZ);
    const sy = Math.round(cy + y * focalY * invZ);
    if (sx < 1 || sx >= W - 1 || sy < 1 || sy >= H - 1) return;
    if (Math.hypot(sx - cx, (sy - cy) / CELL_ASPECT) > irisR) return;
    const idx = sy * W + sx;
    if (z >= zbuf[idx]) {
      zbuf[idx] = z;
      chars[idx] = ch;
      accent[idx] = isCopper ? 1 : 0;
    }
  };

  // Directional key light
  const lx = 0.44;
  const ly = -0.58;
  const lz = 0.68;

  // 1. Shaded 3D Architectural Core with copper wireframe ridges
  const half = spec.cubeHalf;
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

  const step = profile === 'desktop' ? 0.088 : 0.115;
  for (const face of faces) {
    const [nx, ny, nz] = rotateCube(face.normal[0], face.normal[1], face.normal[2]);
    if (nz < -0.12) continue;

    const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
    const faceLum = 0.18 + ndotl * 0.64;
    const faceChar = ASCII_RAMP[Math.min(7, Math.round(faceLum * (ASCII_RAMP.length - 1)))];

    for (let u = -half; u <= half + 1e-4; u += step) {
      for (let v = -half; v <= half + 1e-4; v += step) {
        const nearU = Math.abs(Math.abs(u) - half) < step * 0.88;
        const nearV = Math.abs(Math.abs(v) - half) < step * 0.88;
        const isCorner = nearU && nearV;
        const isEdge = nearU || nearV;
        const ch = isCorner ? '@' : isEdge ? (ndotl > 0.28 ? '#' : '+') : faceChar;
        const isCopper = isCorner || (isEdge && ndotl > 0.28);
        const [px, py, pz] = face.map(u, v);
        const [rx, ry, rz] = rotateCube(px, py, pz);
        plot(rx, ry, rz, ch, isCopper);
      }
    }
  }

  // 2. Dual Tilted 3D Orbital Data Rings + 8 Orbiting Copper Data Comets
  const drawOrbitRing = (radius: number, tiltX: number, tiltZ: number, speed: number, comets: number) => {
    const cTx = Math.cos(tiltX);
    const sTx = Math.sin(tiltX);
    const cTz = Math.cos(tiltZ);
    const sTz = Math.sin(tiltZ);
    const samples = 144;

    for (let i = 0; i < samples; i += 1) {
      const theta = (i / samples) * Math.PI * 2;
      const ox = Math.cos(theta) * radius;
      const oz = Math.sin(theta) * radius;
      // Tilt X then Z
      const y1 = -oz * sTx;
      const z1 = oz * cTx;
      const x2 = ox * cTz - y1 * sTz;
      const y2 = ox * sTz + y1 * cTz;

      // Check angular distance behind any orbiting data comet
      let cometIntensity = 0;
      for (let c = 0; c < comets; c += 1) {
        const head = (sec * speed + (c / comets) * Math.PI * 2) % (Math.PI * 2);
        let delta = head - theta;
        while (delta < 0) delta += Math.PI * 2;
        while (delta >= Math.PI * 2) delta -= Math.PI * 2;
        if (delta < 0.42) {
          cometIntensity = Math.max(cometIntensity, 1 - delta / 0.42);
        }
      }

      if (cometIntensity > 0.05) {
        const ch = cometIntensity > 0.82 ? '@' : cometIntensity > 0.52 ? '#' : cometIntensity > 0.25 ? '*' : '+';
        plot(x2, y2, z1, ch, true);
      } else if (i % 2 === 0) {
        const depthCh = z1 > 0.4 ? '=' : z1 > -0.4 ? '-' : '.';
        plot(x2, y2, z1, depthCh, false);
      }
    }
  };

  drawOrbitRing(spec.ringOuter, 0.58 + Math.sin(sec * 0.9) * 0.14, 0.34 + sec * 0.35, 3.1, 4);
  drawOrbitRing(spec.ringInner, -0.62, -0.42 - sec * 0.45, -3.6, 3);

  // 3. Crisp top & bottom telemetry strips inside the ASCII viewport
  const deg = String(Math.round((sec * 180) % 360)).padStart(3, '0');
  const topLeft = profile === 'desktop' ? '  :: 3D GYRO -> 2D ASCII PROJECTION ::' : ' :: 3D->2D ASCII ::';
  const topRight = `ROT ${deg}deg  [${statusTag}]  `;
  const topLine = fitRow(topLeft.padEnd(Math.max(topLeft.length, W - topRight.length), ' ') + topRight, W);

  const botLine =
    profile === 'desktop'
      ? fitRow(`  ZBUF:${W}x${H}   ASPECT:0.50   ORBIT:DUAL-RING   CHARSET:ASCII-7BIT       FPS:30  `, W)
      : fitRow(` ZBUF:${W}x${H}  ASPECT:0.50  ASCII-7BIT    FPS:30 `, W);

  for (let x = 0; x < W; x += 1) {
    chars[x] = topLine[x];
    accent[x] = topLine[x] === ':' || topLine[x] === '[' || topLine[x] === ']' ? 1 : 0;
    const botIdx = (H - 1) * W + x;
    chars[botIdx] = botLine[x];
    accent[botIdx] = 0;
  }

  return { cols: W, rows: H, chars, accent };
}

export function renderStaticLockup(profile: GridProfile = 'desktop', blinkCursor = true): AsciiDualFrame {
  return packDualFrame(buildLockupGrid(profile, blinkCursor, -1), GRID_SPECS[profile]);
}

/**
 * Act I live boot viewport (`percent` 0..100): materializes the 3D gyroscope core
 * and dual copper orbital rings via an expanding circular radar aperture.
 */
export function renderAsciiBootLive(
  elapsedMs: number,
  percent: number,
  profile: GridProfile = 'desktop',
): AsciiDualFrame {
  const pct = clampPercent(percent);
  const openRatio = 0.2 + (pct / 100) * 0.8;
  const tag = `BOOT ${String(pct).padStart(3, '0')}%`;
  return packDualFrame(buildGyroGrid(elapsedMs, openRatio, profile, tag), GRID_SPECS[profile]);
}

/**
 * Act II finale (`tMs` within `0..ASCII_FINALE_MS`):
 * - 0..34%: full-aperture overdrive spin of 3D core + dual orbital copper comets
 * - 34..72%: radial aspect-corrected copper shockwave transmuting 3D -> monumental JC lockup
 * - 72..100%: settled dual-tone JC // JUNIOR CANTOR stage with diagonal specular copper glint
 */
export function renderAsciiFinale(
  tMs: number,
  profile: GridProfile = 'desktop',
  timeOffsetMs = BOOT_LOAD_MS,
): AsciiDualFrame {
  const spec = GRID_SPECS[profile];
  const clamped = Math.max(0, Math.min(ASCII_FINALE_MS, tMs));
  const progress = clamped / ASCII_FINALE_MS;
  const continuousTime = timeOffsetMs + clamped;

  if (progress < 0.34) {
    return packDualFrame(buildGyroGrid(continuousTime, 1, profile, 'SYNC 100%'), spec);
  }

  if (progress >= 0.72) {
    const settleT = (progress - 0.72) / (1 - 0.72);
    const blink = Math.floor(clamped / 220) % 2 === 0;
    return packDualFrame(buildLockupGrid(profile, blink, settleT), spec);
  }

  // Radial copper shockwave morph (34% -> 72%)
  const waveT = (progress - 0.34) / (0.72 - 0.34);
  const easedWave = 1 - Math.pow(1 - waveT, 2.1);

  const W = spec.cols - 2;
  const H = spec.rows - 2;
  const cx = (W - 1) * 0.5;
  const cy = (H - 1) * 0.5;
  const maxR = Math.hypot(cx, cy / CELL_ASPECT) + 4.5;
  const waveRadius = easedWave * maxR;

  const gyro = buildGyroGrid(continuousTime, 1, profile, 'MORPHING');
  const lockup = buildLockupGrid(profile, true, -1);

  const chars = new Array<string>(W * H);
  const accent = new Uint8Array(W * H);

  const crestGlyphs = '@#*+=:-.';
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const idx = y * W + x;
      const d = Math.hypot(x - cx, (y - cy) / CELL_ASPECT);
      const delta = d - waveRadius;

      if (delta < -2.4) {
        // Inside shockwave: crystallized monumental JC lockup
        chars[idx] = lockup.chars[idx];
        accent[idx] = lockup.accent[idx];
      } else if (delta > 2.4) {
        // Outside shockwave: live spinning 3D core + orbital rings
        chars[idx] = gyro.chars[idx];
        accent[idx] = gyro.accent[idx];
      } else {
        // Incandescent copper shockwave crest
        const norm = Math.abs(delta) / 2.4;
        const gIdx = Math.min(crestGlyphs.length - 1, Math.floor(norm * crestGlyphs.length));
        if (delta < 0 && lockup.chars[idx] !== ' ') {
          chars[idx] = lockup.chars[idx];
          accent[idx] = 1;
        } else {
          chars[idx] = crestGlyphs[gIdx];
          accent[idx] = norm < 0.72 ? 1 : 0;
        }
      }
    }
  }

  return packDualFrame({ cols: W, rows: H, chars, accent }, spec);
}

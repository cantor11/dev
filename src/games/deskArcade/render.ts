import { RUNNER, type RunnerState } from '@/games/packetRunner/engine';
import { COIL_COLS, COIL_ROWS, type CoilState } from './coil';
import { GAME_COPY, GAME_IDS, type ArcadeGameId } from './games';
import { MINE_COLS, MINE_COUNT, MINE_ROWS, SAFE_TILES, type MinesState } from './mines';
import { frame, pixelText as text, PIXEL as c, rect, SCREEN_HEIGHT as H, SCREEN_WIDTH as W, sprite } from './pixels';

type Locale = keyof typeof GAME_COPY;
export const MENU_TILE = { x: 12, y: 57, width: 116, height: 107, stride: 122 };
export const MINE_TILE = { x: 15, y: 38, size: 28 };

const COPY = {
  es: { title: 'Arcade del PC', choose: 'Elige un juego', best: 'Mejor', go: 'Espacio para jugar', retry: 'Pulsa para reintentar',
    paused: 'En pausa', ended: 'Fin de partida', flags: 'Banderas', clean: 'Despejadas', mine: 'Relé averiado', won: 'Tablero limpio',
    drive: 'Usa las flechas', charge: 'Cargas', complete: 'Circuito lleno', tap: 'Abre una casilla' },
  en: { title: 'Desk Arcade', choose: 'Choose a game', best: 'Best', go: 'Space to play', retry: 'Press to retry',
    paused: 'Paused', ended: 'Game over', flags: 'Flags', clean: 'Cleared', mine: 'Relay tripped', won: 'Board cleared',
    drive: 'Use arrow keys', charge: 'Charges', complete: 'Circuit full', tap: 'Open a tile' },
};

function traceBoard(ctx: CanvasRenderingContext2D): void {
  rect(ctx, 0, 0, W, H, c.ink);
  for (let i = 0; i < 8; i++) {
    const x = i * 54;
    const y = 12 + (i * 31) % 155;
    rect(ctx, x, y, 35, 1, '#29242a');
    rect(ctx, x + 34, y, 1, 21, '#29242a');
    rect(ctx, x + 33, y + 20, 3, 3, '#4a3636');
  }
}

function scanlines(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(12, 10, 15, 0.12)';
  for (let row = 3; row < H; row += 4) ctx.fillRect(0, row, W, 1);
}

function topLine(ctx: CanvasRenderingContext2D, title: string, value: string, color: string): void {
  rect(ctx, 0, 0, W, 26, c.ink);
  rect(ctx, 0, 25, W, 1, c.edge);
  rect(ctx, 10, 10, 4, 4, color);
  text(ctx, title, 20, 9, 1, c.cream);
  text(ctx, value, W - 12, 9, 1, color, 'right');
}

export function drawArcadeMenu(ctx: CanvasRenderingContext2D, locale: Locale): void {
  traceBoard(ctx);
  text(ctx, COPY[locale].title, W / 2, 13, 3, c.cream, 'center');
  text(ctx, COPY[locale].choose, W / 2, 41, 1, c.muted, 'center');
  const colors = [c.copper, c.violet, c.green];
  GAME_IDS.forEach((id, index) => {
    const { x, y, width, height, stride } = MENU_TILE;
    const left = x + stride * index;
    const color = colors[index];
    frame(ctx, left, y, width, height, c.edge, c.panel);
    rect(ctx, left + 5, y + 5, width - 10, 2, color);
    frame(ctx, left + 11, y + 16, width - 22, 49, '#493b40', c.ink);
    sprite(ctx, id, left + width / 2, y + 41, 4, id === 'runner');
    text(ctx, GAME_COPY[locale][id].name, left + width / 2, y + 75, 1, c.cream, 'center');
    text(ctx, String(index + 1).padStart(2, '0'), left + width / 2, y + 91, 1, color, 'center');
  });
  rect(ctx, 14, 176, W - 28, 1, c.edge);
  for (let i = 0; i < 13; i++) rect(ctx, W / 2 - 25 + i * 4, 182, 2, 2, i % 3 === 0 ? c.copper : c.edge);
  scanlines(ctx);
}

const GATE_COLORS = [c.copper, c.violet, c.green];
const GATE_LABELS = ['EXT', 'TRN', 'LOAD'];
const RUNNER_TOP = 26;
const RUNNER_HEIGHT = 149;

function runnerSky(ctx: CanvasRenderingContext2D, distance: number): void {
  rect(ctx, 0, 0, W, H, '#1b1a24');
  rect(ctx, 0, 90, W, 37, '#2a212a');
  rect(ctx, 0, 124, W, 52, '#39272c');
  for (let i = 0; i < 20; i++) {
    const x = (i * 43 - Math.floor(distance * 30) % W + W) % W;
    rect(ctx, x, 31 + (i * 19) % 70, i % 3 === 0 ? 2 : 1, 1, i % 4 === 0 ? c.copper : '#75616b');
  }
  rect(ctx, 305, 47, 26, 3, '#8d5c58');
  rect(ctx, 299, 50, 38, 11, '#8d5c58');
  rect(ctx, 297, 61, 42, 8, '#805155');
  rect(ctx, 302, 69, 32, 4, '#75474c');

  for (let i = 0; i < 20; i++) {
    const x = i * 26 - Math.floor(distance * 61) % 78 - 26;
    const height = 16 + (i * 23) % 51;
    rect(ctx, x, 166 - height, 22, height, '#231e27');
    rect(ctx, x + 3, 163 - height, 13, 3, '#231e27');
    for (let y = 172 - height; y < 163; y += 8) {
      rect(ctx, x + 3, y, 3, 2, '#694249');
      if ((i + y) % 3 !== 0) rect(ctx, x + 13, y, 4, 2, '#5c4248');
    }
  }
}

function gateColumn(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cap: number, stage: number, passed: boolean): void {
  if (h < 1) return;
  const color = passed ? c.green : GATE_COLORS[stage];
  rect(ctx, x, y, w, h, '#342b31');
  rect(ctx, x + 2, y, 3, h, '#67504d');
  rect(ctx, x + w - 4, y, 4, h, '#201b23');
  for (let row = y + 8; row < y + h - 8; row += 12) {
    rect(ctx, x + 8, row, w - 15, 1, '#231d25');
    rect(ctx, x + w - 8, row + 3, 2, 2, '#966552');
  }
  rect(ctx, x - 2, cap, w + 4, 4, c.ink);
  rect(ctx, x - 2, cap + 1, w + 4, 2, color);
  if (h > 48) text(ctx, GATE_LABELS[stage], x + w / 2, y + 14, 1, color, 'center');
}

function prompt(ctx: CanvasRenderingContext2D, primary: string, secondary: string, y = 98, x = W / 2): void {
  frame(ctx, x - 110, y, 220, 39, c.edge, c.ink);
  text(ctx, primary, x, y + 7, 2, c.cream, 'center');
  text(ctx, secondary, x, y + 25, 1, c.muted, 'center');
}

export function drawPacketRunner(ctx: CanvasRenderingContext2D, state: RunnerState, best: number, locale: Locale, paused: boolean): void {
  const sx = W / RUNNER.WIDTH;
  runnerSky(ctx, state.distance);
  for (const gate of state.gates) {
    const x = gate.x * sx;
    const width = RUNNER.GATE_WIDTH * sx;
    const top = RUNNER_TOP + (gate.gapY - gate.gapHeight / 2) * RUNNER_HEIGHT;
    const bottom = RUNNER_TOP + (gate.gapY + gate.gapHeight / 2) * RUNNER_HEIGHT;
    gateColumn(ctx, x, RUNNER_TOP, width, top - RUNNER_TOP, top - 4, gate.stage, gate.passed);
    gateColumn(ctx, x, bottom, width, RUNNER_TOP + RUNNER_HEIGHT - bottom, bottom, gate.stage, gate.passed);
  }
  rect(ctx, 0, 175, W, 17, c.ink);
  rect(ctx, 0, 175, W, 2, c.rust);
  const floorOffset = Math.floor(state.distance * sx) % 18;
  for (let x = -floorOffset; x < W; x += 18) rect(ctx, x, 181, 10, 2, '#604143');
  const px = RUNNER.PACKET_X * sx;
  const y = RUNNER_TOP + state.y * RUNNER_HEIGHT;
  if (state.phase === 'running') {
    const tick = Math.floor(state.phaseTime * 24);
    for (let i = 0; i < 5; i++) {
      rect(ctx, px - 15 - i * 5 - tick % 4, y + (tick + i * 3) % 7 - 3, i < 2 ? 3 : 1, 1, i < 2 ? c.copper : c.rust);
    }
  }
  sprite(ctx, 'runner', px, y, 2, state.vy < 0 || Math.floor(state.phaseTime * 8) % 2 === 1);
  topLine(ctx, 'Packet Runner', `${COPY[locale].best} ${String(best).padStart(3, '0')}`, c.copper);
  text(ctx, String(state.score).padStart(3, '0'), 12, 34, 2, c.cream);
  if (paused) prompt(ctx, COPY[locale].paused, COPY[locale].go);
  else if (state.phase === 'ready') prompt(ctx, 'Packet Runner', COPY[locale].go, 124);
  else if (state.phase === 'over') prompt(ctx, COPY[locale].ended, COPY[locale].retry);
  scanlines(ctx);
}

export function positionToMine(x: number, y: number): number | null {
  const col = Math.floor((x - MINE_TILE.x) / MINE_TILE.size);
  const row = Math.floor((y - MINE_TILE.y) / MINE_TILE.size);
  return col < 0 || row < 0 || col >= MINE_COLS || row >= MINE_ROWS ? null : row * MINE_COLS + col;
}

export function menuGameAt(x: number, y: number): ArcadeGameId | null {
  const col = Math.floor((x - MENU_TILE.x) / MENU_TILE.stride);
  const relativeX = x - MENU_TILE.x - col * MENU_TILE.stride;
  if (y < MENU_TILE.y || y >= MENU_TILE.y + MENU_TILE.height || relativeX >= MENU_TILE.width) return null;
  return GAME_IDS[col] ?? null;
}

export function drawMines(ctx: CanvasRenderingContext2D, state: MinesState, locale: Locale): void {
  const copy = COPY[locale];
  traceBoard(ctx);
  const { x, y, size } = MINE_TILE;
  frame(ctx, x - 3, y - 3, MINE_COLS * size + 6, MINE_ROWS * size + 6, c.edge, c.ink);
  state.tiles.forEach((tile, index) => {
    const left = x + (index % MINE_COLS) * size;
    const top = y + Math.floor(index / MINE_COLS) * size;
    const selected = index === state.selected;
    const open = tile.mark === 'open';
    const exploded = open && tile.mine;
    frame(ctx, left, top, size - 2, size - 2, selected ? c.copper : c.edge,
      exploded ? '#652d35' : open ? '#201f28' : '#3d343c');
    if (!open) {
      rect(ctx, left + 2, top + 2, size - 6, 2, '#5b4b52');
      rect(ctx, left + 2, top + 4, 2, size - 8, '#51434b');
    }
    if (tile.mine && state.phase === 'over') {
      rect(ctx, left + 7, top + 8, 12, 10, c.rust);
      rect(ctx, left + 11, top + 6, 4, 14, c.red);
      rect(ctx, left + 5, top + 11, 16, 4, c.red);
      rect(ctx, left + 9, top + 9, 3, 2, c.cream);
    } else if (tile.mark === 'flag') {
      rect(ctx, left + 8, top + 5, 2, 15, c.cream);
      rect(ctx, left + 10, top + 5, 8, 6, c.copper);
      rect(ctx, left + 5, top + 20, 12, 2, c.cream);
    } else if (open && tile.neighbors) {
      text(ctx, String(tile.neighbors), left + 13, top + 6, 2, [c.green, c.violet, c.copper, c.red][Math.min(3, tile.neighbors - 1)], 'center');
    } else if (!open) {
      rect(ctx, left + 11, top + 11, 4, 3, '#6f5a61');
    }
  });
  topLine(ctx, GAME_COPY[locale].mines.name, `${MINE_COUNT} / ${MINE_COLS * MINE_ROWS}`, c.violet);
  const flags = state.tiles.filter((tile) => tile.mark === 'flag').length;
  const safe = state.tiles.filter((tile) => tile.mark === 'open' && !tile.mine).length;
  frame(ctx, 253, 35, 117, 143, c.edge, c.panel);
  text(ctx, copy.flags, 262, 47, 1, c.muted);
  text(ctx, `${flags}/${MINE_COUNT}`, 262, 60, 2, c.violet);
  text(ctx, copy.clean, 262, 87, 1, c.muted);
  text(ctx, `${safe}/${SAFE_TILES}`, 262, 100, 2, c.green);
  if (state.phase !== 'running') {
    const label = state.phase === 'over' ? copy.mine : state.phase === 'win' ? copy.won : copy.tap;
    text(ctx, label, 262, 132, 1, state.phase === 'over' ? c.red : c.cream);
  }
  scanlines(ctx);
}

export function drawCoil(ctx: CanvasRenderingContext2D, state: CoilState, best: number, locale: Locale, paused: boolean): void {
  const copy = COPY[locale];
  const size = 12;
  const x = 15;
  const y = 34;
  traceBoard(ctx);
  frame(ctx, x - 3, y - 3, COIL_COLS * size + 6, COIL_ROWS * size + 6, c.edge, '#1b2527');
  for (let row = 0; row < COIL_ROWS; row++) {
    for (let col = 0; col < COIL_COLS; col++) {
      if ((row + col) % 2 === 0) rect(ctx, x + col * size, y + row * size, size, size, '#202c2c');
      rect(ctx, x + col * size + 5, y + row * size + 5, 2, 2, '#354342');
    }
  }
  if (state.charge >= 0) {
    const cx = x + state.charge % COIL_COLS * size;
    const cy = y + Math.floor(state.charge / COIL_COLS) * size;
    frame(ctx, cx + 1, cy + 1, 10, 10, c.rust, c.copper);
    rect(ctx, cx + 4, cy + 3, 3, 6, c.cream);
    rect(ctx, cx + 3, cy + 4, 6, 3, c.cream);
  }
  state.body.forEach((index, part) => {
    const bx = x + index % COIL_COLS * size;
    const by = y + Math.floor(index / COIL_COLS) * size;
    const next = state.body[part + 1];
    if (next !== undefined) {
      const nx = x + next % COIL_COLS * size;
      const ny = y + Math.floor(next / COIL_COLS) * size;
      rect(ctx, Math.min(bx, nx) + 4, Math.min(by, ny) + 4, Math.abs(nx - bx) + 4, Math.abs(ny - by) + 4, c.pine);
    }
    frame(ctx, bx + 1, by + 1, 10, 10, c.pine, part === 0 ? c.green : '#538e75');
    rect(ctx, bx + 4, by + 4, 4, 3, part === 0 ? c.cream : c.pine);
  });
  topLine(ctx, 'Cable Coil', `${copy.best} ${String(best).padStart(3, '0')}`, c.green);
  frame(ctx, 281, 31, 89, 150, c.edge, c.panel);
  sprite(ctx, 'coil', 326, 57, 3);
  text(ctx, copy.charge, 291, 87, 1, c.muted);
  text(ctx, String(state.score).padStart(3, '0'), 291, 100, 3, c.green);
  if (paused) prompt(ctx, copy.paused, copy.drive, 133, 141);
  else if (state.phase === 'ready') prompt(ctx, 'Cable Coil', copy.drive, 133, 141);
  else if (state.phase === 'over') prompt(ctx, copy.ended, copy.retry, 133, 141);
  else if (state.phase === 'win') prompt(ctx, copy.complete, copy.retry, 133, 141);
  scanlines(ctx);
}

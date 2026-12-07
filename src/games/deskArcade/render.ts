import { RUNNER, type Gate, type RunnerState } from '@/games/packetRunner/engine';
import { PIXEL as c, pixelText as text, rect, SCREEN_HEIGHT as H, SCREEN_WIDTH as W, sprite } from './pixels';

const COLORS = [c.copper, c.violet, c.green];
const GATE_LABELS = ['EXT', 'TRN', 'LOAD'];
const SKY_HEIGHT = 176;
const CITY_TILE_WIDTH = 416;
const PIXELS_PER_UNIT = W / RUNNER.WIDTH;
const GATE_WIDTH = Math.round(RUNNER.GATE_WIDTH * PIXELS_PER_UNIT);
const PACKET_X = RUNNER.PACKET_X * PIXELS_PER_UNIT;
const SHIP_WIDTH = 26;
const SHIP_HEIGHT = 16;
const FLOOR_STRIPE = 18;

/** Rasterize reusable scenery once. Gameplay only blits the two layers. */
function createLayer(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  return canvas;
}

function sky(ctx: CanvasRenderingContext2D): void {
  rect(ctx, 0, 0, W, SKY_HEIGHT, '#1b1a24');
  rect(ctx, 0, 90, W, 37, '#2a212a');
  rect(ctx, 0, 124, W, 52, '#39272c');
  for (let i = 0; i < 20; i++) {
    rect(ctx, (i * 43) % W, 10 + (i * 19) % 91, i % 3 === 0 ? 2 : 1, 1, i % 4 === 0 ? c.copper : '#75616b');
  }
  rect(ctx, 305, 28, 26, 3, '#8d5c58');
  rect(ctx, 299, 31, 38, 11, '#8d5c58');
  rect(ctx, 297, 42, 42, 8, '#805155');
  rect(ctx, 302, 50, 32, 4, '#75474c');
}

function city(ctx: CanvasRenderingContext2D): void {
  for (let i = 0; i < 16; i++) {
    const x = i * 26;
    const height = 16 + (i * 23) % 51;
    rect(ctx, x, SKY_HEIGHT - height, 22, height, '#231e27');
    rect(ctx, x + 3, SKY_HEIGHT - height - 3, 13, 3, '#231e27');
    for (let y = SKY_HEIGHT + 6 - height; y < SKY_HEIGHT - 3; y += 8) {
      rect(ctx, x + 3, y, 3, 2, '#694249');
      if ((i + y) % 3 !== 0) rect(ctx, x + 13, y, 4, 2, '#5c4248');
    }
  }
}

function gateColumn(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cap: number, stage: number, passed: boolean,
): void {
  if (h < 1) return;
  const color = passed ? c.green : COLORS[stage];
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

function paintGate(ctx: CanvasRenderingContext2D, gate: Gate) {
  const top = Math.round((gate.gapY - gate.gapHeight / 2) * SKY_HEIGHT);
  const bottom = Math.round((gate.gapY + gate.gapHeight / 2) * SKY_HEIGHT);
  gateColumn(ctx, 2, 0, GATE_WIDTH, top, top - 4, gate.stage, gate.passed);
  gateColumn(ctx, 2, bottom, GATE_WIDTH, SKY_HEIGHT - bottom, bottom, gate.stage, gate.passed);
}

export function createRunnerPainter(ctx: CanvasRenderingContext2D) {
  const skyLayer = createLayer(W, SKY_HEIGHT, sky);
  const cityLayer = createLayer(CITY_TILE_WIDTH, SKY_HEIGHT, city);
  const floorLayer = createLayer(W + FLOOR_STRIPE, H - SKY_HEIGHT, (layer) => {
    rect(layer, 0, 0, W + FLOOR_STRIPE, H - SKY_HEIGHT, c.ink);
    rect(layer, 0, 0, W + FLOOR_STRIPE, 2, c.rust);
    for (let x = 0; x < W + FLOOR_STRIPE; x += FLOOR_STRIPE) rect(layer, x, 7, 10, 2, '#604143');
  });
  const shipFrames = [false, true].map((wings) => createLayer(SHIP_WIDTH, SHIP_HEIGHT, (layer) => {
    sprite(layer, 'runner', SHIP_WIDTH / 2, SHIP_HEIGHT / 2, 2, wings);
  }));
  const gateLayers = new Map<string, HTMLCanvasElement>();
  ctx.imageSmoothingEnabled = false;
  return (state: RunnerState, previous = state, blend = 1) => {
    if (state.phase !== 'running') blend = 1;
    const distance = previous.distance + (state.distance - previous.distance) * blend;
    const time = previous.phaseTime + (state.phaseTime - previous.phaseTime) * blend;
    const y = (previous.y + (state.y - previous.y) * blend) * SKY_HEIGHT;
    ctx.drawImage(skyLayer, 0, 0);
    const offset = Math.floor(distance * 61) % CITY_TILE_WIDTH;
    ctx.drawImage(cityLayer, -offset, 0);
    if (CITY_TILE_WIDTH - offset < W) ctx.drawImage(cityLayer, CITY_TILE_WIDTH - offset, 0);
    for (const gate of state.gates) {
      const x = Math.round((gate.x + state.distance - distance) * PIXELS_PER_UNIT);
      if (x - 2 >= W || x + GATE_WIDTH + 2 <= 0) continue;
      const key = `${gate.gapY}:${gate.gapHeight}:${gate.stage}:${gate.passed}`;
      let layer = gateLayers.get(key);
      if (!layer) {
        layer = createLayer(GATE_WIDTH + 4, SKY_HEIGHT, (surface) => paintGate(surface, gate));
        // Keep visible gate states and discard the oldest raster from long sessions.
        if (gateLayers.size >= 8) {
          const oldest = gateLayers.keys().next().value;
          if (oldest !== undefined) gateLayers.delete(oldest);
        }
        gateLayers.set(key, layer);
      }
      ctx.drawImage(layer, x - 2, 0);
    }
    ctx.drawImage(floorLayer, -Math.floor(distance * PIXELS_PER_UNIT) % FLOOR_STRIPE, SKY_HEIGHT);
    if (state.phase === 'running') {
      const tick = Math.floor(time * 24);
      for (let i = 0; i < 5; i++) {
        rect(ctx, PACKET_X - 15 - i * 5 - tick % 4, y + (tick + i * 3) % 7 - 3, i < 2 ? 3 : 1, 1, i < 2 ? c.copper : c.rust);
      }
    }
    const wings = state.vy < 0 || Math.floor(time * 8) % 2 === 1;
    ctx.drawImage(shipFrames[wings ? 1 : 0], Math.round(PACKET_X - SHIP_WIDTH / 2), Math.round(y - SHIP_HEIGHT / 2));
  };
}

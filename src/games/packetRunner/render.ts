import { RUNNER, type RunnerState } from '@/games/packetRunner/engine';

export const SCREEN_WIDTH = 1024;
export const SCREEN_HEIGHT = 512;

const COLORS = {
  background: '#11100e',
  gridMinor: '#1b1916',
  gridMajor: '#26231f',
  gate: '#2a2724',
  gateEdge: '#eb8647',
  gateText: '#8c867b',
  packet: '#eb8647',
  packetCore: '#f6d9c2',
  text: '#f3efe6',
  muted: '#9d978c',
  sage: '#5cb88d',
};

const STAGE_LABELS = ['EXTRACT', 'TRANSFORM', 'LOAD'] as const;
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

export interface RenderCopy {
  records: string;
  best: string;
  ready: string;
  over: string;
  paused: string;
}

export const RUNNER_COPY: Record<'es' | 'en', RenderCopy> = {
  es: {
    records: 'registros',
    best: 'mejor',
    ready: 'Espacio, clic o toque para enviar el paquete',
    over: 'Pipeline detenido. Espacio o toque para reintentar',
    paused: 'En pausa. Espacio o toque para seguir',
  },
  en: {
    records: 'records',
    best: 'best',
    ready: 'Space, click or tap to send the packet',
    over: 'Pipeline halted. Space or tap to retry',
    paused: 'Paused. Space or tap to resume',
  },
};

/** Packet trail kept by the caller (last positions, newest last). */
export type Trail = number[];

/**
 * Draws one frame of the game onto the 2:1 monitor canvas. World x maps to
 * [0, WIDTH] and y to [0, 1]; the canvas is the texture of the 3D screen.
 */
export function drawRunner(
  ctx: CanvasRenderingContext2D,
  state: RunnerState,
  options: { best: number; copy: RenderCopy; paused: boolean; trail: Trail },
): void {
  const sx = SCREEN_WIDTH / RUNNER.WIDTH;
  const sy = SCREEN_HEIGHT;
  const { best, copy, paused, trail } = options;

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

  // Scrolling drafting grid (parallax at half speed)
  const offset = (state.distance * sx * 0.5) % 32;
  ctx.lineWidth = 1;
  for (let x = -offset; x < SCREEN_WIDTH; x += 32) {
    const major = Math.round((x + offset + state.distance * sx * 0.5) / 32) % 4 === 0;
    ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.gridMinor;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, SCREEN_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= SCREEN_HEIGHT; y += 32) {
    ctx.strokeStyle = y % 128 === 0 ? COLORS.gridMajor : COLORS.gridMinor;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(SCREEN_WIDTH, y + 0.5);
    ctx.stroke();
  }

  // Gates: solid columns with copper lips around the opening
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const gate of state.gates) {
    const x = gate.x * sx;
    const w = RUNNER.GATE_WIDTH * sx;
    const top = (gate.gapY - gate.gapHeight / 2) * sy;
    const bottom = (gate.gapY + gate.gapHeight / 2) * sy;
    ctx.fillStyle = COLORS.gate;
    ctx.fillRect(x, 0, w, top);
    ctx.fillRect(x, bottom, w, SCREEN_HEIGHT - bottom);
    ctx.fillStyle = gate.passed ? COLORS.sage : COLORS.gateEdge;
    ctx.fillRect(x - 4, top - 8, w + 8, 8);
    ctx.fillRect(x - 4, bottom, w + 8, 8);

    // Stage label written along the taller column
    const label = STAGE_LABELS[gate.stage];
    const tallTop = top > SCREEN_HEIGHT - bottom;
    const labelY = tallTop ? top / 2 : (bottom + SCREEN_HEIGHT) / 2;
    const room = tallTop ? top : SCREEN_HEIGHT - bottom;
    if (room > 120) {
      ctx.save();
      ctx.translate(x + w / 2, labelY);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = COLORS.gateText;
      ctx.font = `500 22px ${MONO}`;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }

  // Packet trail, then the packet itself
  const px = RUNNER.PACKET_X * sx;
  const r = RUNNER.PACKET_RADIUS * sy;
  trail.forEach((y, i) => {
    const alpha = ((i + 1) / trail.length) * 0.35;
    ctx.fillStyle = `rgba(235, 134, 71, ${alpha.toFixed(3)})`;
    const size = r * (0.5 + (i / trail.length) * 0.6);
    ctx.fillRect(px - (trail.length - i) * 9 - size / 2, y * sy - size / 2, size, size);
  });
  ctx.save();
  ctx.translate(px, state.y * sy);
  ctx.rotate(Math.max(-0.5, Math.min(0.7, state.vy * 0.45)));
  ctx.fillStyle = COLORS.packet;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = COLORS.packetCore;
  ctx.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8);
  ctx.restore();

  // Score readout
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = `600 54px ${MONO}`;
  ctx.fillText(String(state.score).padStart(3, '0'), 36, 78);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `500 20px ${MONO}`;
  ctx.fillText(copy.records, 40, 106);
  ctx.textAlign = 'right';
  ctx.fillText(`${copy.best} ${String(best).padStart(3, '0')}`, SCREEN_WIDTH - 36, 52);

  // Status line
  const message = paused ? copy.paused : state.phase === 'ready' ? copy.ready : state.phase === 'over' ? copy.over : '';
  if (message) {
    ctx.textAlign = 'center';
    ctx.font = `500 24px ${MONO}`;
    const width = ctx.measureText(message).width + 48;
    ctx.fillStyle = 'rgba(17, 16, 14, 0.86)';
    ctx.fillRect(SCREEN_WIDTH / 2 - width / 2, SCREEN_HEIGHT - 92, width, 48);
    ctx.strokeStyle = COLORS.gateEdge;
    ctx.strokeRect(SCREEN_WIDTH / 2 - width / 2 + 0.5, SCREEN_HEIGHT - 91.5, width - 1, 47);
    ctx.fillStyle = COLORS.text;
    ctx.fillText(message, SCREEN_WIDTH / 2, SCREEN_HEIGHT - 60);
  }
}

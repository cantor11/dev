import { describe, expect, it, vi } from 'vitest';
import {
  IDE_SNIPPETS,
  computeFlowFrame,
  computeIdeFrame,
  drawFlowScreen,
  drawIdeScreen,
} from '@/pages/portfolio/world/workstationScreenRender';

function createMockCanvasContext() {
  const texts: string[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textBaseline: 'alphabetic',
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 9.5 })),
    fillText: vi.fn((text: string) => {
      texts.push(text);
    }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, texts };
}

describe('Workstation animated screens', () => {
  it('types code progressively, verifies in terminal, and loops between snippets', () => {
    const start = computeIdeFrame(0.5, false);
    const mid = computeIdeFrame(2.5, false);
    expect(start.snippetIndex).toBe(0);
    expect(start.phase).toBe('typing');
    expect(mid.visibleChars).toBeGreaterThan(start.visibleChars);

    const firstTypeTime = IDE_SNIPPETS[0].totalChars / 40;
    const running = computeIdeFrame(firstTypeTime + 0.4, false);
    expect(running.phase).toBe('running');
    expect(running.visibleChars).toBe(IDE_SNIPPETS[0].totalChars);

    const verified = computeIdeFrame(firstTypeTime + 1.5, false);
    expect(verified.phase).toBe('verified');

    const secondTab = computeIdeFrame(firstTypeTime + 5.0, false);
    expect(secondTab.snippetIndex).toBe(1);
    expect(secondTab.phase).toBe('typing');

    const reduced = computeIdeFrame(1.2, true);
    expect(reduced.snippetIndex).toBe(0);
    expect(reduced.visibleChars).toBe(IDE_SNIPPETS[0].totalChars);
    expect(reduced.phase).toBe('verified');
    expect(reduced.cursorOn).toBe(false);
  });

  it('cycles through all four pipeline stages and bounds throughput sparkline bars', () => {
    const stages = new Set([0.2, 2.0, 3.6, 5.4].map((t) => computeFlowFrame(t, false).activeStage));
    expect(stages).toEqual(new Set([0, 1, 2, 3]));

    const nextCycle = computeFlowFrame(7.0, false);
    expect(nextCycle.runNumber).toBe(409);
    for (const bar of nextCycle.throughputBars) {
      expect(bar).toBeGreaterThanOrEqual(0.18);
      expect(bar).toBeLessThanOrEqual(0.96);
    }

    const reduced = computeFlowFrame(4.2, true);
    expect(reduced.activeStage).toBe(2);
    expect(reduced.runNumber).toBe(408);
  });

  it('renders both IDE and workflow canvases without errors', () => {
    const ide = createMockCanvasContext();
    drawIdeScreen(ide.ctx, 1.5, false);
    expect(ide.texts).toContain('PORTFOLIO / SRC');
    expect(ide.texts).toContain('pipeline_parity.py');
    expect(ide.texts).toContain('SceneCanvas.tsx');

    const flow = createMockCanvasContext();
    drawFlowScreen(flow.ctx, 2.1, false);
    expect(flow.texts).toContain('Airflow DAG + Polars Parity Pipeline');
    expect(flow.texts).toContain('01 EXTRACT');
    expect(flow.texts).toContain('04 EXPOSE');
  });

  it('keeps the previous IDE texture until a visible detail changes', () => {
    const { ctx, texts } = createMockCanvasContext();
    const typingTime = IDE_SNIPPETS[0].totalChars / 40;
    const verifiedTime = Math.ceil((typingTime + 1.3) * 2) / 2 + 0.05;
    const first = drawIdeScreen(ctx, verifiedTime, false);
    const writes = texts.length;
    expect(first.phase).toBe('verified');
    expect(drawIdeScreen(ctx, verifiedTime + 0.1, false, first)).toBe(first);
    expect(texts).toHaveLength(writes);
    expect(drawIdeScreen(ctx, verifiedTime + 0.5, false, first)).not.toBe(first);
    expect(texts.length).toBeGreaterThan(writes);
  });
});

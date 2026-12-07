export const IDE_WIDTH = 1024;
export const IDE_HEIGHT = 512;
export const FLOW_WIDTH = 768;
export const FLOW_HEIGHT = 384;

const PALETTE = {
  bg: '#161513',
  surface: '#1E1D1A',
  rowActive: '#23211D',
  border: '#34312B',
  copper: '#EB8647',
  copperSoft: 'rgba(235, 134, 71, 0.22)',
  sage: '#5CB88D',
  sageSoft: 'rgba(92, 184, 141, 0.2)',
  ink: '#F3EFE6',
  secondary: '#B5AFA4',
  muted: '#726D64',
} as const;

interface CodeToken {
  text: string;
  color: string;
}

interface IdeSnippet {
  file: string;
  sidebarIndex: number;
  command: string;
  verifiedText: string;
  lines: { num: string; tokens: CodeToken[] }[];
  totalChars: number;
}

const SIDEBAR_FILES = [
  { name: 'pipeline_parity.py', color: PALETTE.secondary },
  { name: 'airflow_dags.py', color: PALETTE.secondary },
  { name: 'SceneCanvas.tsx', color: PALETTE.secondary },
  { name: 'CameraRig.tsx', color: PALETTE.secondary },
  { name: 'blueprintGrid.frag', color: PALETTE.sage },
] as const;

function makeSnippet(
  file: string,
  sidebarIndex: number,
  command: string,
  verifiedText: string,
  lines: { num: string; tokens: CodeToken[] }[],
): IdeSnippet {
  let totalChars = 0;
  for (const line of lines) {
    for (const token of line.tokens) totalChars += token.text.length;
    totalChars += 1;
  }
  return { file, sidebarIndex, command, verifiedText, lines, totalChars };
}

export const IDE_SNIPPETS: readonly IdeSnippet[] = [
  makeSnippet(
    'pipeline_parity.py',
    0,
    '$ pytest tests/parity_audit.py -q',
    'Parity audit verified · 128,400 rows · 0 drift',
    [
      {
        num: '01',
        tokens: [
          { text: 'import ', color: PALETTE.copper },
          { text: 'polars ', color: PALETTE.ink },
          { text: 'as ', color: PALETTE.copper },
          { text: 'pl', color: PALETTE.ink },
        ],
      },
      {
        num: '02',
        tokens: [
          { text: 'from ', color: PALETTE.copper },
          { text: 'airflow.decorators ', color: PALETTE.ink },
          { text: 'import ', color: PALETTE.copper },
          { text: 'task', color: PALETTE.ink },
        ],
      },
      { num: '03', tokens: [] },
      {
        num: '04',
        tokens: [
          { text: '@task', color: PALETTE.sage },
          { text: '(retries=', color: PALETTE.secondary },
          { text: '2', color: PALETTE.copper },
          { text: ')', color: PALETTE.secondary },
        ],
      },
      {
        num: '05',
        tokens: [
          { text: 'def ', color: PALETTE.copper },
          { text: 'verify_batch_parity', color: PALETTE.ink },
          { text: '(uri: ', color: PALETTE.secondary },
          { text: 'str', color: PALETTE.sage },
          { text: '):', color: PALETTE.secondary },
        ],
      },
      {
        num: '06',
        tokens: [
          { text: '  df = pl.', color: PALETTE.secondary },
          { text: 'scan_parquet', color: PALETTE.ink },
          { text: '(uri)', color: PALETTE.secondary },
        ],
      },
      {
        num: '07',
        tokens: [
          { text: '  audit = df.group_by(', color: PALETTE.secondary },
          { text: '"tenant_id"', color: PALETTE.sage },
          { text: ').agg([', color: PALETTE.secondary },
        ],
      },
      {
        num: '08',
        tokens: [
          { text: '    pl.len().alias(', color: PALETTE.secondary },
          { text: '"row_count"', color: PALETTE.sage },
          { text: '),', color: PALETTE.secondary },
        ],
      },
      {
        num: '09',
        tokens: [
          { text: '    pl.col(', color: PALETTE.secondary },
          { text: '"checksum"', color: PALETTE.sage },
          { text: ').sum(),', color: PALETTE.secondary },
        ],
      },
      {
        num: '10',
        tokens: [{ text: '  ]).collect()', color: PALETTE.secondary }],
      },
      {
        num: '11',
        tokens: [
          { text: '  return ', color: PALETTE.copper },
          { text: 'audit.to_dicts()', color: PALETTE.ink },
        ],
      },
    ],
  ),
  makeSnippet(
    'SceneCanvas.tsx',
    2,
    '$ tsc -b --noEmit && vite build',
    'WebGL2 scene verified · 74 draw calls · 60 FPS',
    [
      {
        num: '01',
        tokens: [
          { text: 'import ', color: PALETTE.copper },
          { text: '{ Canvas } ', color: PALETTE.ink },
          { text: 'from ', color: PALETTE.copper },
          { text: '"@react-three/fiber"', color: PALETTE.sage },
          { text: ';', color: PALETTE.secondary },
        ],
      },
      {
        num: '02',
        tokens: [
          { text: 'import ', color: PALETTE.copper },
          { text: '{ StationsWorld } ', color: PALETTE.ink },
          { text: 'from ', color: PALETTE.copper },
          { text: '"./world"', color: PALETTE.sage },
          { text: ';', color: PALETTE.secondary },
        ],
      },
      { num: '03', tokens: [] },
      {
        num: '04',
        tokens: [
          { text: 'export function ', color: PALETTE.copper },
          { text: 'PortfolioStage', color: PALETTE.ink },
          { text: '() {', color: PALETTE.secondary },
        ],
      },
      {
        num: '05',
        tokens: [
          { text: '  return ', color: PALETTE.copper },
          { text: '(', color: PALETTE.secondary },
        ],
      },
      {
        num: '06',
        tokens: [
          { text: '    <', color: PALETTE.secondary },
          { text: 'Canvas ', color: PALETTE.copper },
          { text: 'dpr', color: PALETTE.sage },
          { text: '={[1, 2]} ', color: PALETTE.secondary },
          { text: 'shadows', color: PALETTE.sage },
          { text: '>', color: PALETTE.secondary },
        ],
      },
      {
        num: '07',
        tokens: [
          { text: '      <', color: PALETTE.secondary },
          { text: 'PortfolioStaging ', color: PALETTE.ink },
          { text: '/>', color: PALETTE.secondary },
        ],
      },
      {
        num: '08',
        tokens: [
          { text: '      <', color: PALETTE.secondary },
          { text: 'StationsWorld ', color: PALETTE.ink },
          { text: '/>', color: PALETTE.secondary },
        ],
      },
      {
        num: '09',
        tokens: [
          { text: '      <', color: PALETTE.secondary },
          { text: 'CameraRig ', color: PALETTE.ink },
          { text: 'damping', color: PALETTE.sage },
          { text: '={0.08} />', color: PALETTE.secondary },
        ],
      },
      {
        num: '10',
        tokens: [
          { text: '    </', color: PALETTE.secondary },
          { text: 'Canvas', color: PALETTE.copper },
          { text: '>', color: PALETTE.secondary },
        ],
      },
      {
        num: '11',
        tokens: [{ text: '  );', color: PALETTE.secondary }],
      },
    ],
  ),
];

const CHARS_PER_SECOND = 40;
const RUN_DURATION_S = 1.1;
const HOLD_DURATION_S = 3.2;
const IDE_DURATIONS = IDE_SNIPPETS.map(({ totalChars }) => totalChars / CHARS_PER_SECOND + RUN_DURATION_S + HOLD_DURATION_S);
const IDE_CYCLE = IDE_DURATIONS.reduce((total, duration) => total + duration, 0);
const TERMINAL_RAIL_WIDTH = 758;

export interface IdeFrameState {
  snippetIndex: number;
  visibleChars: number;
  totalChars: number;
  phase: 'typing' | 'running' | 'verified';
  runProgress: number;
  cursorOn: boolean;
}

export function computeIdeFrame(elapsedSeconds: number, reduced: boolean): IdeFrameState {
  if (reduced) {
    const first = IDE_SNIPPETS[0];
    return {
      snippetIndex: 0,
      visibleChars: first.totalChars,
      totalChars: first.totalChars,
      phase: 'verified',
      runProgress: 1,
      cursorOn: false,
    };
  }

  let t = ((elapsedSeconds % IDE_CYCLE) + IDE_CYCLE) % IDE_CYCLE;

  let snippetIndex = 0;
  for (let i = 0; i < IDE_DURATIONS.length; i++) {
    if (t < IDE_DURATIONS[i]) {
      snippetIndex = i;
      break;
    }
    t -= IDE_DURATIONS[i];
  }

  const snippet = IDE_SNIPPETS[snippetIndex];
  const typeDuration = snippet.totalChars / CHARS_PER_SECOND;

  if (t < typeDuration) {
    const visibleChars = Math.min(snippet.totalChars, Math.max(1, Math.floor(t * CHARS_PER_SECOND)));
    return {
      snippetIndex,
      visibleChars,
      totalChars: snippet.totalChars,
      phase: 'typing',
      runProgress: visibleChars / snippet.totalChars,
      cursorOn: true,
    };
  }

  const afterType = t - typeDuration;
  if (afterType < RUN_DURATION_S) {
    return {
      snippetIndex,
      visibleChars: snippet.totalChars,
      totalChars: snippet.totalChars,
      phase: 'running',
      runProgress: Math.min(1, afterType / RUN_DURATION_S),
      cursorOn: Math.floor(elapsedSeconds * 2.2) % 2 === 0,
    };
  }

  return {
    snippetIndex,
    visibleChars: snippet.totalChars,
    totalChars: snippet.totalChars,
    phase: 'verified',
    runProgress: 1,
    cursorOn: Math.floor(elapsedSeconds * 2) % 2 === 0,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawIdeScreen(
  ctx: CanvasRenderingContext2D,
  elapsedSeconds: number,
  reduced: boolean,
  previous?: IdeFrameState,
): IdeFrameState {
  const state = computeIdeFrame(elapsedSeconds, reduced);
  const progressWidth = Math.round(TERMINAL_RAIL_WIDTH * state.runProgress);
  if (
    previous &&
    previous.snippetIndex === state.snippetIndex &&
    previous.visibleChars === state.visibleChars &&
    previous.phase === state.phase &&
    previous.cursorOn === state.cursorOn &&
    Math.round(TERMINAL_RAIL_WIDTH * previous.runProgress) === progressWidth
  ) {
    return previous;
  }
  const snippet = IDE_SNIPPETS[state.snippetIndex];

  // Canvas backdrop
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, IDE_WIDTH, IDE_HEIGHT);

  // Left file explorer sidebar
  ctx.fillStyle = PALETTE.surface;
  ctx.fillRect(0, 0, 210, IDE_HEIGHT);
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(210, 0);
  ctx.lineTo(210, IDE_HEIGHT);
  ctx.moveTo(210, 44);
  ctx.lineTo(IDE_WIDTH, 44);
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 13px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.secondary;
  ctx.fillText('PORTFOLIO / SRC', 22, 30);

  ctx.font = '400 13px "IBM Plex Mono", ui-monospace, monospace';
  SIDEBAR_FILES.forEach((entry, idx) => {
    const y = 80 + idx * 30;
    const isActive = idx === snippet.sidebarIndex;
    if (isActive) {
      ctx.fillStyle = PALETTE.rowActive;
      ctx.fillRect(0, y - 19, 209, 28);
      ctx.fillStyle = PALETTE.copper;
      ctx.fillRect(0, y - 19, 3, 28);
    }
    ctx.fillStyle = isActive ? PALETTE.copper : entry.color;
    ctx.fillText(entry.name, 22, y);
  });

  // Bottom sidebar live status pill
  ctx.fillStyle = PALETTE.bg;
  roundRectPath(ctx, 18, 434, 174, 52, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('BRANCH', 30, 454);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('develop · live', 30, 474);

  // Editor tabs
  const tabs = [
    { name: IDE_SNIPPETS[0].file, x: 210, w: 220, idx: 0 },
    { name: IDE_SNIPPETS[1].file, x: 430, w: 200, idx: 1 },
  ];
  for (const tab of tabs) {
    const active = tab.idx === state.snippetIndex;
    ctx.fillStyle = active ? PALETTE.bg : PALETTE.surface;
    ctx.fillRect(tab.x, 0, tab.w, 43);
    if (active) {
      ctx.fillStyle = PALETTE.copper;
      ctx.fillRect(tab.x, 41, tab.w, 3);
    }
    ctx.font = '500 13.5px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = active ? PALETTE.ink : PALETTE.secondary;
    ctx.fillText(tab.name, tab.x + 20, 27);
    if (active && state.phase === 'typing') {
      ctx.beginPath();
      ctx.arc(tab.x + tab.w - 18, 22, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.copper;
      ctx.fill();
    }
  }

  // Code lines typed progressively
  ctx.font = '400 16px "IBM Plex Mono", ui-monospace, monospace';
  let remaining = state.visibleChars;
  let caretX = 276;
  let caretY = 86;
  let activeLineIdx = snippet.lines.length - 1;

  for (let i = 0; i < snippet.lines.length; i++) {
    const line = snippet.lines[i];
    const lineLen = line.tokens.reduce((acc, tok) => acc + tok.text.length, 0) + 1;
    if (remaining <= lineLen) {
      activeLineIdx = i;
      break;
    }
    remaining -= lineLen;
  }

  remaining = state.visibleChars;
  for (let i = 0; i < snippet.lines.length; i++) {
    if (remaining <= 0) break;
    const line = snippet.lines[i];
    const baselineY = 86 + i * 31;

    if (i === activeLineIdx) {
      ctx.fillStyle = PALETTE.rowActive;
      ctx.fillRect(212, baselineY - 20, IDE_WIDTH - 212, 28);
    }

    ctx.fillStyle = i === activeLineIdx ? PALETTE.ink : PALETTE.muted;
    ctx.fillText(line.num, 236, baselineY);

    let x = 276;
    for (const token of line.tokens) {
      if (remaining <= 0) break;
      const slice = token.text.slice(0, remaining);
      remaining -= slice.length;
      if (slice.length > 0) {
        ctx.fillStyle = token.color;
        ctx.fillText(slice, x, baselineY);
        x += ctx.measureText(slice).width;
      }
    }

    if (i === activeLineIdx) {
      caretX = x + 2;
      caretY = baselineY;
    }

    if (remaining > 0) {
      remaining -= 1; // newline consumed
    }
  }

  if (state.cursorOn) {
    ctx.fillStyle = PALETTE.copper;
    ctx.fillRect(caretX, caretY - 15, 9, 19);
  }

  // Bottom integrated terminal bar
  ctx.fillStyle = PALETTE.surface;
  roundRectPath(ctx, 234, 434, 764, 52, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const verified = state.phase === 'verified';
  ctx.beginPath();
  ctx.arc(258, 460, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = verified ? PALETTE.sage : PALETTE.copper;
  ctx.fill();

  ctx.font = '500 14.5px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(verified ? snippet.verifiedText : snippet.command, 278, 465);

  // Subtle progress rail along bottom of terminal box
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(237, 481, TERMINAL_RAIL_WIDTH, 3);
  ctx.fillStyle = verified ? PALETTE.sage : PALETTE.copper;
  ctx.fillRect(237, 481, progressWidth, 3);

  return state;
}

const FLOW_STAGES = [
  { id: '01 EXTRACT', title: 'SQL Sources', note: 'Schema synced' },
  { id: '02 TRANSFORM', title: 'Polars Engine', note: 'Lazy columnar' },
  { id: '03 VALIDATE', title: 'Parity Audit', note: '0 drift rules' },
  { id: '04 EXPOSE', title: 'REST & 3D UI', note: 'Live telemetry' },
] as const;

const FLOW_CYCLE_S = 6.4;

export interface FlowFrameState {
  activeStage: number;
  stageProgress: number;
  packetT: number;
  runNumber: number;
  throughputBars: number[];
}

export function computeFlowFrame(elapsedSeconds: number, reduced: boolean): FlowFrameState {
  const barCount = 18;
  if (reduced) {
    return {
      activeStage: 2,
      stageProgress: 1,
      packetT: 0.5,
      runNumber: 408,
      throughputBars: Array.from({ length: barCount }, (_, i) => 0.45 + 0.35 * Math.sin(i * 0.65 + 0.8)),
    };
  }

  const cyclePos = (((elapsedSeconds % FLOW_CYCLE_S) + FLOW_CYCLE_S) % FLOW_CYCLE_S) / FLOW_CYCLE_S;
  const scaled = cyclePos * FLOW_STAGES.length;
  const activeStage = Math.min(FLOW_STAGES.length - 1, Math.floor(scaled));
  const stageProgress = scaled - activeStage;
  const runNumber = 408 + Math.floor(Math.max(0, elapsedSeconds) / FLOW_CYCLE_S);
  const throughputBars = Array.from({ length: barCount }, (_, i) => {
    const wave =
      0.52 +
      0.26 * Math.sin(elapsedSeconds * 2.4 - i * 0.48) +
      0.16 * Math.cos(elapsedSeconds * 1.3 + i * 0.85);
    return Math.max(0.18, Math.min(0.96, wave));
  });

  return {
    activeStage,
    stageProgress,
    packetT: stageProgress,
    runNumber,
    throughputBars,
  };
}

export function drawFlowScreen(
  ctx: CanvasRenderingContext2D,
  elapsedSeconds: number,
  reduced: boolean,
): FlowFrameState {
  const state = computeFlowFrame(elapsedSeconds, reduced);

  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, FLOW_WIDTH, FLOW_HEIGHT);

  // Outer card frame
  ctx.fillStyle = PALETTE.surface;
  roundRectPath(ctx, 20, 20, FLOW_WIDTH - 40, FLOW_HEIGHT - 40, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 12px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.copper;
  ctx.fillText('DATA & SYSTEMS · LIVE WORKFLOW', 42, 54);

  ctx.font = '600 20px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Airflow DAG + Polars Parity Pipeline', 42, 82);

  // Run badge on top right
  ctx.fillStyle = PALETTE.bg;
  roundRectPath(ctx, 598, 42, 128, 32, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(614, 58, 4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sage;
  ctx.fill();
  ctx.font = '500 12px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`RUN #${state.runNumber}`, 626, 62);

  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(42, 98);
  ctx.lineTo(FLOW_WIDTH - 42, 98);
  ctx.stroke();

  // Four pipeline stage cards + connectors
  const cardW = 148;
  const cardH = 104;
  const gap = 30;
  const startX = 42;
  const cardY = 124;

  for (let i = 0; i < FLOW_STAGES.length; i++) {
    const stage = FLOW_STAGES[i];
    const x = startX + i * (cardW + gap);
    const isActive = i === state.activeStage;
    const isDone = i < state.activeStage || reduced;

    // Connector line to next node
    if (i < FLOW_STAGES.length - 1) {
      const lineX1 = x + cardW;
      const lineX2 = lineX1 + gap;
      const lineY = cardY + cardH / 2;

      ctx.strokeStyle = isDone ? PALETTE.sage : isActive ? PALETTE.copper : PALETTE.border;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lineX1, lineY);
      ctx.lineTo(lineX2, lineY);
      ctx.stroke();

      // Traveling data packet on active connector
      if (!reduced && isActive) {
        const px = lineX1 + (lineX2 - lineX1) * state.packetT;
        ctx.beginPath();
        ctx.arc(px, lineY, 7, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.copperSoft;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, lineY, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.copper;
        ctx.fill();
      }
    }

    // Stage box
    ctx.fillStyle = isActive ? PALETTE.rowActive : PALETTE.bg;
    roundRectPath(ctx, x, cardY, cardW, cardH, 6);
    ctx.fill();
    ctx.strokeStyle = isActive ? PALETTE.copper : isDone ? PALETTE.sage : PALETTE.muted;
    ctx.lineWidth = isActive ? 2.2 : 1.5;
    ctx.stroke();

    // Subtle top progress bar on the currently executing stage
    if (isActive && !reduced) {
      ctx.fillStyle = PALETTE.copper;
      ctx.fillRect(x + 6, cardY + 2, Math.max(8, (cardW - 12) * state.stageProgress), 2.5);
    }

    ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = isActive ? PALETTE.copper : isDone ? PALETTE.sage : PALETTE.secondary;
    ctx.fillText(stage.id, x + 14, cardY + 30);

    ctx.font = '600 15px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(stage.title, x + 14, cardY + 58);

    ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = isActive ? PALETTE.ink : isDone ? PALETTE.sage : PALETTE.secondary;
    ctx.fillText(isActive && !reduced ? 'Streaming...' : stage.note, x + 14, cardY + 84);
  }

  // Bottom telemetry deck with animated sparkline bars
  ctx.fillStyle = PALETTE.bg;
  roundRectPath(ctx, 42, 254, FLOW_WIDTH - 84, 88, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '600 13.5px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Schema Governance & Batch Throughput', 60, 284);

  ctx.font = '400 12px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = PALETTE.secondary;
  ctx.fillText('Python · Airflow · Polars · SQL / NoSQL · FastAPI', 60, 310);

  ctx.fillStyle = PALETTE.sage;
  ctx.fillText('STATUS: HEALTHY · 0 DRIFT', 60, 330);

  // Sparkline bars on bottom-right
  const barsX = 486;
  const barsBaseY = 328;
  const barW = 8;
  const barGap = 4;
  const maxBarH = 54;
  state.throughputBars.forEach((h, i) => {
    const px = barsX + i * (barW + barGap);
    const barH = Math.round(h * maxBarH);
    const highlight = i === state.throughputBars.length - 1 || (!reduced && i === Math.floor(state.stageProgress * state.throughputBars.length));
    ctx.fillStyle = highlight ? PALETTE.copper : i % 3 === 0 ? PALETTE.sage : PALETTE.border;
    ctx.fillRect(px, barsBaseY - barH, barW, barH);
  });

  return state;
}

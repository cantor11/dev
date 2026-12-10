import type { InteractiveNodeId } from '@/data/portfolioData';

const COLS = 64;
const ROWS = 22;
const STRIDE = COLS + 1;
const TAU = 2 * Math.PI;
const RAMP = '.:-=+*#%@';
type Point = readonly [x: number, y: number];
type Scene = { seconds: number; poster: number; draw: (grid: Grid, t: number, es: boolean) => void };

class Grid {
  private readonly cells = new Uint8Array(STRIDE * ROWS - 1);

  reset() {
    this.cells.fill(32);
    for (let row = 1; row < ROWS; row++) this.cells[row * STRIDE - 1] = 10;
  }

  put(x: number, y: number, char: string) {
    if (x >= 0 && x < COLS && y >= 0 && y < ROWS) this.cells[y * STRIDE + x] = char.charCodeAt(0);
  }

  text(x: number, y: number, text: string) {
    if (y < 0 || y >= ROWS) return;
    for (let i = Math.max(0, -x); i < text.length && x + i < COLS; i++) {
      this.cells[y * STRIDE + x + i] = text.charCodeAt(i);
    }
  }

  center(x: number, y: number, text: string) {
    this.text(x - Math.floor(text.length / 2), y, text);
  }

  line(x1: number, y1: number, x2: number, y2: number, ink: string) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++) {
      this.put(Math.round(x1 + (x2 - x1) * i / steps), Math.round(y1 + (y2 - y1) * i / steps), ink);
    }
  }

  box(x: number, y: number, width: number, height: number) {
    const edge = '+' + '-'.repeat(width - 2) + '+';
    const body = '|' + ' '.repeat(width - 2) + '|';
    this.text(x, y, edge);
    for (let row = 1; row < height - 1; row++) this.text(x, y + row, body);
    this.text(x, y + height - 1, edge);
  }

  toString() {
    return String.fromCharCode(...this.cells);
  }
}

function wrap(t: number) {
  return t - Math.floor(t);
}

function flow(grid: Grid, points: readonly Point[], phase: number, packets = 1) {
  // Leave the route underneath each packet, including around corners.
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    distance += Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    grid.line(x1, y1, x2, y2, x1 === x2 ? ':' : '.');
  }

  let start = 0;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const length = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let p = 0; p < packets; p++) {
      for (let tail = 3; tail >= 0; tail--) {
        const position = wrap(phase + p / packets - tail / distance) * distance - start;
        if (position < 0 || position >= length) continue;
        grid.put(
          Math.round(x1 + (x2 - x1) * position / length),
          Math.round(y1 + (y2 - y1) * position / length),
          '@*+:'.charAt(tail),
        );
      }
    }
    start += length;
  }
}

function meter(grid: Grid, x: number, y: number, width: number, level: number) {
  const filled = Math.round(width * level);
  grid.text(x, y, '[' + '='.repeat(filled) + '.'.repeat(width - filled) + ']');
}

function wave(grid: Grid, x: number, y: number, width: number, height: number, phase: number) {
  grid.line(x, y + Math.floor(height / 2), x + width - 1, y + Math.floor(height / 2), '.');
  for (let col = 0; col < width; col++) {
    const a = col * 0.39 - phase;
    const row = Math.round((height - 1) * (0.5 + Math.sin(a) * 0.31 + Math.sin(2 * a + phase) * 0.10));
    grid.put(x + col, y + row, col % 4 === 0 ? '*' : '+');
  }
}

function focusLabel(grid: Grid, x: number, y: number, label: string, selected: boolean) {
  grid.center(x, y, selected ? '[ ' + label + ' ]' : label);
}

const SOURCE_LINES = [
  'import { build } from "./studio"',
  '',
  'const source = await read()',
  'const data = validate(source)',
  '',
  'for (const row of data) {',
  '  collect(row.timestamp)',
  '  index(row.features)',
  '}',
  '',
  'render(await build(data))',
];

function workstation(grid: Grid, t: number, es: boolean) {
  const travel = t * SOURCE_LINES.length;
  const line = Math.floor(travel);
  const cursor = Math.floor(wrap(travel) * 33);
  grid.box(2, 2, 40, 14);
  grid.text(4, 3, 'junior@studio  /  workspace');
  grid.line(3, 4, 40, 4, '-');
  for (let row = 0; row < 9; row++) {
    const index = (row + line) % SOURCE_LINES.length;
    const source = SOURCE_LINES[index];
    grid.text(4, row + 5, String(index + 1).padStart(2, '0') + ' ');
    grid.text(7, row + 5, row === 8 ? source.slice(0, cursor) + '_' : source);
  }

  grid.box(44, 2, 18, 14);
  grid.center(53, 3, es ? 'TELEMETRIA' : 'TELEMETRY');
  wave(grid, 46, 5, 14, 5, t * TAU * 2);
  grid.text(46, 11, 'CPU');
  meter(grid, 50, 11, 8, 0.55 + 0.35 * Math.sin(t * 2 * TAU));
  grid.text(46, 13, 'IO ');
  meter(grid, 50, 13, 8, 0.53 + 0.37 * Math.cos(t * 3 * TAU));

  grid.center(22, 16, '||');
  grid.center(22, 17, '/____________\\');
  grid.center(22, 18, '/__][_][_][_][_][_]__\\');
  grid.center(22, 19, '/_][_][_][_][_][_][_]_\\');
  grid.center(22, 20, '/________________________\\');
  grid.center(53, 19, 'Python / TS');
}

const DAG_PATHS: readonly (readonly Point[])[] = [
  [[31, 4], [31, 6], [12, 6], [12, 8]],
  [[31, 4], [31, 6], [50, 6], [50, 8]],
  [[12, 12], [12, 14], [31, 14], [31, 16]],
  [[50, 12], [50, 14], [31, 14], [31, 16]],
  [[42, 18], [47, 18]],
];

function orchestration(grid: Grid, t: number, es: boolean) {
  DAG_PATHS.forEach((path, index) => flow(grid, path, t * 2 + index * 0.14, index < 4 ? 2 : 1));
  grid.box(20, 0, 23, 5);
  grid.center(31, 1, 'AIRFLOW DAG');
  meter(grid, 23, 3, 15, 0.43 + 0.38 * Math.sin(t * TAU * 2));
  grid.box(3, 8, 19, 5);
  grid.center(12, 9, 'SQL');
  meter(grid, 6, 11, 11, 0.5 + 0.36 * Math.sin(t * TAU * 2 - 0.72));
  grid.box(41, 8, 19, 5);
  grid.center(50, 9, 'NoSQL');
  meter(grid, 44, 11, 11, 0.53 + 0.34 * Math.sin(t * TAU * 2 - 1.5));
  grid.box(20, 16, 23, 5);
  grid.center(31, 17, 'Polars');
  grid.center(31, 19, es ? 'validar + modelar' : 'validate + model');
  grid.box(47, 16, 16, 5);
  grid.center(55, 18, 'Streamlit');
  grid.text(2, 19, 'ETL / Python');
}

const ORDER_REQUEST: readonly Point[] = [[23, 5], [33, 5], [33, 9], [42, 9]];
const ORDER_RESPONSE: readonly Point[] = [[42, 13], [33, 13], [33, 17], [23, 17]];

function mobileOrder(grid: Grid, t: number, es: boolean) {
  const stage = Math.floor(t * 3);
  const stages = es ? ['CAPTURA', 'REVISION', 'REGISTRO'] : ['CAPTURE', 'REVIEW', 'SAVE'];
  flow(grid, ORDER_REQUEST, t * 3, 2);
  flow(grid, ORDER_RESPONSE, t * 3 - 0.46, 2);
  grid.box(2, 0, 22, 22);
  grid.center(13, 1, '---');
  grid.line(3, 2, 22, 2, '-');
  grid.center(13, 4, es ? 'PEDIDO' : 'ORDER');
  for (let i = 0; i < stages.length; i++) {
    focusLabel(grid, 13, 7 + i * 3, stages[i], i === stage);
  }
  meter(grid, 5, 17, 14, wrap(t * 3));
  grid.line(3, 19, 22, 19, '-');
  grid.center(13, 20, 'o');
  grid.center(33, 3, 'POST');
  grid.center(33, 19, 'ACK');
  grid.box(42, 6, 20, 11);
  grid.center(52, 8, 'REST API');
  grid.line(44, 10, 59, 10, '-');
  grid.center(52, 12, es ? 'sesion activa' : 'active session');
  grid.center(52, 14, es ? 'flujo de ejemplo' : 'example flow');
}

function layer(grid: Grid, x: number, y: number, label: string, phase: number) {
  grid.text(x + 3, y - 1, '.' + '-'.repeat(32) + '.');
  grid.put(x + 2, y, '/');
  grid.put(x + 36, y, '/');
  grid.box(x, y + 1, 36, 3);
  grid.text(x + 2, y + 2, label);
  meter(grid, x + 20, y + 2, 12, 0.5 + 0.38 * Math.sin(phase));
  grid.text(x + 36, y + 2, ':/');
}

function engineering(grid: Grid, t: number, es: boolean) {
  const phase = t * TAU;
  const spread = 3.4 + 0.65 * (1 - Math.cos(phase));
  const y0 = 9.5 - 1.5 * spread;
  const names = es ? ['01  SOFTWARE', '02  DATOS', '03  IA', '04  NUBE'] : ['01  SOFTWARE', '02  DATA', '03  AI', '04  CLOUD'];
  flow(grid, [[9, 2], [9, 19], [54, 19], [54, 2]], t, 3);
  for (let i = 0; i < names.length; i++) {
    const x = 12 + Math.round(2.6 * Math.sin(phase + i * 0.85));
    const y = Math.round(y0 + i * spread);
    grid.line(10, y + 2, x - 1, y + 2, '.');
    grid.line(x + 37, y + 2, 53, y + 2, '.');
    layer(grid, x, y, names[i], phase * 2 + i);
  }
  grid.center(32, 21, es ? 'CAPAS DE INGENIERIA' : 'ENGINEERING LAYERS');
}

const EDUCATION_YEARS = ['2021', '2022', '2023', '2024', '2025', '2026'];
const EDUCATION_RIVETS = [1, 1, 2, 1, 1, 4];
const EDUCATION_TOPICS = [
  ['UTP', 'PROGRAMACION', 'PROGRAMMING'],
  ['Correlation One', 'ANALITICA DE DATOS', 'DATA ANALYTICS'],
  ['JavaScript / Mobile', 'DESARROLLO', 'DEVELOPMENT'],
  ['Univalle / GCP', 'FUNDAMENTOS DE NUBE', 'CLOUD FOUNDATIONS'],
  ['AWS Academy', 'INGENIERIA DE DATOS', 'DATA ENGINEERING'],
  ['Univalle / SIC / DataCamp', 'INGENIERIA, DATOS E IA', 'ENGINEERING, DATA & AI'],
];

function education(grid: Grid, t: number, es: boolean) {
  const active = Math.floor(t * EDUCATION_YEARS.length);
  const [issuer, spanish, english] = EDUCATION_TOPICS[active];
  const currentX = 6 + active * 10;
  for (let i = 0; i < EDUCATION_YEARS.length; i++) {
    const x = 6 + i * 10;
    focusLabel(grid, x, 2, EDUCATION_YEARS[i], i === active);
    grid.center(x, 4, (i === active ? '*' : 'o').repeat(EDUCATION_RIVETS[i]));
  }
  flow(grid, [[5, 6], [57, 6]], t, 2);
  grid.line(currentX, 7, currentX, 9, ':');
  grid.box(6, 10, 52, 11);
  grid.center(32, 11, '/--------------------------\\');
  grid.center(32, 13, es ? spanish : english);
  grid.center(32, 15, issuer);
  grid.center(32, 17, '-----  ' + EDUCATION_YEARS[active] + '  -----');
  meter(grid, 22, 19, 18, wrap(t * EDUCATION_YEARS.length));
}

function mesh(grid: Grid, t: number) {
  const yaw = t * TAU + 0.52;
  const pitch = 0.44 + 0.21 * Math.sin(t * TAU);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const distance = 4.9;
  const origin = [distance * cp * sy, distance * sp, distance * cp * cy];
  const ray = [0, 0, 0];
  const light = [-0.4 * cy + (0.6 * sp + 0.72 * cp) * sy,
    -0.6 * cp + 0.72 * sp, 0.4 * sy + (0.6 * sp + 0.72 * cp) * cy];
  const scan = Math.round(wrap(t * 2) * 18);

  for (let row = 0; row < 18; row++) {
    const dy = (row - 8.5) / 5.7;
    const projectedZ = -dy * sp - distance * cp;
    ray[1] = dy * cp - distance * sp;
    for (let col = 11; col < 53; col++) {
      const dx = (col - 31.5) / 12;
      ray[0] = dx * cy + projectedZ * sy;
      ray[2] = -dx * sy + projectedZ * cy;
      // Intersect the ray with the six faces in cube coordinates.
      let entry = 0;
      let exit = Infinity;
      let face = 0;
      for (let axis = 0; axis < 3; axis++) {
        const from = origin[axis];
        const direction = ray[axis] || 1e-8;
        const lo = (-1 - from) / direction;
        const hi = (1 - from) / direction;
        const near = Math.min(lo, hi);
        if (near > entry) {
          entry = near;
          face = axis;
        }
        exit = Math.min(exit, Math.max(lo, hi));
      }
      if (entry > exit) continue;
      const u = (face + 1) % 3;
      const v = (face + 2) % 3;
      const a = Math.abs(origin[u] + entry * ray[u]);
      const b = Math.abs(origin[v] + entry * ray[v]);
      const rim = a > 0.91 || b > 0.91;
      const seam = Math.abs(a - 1 / 3) < 0.052 || Math.abs(b - 1 / 3) < 0.052;
      const shade = Math.round(2 + Math.max(0, -Math.sign(ray[face]) * light[face]) * 5);
      const ink = row === scan ? 8 : rim ? Math.min(8, shade + 1) : seam ? 0 : shade;
      grid.put(col, row, RAMP[ink]);
    }
  }
}

function webgl(grid: Grid, t: number) {
  grid.text(2, 2, '+ Y');
  grid.text(55, 2, 'Z +');
  grid.text(2, 15, '+ X');
  grid.text(55, 15, 'O +');
  grid.line(4, 18, 59, 18, '.');
  mesh(grid, t);
  grid.center(32, 20, '[ GLB ] ---- [ DRACO ] ---- [ WebGL ]');
}

const INGEST_LINK: readonly Point[] = [[18, 9], [23, 9]];
const SERVE_LINK: readonly Point[] = [[41, 9], [47, 9]];
const DATA_FLOW: readonly Point[] = [[10, 15], [10, 18], [55, 18], [55, 15]];

function projectPipeline(grid: Grid, t: number, es: boolean) {
  flow(grid, INGEST_LINK, t * 3);
  flow(grid, SERVE_LINK, t * 3 - 0.44);
  flow(grid, DATA_FLOW, t * 2 + 0.33, 3);
  grid.box(2, 3, 17, 13);
  grid.center(10, 5, es ? 'INGESTA' : 'INGEST');
  grid.center(10, 7, '.---------.');
  for (let row = 0; row < 5; row++) {
    const offset = Math.round((Math.sin(6 * TAU * t + row * 0.8) + 1) * 3);
    grid.text(5, 8 + row, '|');
    grid.text(6 + offset, 8 + row, row % 2 ? '+o' : '01');
    grid.text(15, 8 + row, '|');
  }
  grid.center(10, 13, '\'---------\'');

  grid.box(23, 1, 19, 15);
  grid.center(32, 3, es ? 'TRANSFORMACION' : 'TRANSFORM');
  grid.center(32, 5, '<= ENCODE =>');
  wave(grid, 25, 7, 15, 6, t * TAU * 3);
  meter(grid, 26, 14, 11, 0.55 + 0.35 * Math.sin(t * TAU * 2));

  grid.box(47, 3, 15, 13);
  grid.center(54, 5, es ? 'ENTREGA' : 'SERVE');
  for (let col = 0; col < 5; col++) {
    const height = Math.round(1 + (1 + Math.sin(t * TAU * 2 + col * 0.9)) * 2.3);
    grid.line(50 + col * 2, 13, 50 + col * 2, 14 - height, '#');
  }
  grid.line(49, 14, 59, 14, '_');
  grid.center(32, 20, 'SQL  /  Python  /  ML');
}

const ENVELOPE = [
  '+--------------------+',
  '|\\                  /|',
  '| \\                / |',
  '|  \\______________/  |',
  '|  /              \\  |',
  '| /                \\ |',
  '+--------------------+',
];

function contact(grid: Grid, t: number, es: boolean) {
  const angle = t * TAU;
  const x = 32 + Math.cos(angle) * 19;
  const y = 8.4 + Math.sin(angle) * 4.4;
  for (let i = 0; i < 80; i++) {
    const a = i * TAU / 80;
    grid.put(Math.round(32 + Math.cos(a) * 23), Math.round(9 + Math.sin(a) * 5.8), '.');
  }
  for (let trail = 28; trail > 0; trail--) {
    const a = angle - trail * 0.065;
    const tx = Math.round(32 + Math.cos(a) * 21);
    const ty = Math.round(9 + Math.sin(a) * 5.4);
    grid.put(tx, ty, trail > 18 ? '.' : trail > 11 ? ':' : trail > 5 ? '+' : '*');
    grid.put(tx, ty + 1, trail > 16 ? '.' : ':');
  }
  flow(grid, [[11, 17], [11, 9], [8, 9]], t * 2, 2);
  flow(grid, [[55, 9], [53, 9], [53, 17]], t * 2 + 0.55, 2);
  grid.box(2, 17, 18, 4);
  grid.center(11, 18, 'WEB');
  grid.box(44, 17, 18, 4);
  grid.center(53, 18, es ? 'CORREO' : 'EMAIL');
  for (let row = 0; row < ENVELOPE.length; row++) {
    grid.center(Math.round(x), Math.round(y) - 3 + row, ENVELOPE[row]);
  }
  grid.center(32, 0, es ? 'CANALES DE CONTACTO' : 'CONTACT CHANNELS');
  grid.center(32, 20, '<  relay  >');
}

const SCENES: Record<InteractiveNodeId, Scene> = {
  'workstation-hero': { seconds: 8, poster: 0.27, draw: workstation },
  'uplanner-rack': { seconds: 6.5, poster: 0.36, draw: orchestration },
  'gss-mobile': { seconds: 8, poster: 0.42, draw: mobileOrder },
  'skills-core': { seconds: 6, poster: 0.24, draw: engineering },
  'certifications-totem': { seconds: 12, poster: 0.89, draw: education },
  'projects-web3d': { seconds: 8, poster: 0.045, draw: webgl },
  'projects-data': { seconds: 7, poster: 0.28, draw: projectPipeline },
  'contact-terminal': { seconds: 6.5, poster: 0.45, draw: contact },
};

export function createAsciiScene(node: InteractiveNodeId, es: boolean) {
  const { seconds, poster, draw } = SCENES[node];
  const grid = new Grid();
  return {
    posterMs: poster * seconds * 1000,
    frame(elapsedMs: number) {
      grid.reset();
      draw(grid, wrap(elapsedMs / (seconds * 1000)), es);
      return grid.toString();
    },
  };
}

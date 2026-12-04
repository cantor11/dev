export const GAME_IDS = ['runner', 'mines', 'coil'] as const;
export type ArcadeGameId = typeof GAME_IDS[number];
export type Direction = 'up' | 'right' | 'down' | 'left';

export const GAME_COPY = {
  es: {
    runner: { name: 'Packet Runner', detail: 'Vuela entre puertas de datos' },
    mines: { name: 'Buscaminas', detail: 'Despeja el tablero de relés' },
    coil: { name: 'Cable Coil', detail: 'Alarga el cable sin cruzarlo' },
  },
  en: {
    runner: { name: 'Packet Runner', detail: 'Fly through the data gates' },
    mines: { name: 'Minesweeper', detail: 'Clear the relay board' },
    coil: { name: 'Cable Coil', detail: 'Grow the cable without crossing it' },
  },
} as const;

export const DIRECTION_KEYS: Readonly<Record<string, Direction | undefined>> = {
  arrowup: 'up', w: 'up',
  arrowright: 'right', d: 'right',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
};

export type ArcadeInput =
  | { kind: 'action' | 'flag' | 'restart' | 'pause' }
  | { kind: 'direction'; direction: Direction }
  | { kind: 'screen'; x: number; y: number; flag: boolean };

let pending: ArcadeInput[] = [];

export function queueArcadeInput(input: ArcadeInput): void {
  pending.push(input);
}

export function takeArcadeInputs(): ArcadeInput[] {
  const inputs = pending;
  if (inputs.length) pending = [];
  return inputs;
}

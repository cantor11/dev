export const GAME_IDS = ['runner', 'mines', 'relay'] as const;
export type ArcadeGameId = typeof GAME_IDS[number];
export type Direction = 'up' | 'right' | 'down' | 'left';

export const GAME_COPY = {
  es: {
    runner: { name: 'Packet Runner', detail: 'Vuela entre puertas de datos' },
    mines: { name: 'Buscaminas', detail: 'Despeja el tablero de relés' },
    relay: { name: 'Pulso de relés', detail: 'Acertar antes de que cambie la señal' },
  },
  en: {
    runner: { name: 'Packet Runner', detail: 'Fly through the data gates' },
    mines: { name: 'Minesweeper', detail: 'Clear the relay board' },
    relay: { name: 'Relay Rush', detail: 'Hit each relay before the signal shifts' },
  },
} as const;

export const DIRECTION_KEYS: Readonly<Record<string, Direction | undefined>> = {
  arrowup: 'up', w: 'up',
  arrowright: 'right', d: 'right',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
};

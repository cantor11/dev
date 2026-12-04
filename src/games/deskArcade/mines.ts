import { createLcg } from '@/utils/prng';
import { type Direction } from './games';

export const MINE_COLS = 8;
export const MINE_ROWS = 8;
export const MINE_COUNT = 10;
export const SAFE_TILES = MINE_COLS * MINE_ROWS - MINE_COUNT;

export interface MineTile {
  mine: boolean;
  neighbors: number;
  mark: 'hidden' | 'open' | 'flag';
}

export interface MinesState {
  phase: 'ready' | 'running' | 'over' | 'win';
  tiles: MineTile[];
  selected: number;
  seed: number;
}

export function createMines(seed: number): MinesState {
  return {
    phase: 'ready',
    tiles: Array.from({ length: MINE_COLS * MINE_ROWS }, (): MineTile => ({ mine: false, neighbors: 0, mark: 'hidden' })),
    selected: 0,
    seed,
  };
}

function neighborsOf(index: number): number[] {
  const x = index % MINE_COLS;
  const y = Math.floor(index / MINE_COLS);
  const neighbors: number[] = [];
  for (let row = Math.max(0, y - 1); row <= Math.min(y + 1, MINE_ROWS - 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(x + 1, MINE_COLS - 1); col++) {
      const neighbor = row * MINE_COLS + col;
      if (neighbor !== index) neighbors.push(neighbor);
    }
  }
  return neighbors;
}

function plantMines(tiles: MineTile[], first: number, seed: number): void {
  const protectedTiles = new Set([first, ...neighborsOf(first)]);
  const allowed = tiles.map((_, index) => index).filter((index) => !protectedTiles.has(index));
  const random = createLcg(seed);
  for (let i = 0; i < MINE_COUNT; i++) {
    const index = allowed.splice(Math.floor(random() * allowed.length), 1)[0];
    tiles[index].mine = true;
  }
  tiles.forEach((tile, index) => {
    tile.neighbors = neighborsOf(index).filter((neighbor) => tiles[neighbor].mine).length;
  });
}

export function moveMineCursor(state: MinesState, direction: Direction): MinesState {
  const x = state.selected % MINE_COLS;
  const y = Math.floor(state.selected / MINE_COLS);
  const col = Math.max(0, Math.min(MINE_COLS - 1, x + Number(direction === 'right') - Number(direction === 'left')));
  const row = Math.max(0, Math.min(MINE_ROWS - 1, y + Number(direction === 'down') - Number(direction === 'up')));
  return { ...state, selected: row * MINE_COLS + col };
}

export function playMine(state: MinesState, index: number, flag: boolean): MinesState {
  if (state.phase === 'over' || state.phase === 'win' || !state.tiles[index]) return state;
  const next = { ...state, selected: index };
  const tile = state.tiles[index];
  if (flag) {
    if (tile.mark === 'open') return next;
    const tiles = state.tiles.slice();
    tiles[index] = { ...tile, mark: tile.mark === 'flag' ? 'hidden' : 'flag' };
    return { ...next, tiles };
  }
  if (tile.mark !== 'hidden') return next;

  const tiles = state.tiles.map((entry) => ({ ...entry }));
  if (state.phase === 'ready') plantMines(tiles, index, state.seed);
  if (tiles[index].mine) {
    tiles[index].mark = 'open';
    return { ...next, phase: 'over', tiles };
  }

  // Opening an empty relay clears the surrounding cluster and its numbered rim.
  const pending = [index];
  while (pending.length) {
    const current = pending.pop()!;
    const neighbor = tiles[current];
    if (neighbor.mark !== 'hidden' || neighbor.mine) continue;
    neighbor.mark = 'open';
    if (neighbor.neighbors === 0) pending.push(...neighborsOf(current));
  }
  return { ...next, phase: tiles.every((entry) => entry.mine || entry.mark === 'open') ? 'win' : 'running', tiles };
}

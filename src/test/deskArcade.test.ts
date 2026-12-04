import { describe, expect, it } from 'vitest';
import { coilTickSeconds, COIL_COLS, createCoil, steerCoil, stepCoil } from '@/games/deskArcade/coil';
import { createMines, MINE_COLS, MINE_COUNT, moveMineCursor, playMine, SAFE_TILES } from '@/games/deskArcade/mines';

describe('Minesweeper', () => {
  it('plants the same board for the same seed and clears around the first reveal', () => {
    const first = MINE_COLS + 1;
    const game = playMine(createMines(29), first, false);
    expect(game).toEqual(playMine(createMines(29), first, false));
    expect(game.tiles.filter((tile) => tile.mine)).toHaveLength(MINE_COUNT);
    for (const index of [0, 1, 2, MINE_COLS, first, first + 1, MINE_COLS * 2, MINE_COLS * 2 + 1, MINE_COLS * 2 + 2]) {
      expect(game.tiles[index]).toMatchObject({ mine: false, mark: 'open' });
    }
  });

  it('preserves flags, bounds keyboard focus, and detects a loss and a cleared board', () => {
    const initial = createMines(3);
    const flagged = playMine(initial, 0, true);
    expect(playMine(flagged, 0, false)).toEqual(flagged);
    expect(moveMineCursor(initial, 'left').selected).toBe(0);
    expect(moveMineCursor(initial, 'down').selected).toBe(MINE_COLS);
    const game = playMine(flagged, 3, false);
    const mine = game.tiles.findIndex((tile) => tile.mine && tile.mark !== 'flag');
    expect(playMine(game, mine, false).phase).toBe('over');
    const unflagged = playMine(game, 0, true);
    const cleared = unflagged.tiles.reduce((state, tile, index) => tile.mine ? state : playMine(state, index, false), unflagged);
    expect(cleared.phase).toBe('win');
    expect(cleared.tiles.filter((tile) => tile.mark === 'open')).toHaveLength(SAFE_TILES);
  });
});

describe('Cable Coil', () => {
  it('rejects a reverse turn and grows and speeds up when collecting a charge', () => {
    const starting = createCoil(29);
    expect(steerCoil(starting, 'left')).toBe(starting);
    const game = steerCoil({ ...starting, charge: starting.body[0] + 1 }, 'right');
    const advanced = stepCoil(game);
    expect(advanced.body).toHaveLength(game.body.length + 1);
    expect(advanced.body).not.toContain(advanced.charge);
    expect(advanced.score).toBe(1);
    expect(coilTickSeconds(advanced.score)).toBeLessThan(coilTickSeconds(game.score));
  });

  it('ends at a boundary or on the cable, and permits moving into the tail as it vacates', () => {
    const base = { ...createCoil(7), phase: 'running', turn: 'left' } as const;
    expect(stepCoil({ ...base, body: [COIL_COLS, COIL_COLS + 1, COIL_COLS + 2] }).phase).toBe('over');
    const coiled = { ...base, body: [23, 44, 43, 22, 21] };
    expect(stepCoil(coiled).phase).toBe('over');
    expect(stepCoil({ ...coiled, charge: 0, body: [23, 44, 43, 22] }).body[0]).toBe(22);
  });
});

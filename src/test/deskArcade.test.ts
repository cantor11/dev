import { describe, expect, it } from 'vitest';
import { createMines, MINE_COLS, MINE_COUNT, moveMineCursor, playMine, SAFE_TILES } from '@/games/deskArcade/mines';
import { advanceRelay, createRelay, RELAY_COUNT, RELAY_LIVES, relayDuration } from '@/games/deskArcade/relay';

describe('Minesweeper', () => {
  it('plants the same board for the same seed and clears around the first reveal', () => {
    const first = MINE_COLS + 1;
    const game = playMine(createMines(29), first, false);
    expect(game.tiles).toHaveLength(64);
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

describe('Relay Rush', () => {
  it('changes slots after a hit and accelerates without placing a fault over the pulse', () => {
    const start = createRelay(29);
    const next = advanceRelay(start, start.signal);
    expect(next.score).toBe(1);
    expect(next.lives).toBe(RELAY_LIVES);
    expect(next.signal).not.toBe(start.signal);
    expect(next.signal).not.toBe(next.fault);
    expect(next.signal).toBeGreaterThanOrEqual(0);
    expect(next.signal).toBeLessThan(RELAY_COUNT);
    expect(relayDuration(next.score)).toBeLessThan(relayDuration(start.score));
  });

  it('uses fuses on timeouts and clicks on a faulty relay', () => {
    const start = createRelay(82);
    const missed = advanceRelay(start, null);
    const fault = advanceRelay(missed, missed.fault);
    expect(fault).toMatchObject({ lives: 1, score: 0, round: 2 });
    const over = advanceRelay(fault, null);
    expect(over.lives).toBe(0);
    expect(advanceRelay(over, over.signal)).toBe(over);
  });
});

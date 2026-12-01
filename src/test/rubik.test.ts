import { describe, expect, it } from 'vitest';
import {
  applyMove,
  createSolvedCube,
  isSolved,
  scramble,
  solutionFor,
} from '@/utils/rubik';

describe('Rubik cube model (background set piece)', () => {
  it('starts with 26 cubies in the solved state', () => {
    const cube = createSolvedCube();
    expect(cube).toHaveLength(26);
    expect(isSolved(cube)).toBe(true);
  });

  it('turns only the cubies of one layer and keeps them on the grid', () => {
    const turned = applyMove(createSolvedCube(), { axis: 'y', layer: 1, dir: 1 });
    expect(isSolved(turned)).toBe(false);
    const moved = turned.filter((c, i) => !c.position.equals(createSolvedCube()[i].position));
    expect(moved.length).toBe(8);
    expect(turned.every((c) => [c.position.x, c.position.y, c.position.z].every(Number.isInteger))).toBe(true);
  });

  it('solves itself when a scramble is followed by its inverse sequence', () => {
    const moves = scramble(20, 42);
    expect(moves).toHaveLength(20);
    expect(moves.every((m, i) => i === 0 || m.axis !== moves[i - 1].axis)).toBe(true);
    const scrambled = moves.reduce(applyMove, createSolvedCube());
    expect(isSolved(scrambled)).toBe(false);
    const solved = solutionFor(moves).reduce(applyMove, scrambled);
    expect(isSolved(solved)).toBe(true);
  });
});

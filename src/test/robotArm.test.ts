import { describe, expect, it } from 'vitest';
import { forwardKinematics, planStackTransfers, solveTwoLinkIK } from '@/utils/robotArm';

const UPPER = 1.9;
const FORE = 1.7;

describe('Background robot arm kinematics', () => {
  it('reaches every point inside its workspace (IK then FK round trip)', () => {
    const targets = [
      { reach: 2.4, height: -0.3 },
      { reach: 2.6, height: 0.9 },
      { reach: 1.2, height: 1.4 },
      { reach: 3.0, height: -1.2 },
    ];
    for (const target of targets) {
      const joints = solveTwoLinkIK(target.reach, target.height, UPPER, FORE);
      const reached = forwardKinematics(joints, UPPER, FORE);
      expect(reached.reach).toBeCloseTo(target.reach, 5);
      expect(reached.height).toBeCloseTo(target.height, 5);
      // Elbow-up solution: the elbow sits above the straight line to the wrist
      expect(joints.elbow).toBeGreaterThanOrEqual(0);
    }
  });

  it('clamps unreachable targets to the edge of the workspace without NaN', () => {
    const joints = solveTwoLinkIK(10, 0, UPPER, FORE);
    expect(Number.isFinite(joints.shoulder)).toBe(true);
    expect(joints.elbow).toBeLessThan(0.05);
    const reached = forwardKinematics(joints, UPPER, FORE);
    expect(reached.reach).toBeCloseTo(UPPER + FORE, 2);
  });

  it('plans a full stack transfer there and back', () => {
    const plan = planStackTransfers(3);
    expect(plan).toHaveLength(6);
    expect(plan.slice(0, 3).every(([from, to]) => from === 0 && to === 1)).toBe(true);
    expect(plan.slice(3).every(([from, to]) => from === 1 && to === 0)).toBe(true);
  });
});

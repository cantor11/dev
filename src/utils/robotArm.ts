/**
 * Planar two-link inverse kinematics for the background robot arm.
 *
 * In the turret frame the arm moves in the vertical plane: `reach` is the
 * horizontal distance from the shoulder and `height` the vertical offset.
 * `shoulder` is the upper-arm angle above the horizontal and `elbow` is the
 * bend between upper arm and forearm (0 = straight, positive = elbow up).
 */

export interface ArmJoints {
  shoulder: number;
  elbow: number;
}

export interface PlanarPoint {
  reach: number;
  height: number;
}

export function solveTwoLinkIK(reach: number, height: number, upper: number, fore: number): ArmJoints {
  const maxReach = upper + fore - 1e-4;
  const minReach = Math.abs(upper - fore) + 1e-4;
  let distance = Math.hypot(reach, height);
  let r = reach;
  let h = height;
  // Unreachable targets are projected onto the workspace boundary
  if (distance > maxReach || distance < minReach) {
    const clamped = Math.min(maxReach, Math.max(minReach, distance));
    const scale = distance > 0 ? clamped / distance : 0;
    r = distance > 0 ? reach * scale : clamped;
    h = height * scale;
    distance = clamped;
  }
  const cosElbow = (distance * distance - upper * upper - fore * fore) / (2 * upper * fore);
  const elbow = Math.acos(Math.min(1, Math.max(-1, cosElbow)));
  const shoulder = Math.atan2(h, r) + Math.atan2(fore * Math.sin(elbow), upper + fore * Math.cos(elbow));
  return { shoulder, elbow };
}

export function forwardKinematics(joints: ArmJoints, upper: number, fore: number): PlanarPoint {
  const foreAngle = joints.shoulder - joints.elbow;
  return {
    reach: upper * Math.cos(joints.shoulder) + fore * Math.cos(foreAngle),
    height: upper * Math.sin(joints.shoulder) + fore * Math.sin(foreAngle),
  };
}

/** Stack transfer plan: move every block from pad 0 to pad 1, then back. */
export function planStackTransfers(blocks: number): [0 | 1, 0 | 1][] {
  const plan: [0 | 1, 0 | 1][] = [];
  for (let i = 0; i < blocks; i++) plan.push([0, 1]);
  for (let i = 0; i < blocks; i++) plan.push([1, 0]);
  return plan;
}

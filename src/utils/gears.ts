/**
 * Spur gear meshing for the background gear train. Every gear shares the
 * same module, so the centre distance of a pair is module x (Na + Nb) / 2.
 * A tooth occupies [0, 0.7] of its angular step and is centred at 0.35.
 */

export const GEAR_MODULE = 0.3;
export const TOOTH_CENTER = 0.35;

export function pitchRadius(teeth: number, module = GEAR_MODULE): number {
  return (module * teeth) / 2;
}

export function centerDistance(teethA: number, teethB: number, module = GEAR_MODULE): number {
  return pitchRadius(teethA, module) + pitchRadius(teethB, module);
}

/**
 * Rotation of a driven gear that meshes with a driver turned by `driverAngle`.
 * `theta` is the direction from the driver's centre to the driven centre.
 * At the contact point a driver tooth always faces a driven gap, and the
 * driven gear turns the other way at the tooth ratio.
 */
export function drivenAngle(driverAngle: number, driverTeeth: number, drivenTeeth: number, theta: number): number {
  const ratio = driverTeeth / drivenTeeth;
  const drivenStep = (Math.PI * 2) / drivenTeeth;
  return theta * (1 + ratio) + Math.PI - (0.5 + 2 * TOOTH_CENTER) * drivenStep - ratio * driverAngle;
}

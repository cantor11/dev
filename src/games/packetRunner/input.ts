/**
 * Input bus between the DOM overlay (keys, taps) and the game loop running in
 * the R3F frame. A plain module avoids a React render per flap.
 */
let pendingFlaps = 0;

export function queueFlap(): void {
  pendingFlaps += 1;
}

/** Consumes every queued flap; several taps inside one frame count once. */
export function takeFlap(): boolean {
  const flap = pendingFlaps > 0;
  pendingFlaps = 0;
  return flap;
}

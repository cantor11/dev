/** Marks collapsed regions inert so they stay mounted for transitions without accepting focus. */
export function inertWhen(closed: boolean): Record<string, string> {
  return closed ? { inert: '' } : {};
}

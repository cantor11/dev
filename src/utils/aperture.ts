/**
 * Aperture reveal for the detail dialog: the card opens as a clip-path that
 * grows from the control that opened it (or from the point of the 3D click).
 */

export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

const POINTER_MEMORY_MS = 1200;
const POINTER_HALF = 14;

let lastPointer: { x: number; y: number; t: number } | null = null;

export function recordPointer(event: PointerEvent): void {
  lastPointer = { x: event.clientX, y: event.clientY, t: performance.now() };
}

/** Where the card should grow from: the focused trigger or a recent pointer press. */
export function apertureOrigin(trigger: Element | null, now = performance.now()): Box | null {
  if (
    trigger instanceof HTMLElement &&
    trigger !== document.body &&
    trigger.tagName !== 'CANVAS' &&
    !trigger.closest('dialog')
  ) {
    const rect = trigger.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return rect;
  }
  if (lastPointer && now - lastPointer.t < POINTER_MEMORY_MS) {
    const { x, y } = lastPointer;
    return { top: y - POINTER_HALF, left: x - POINTER_HALF, right: x + POINTER_HALF, bottom: y + POINTER_HALF };
  }
  return null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** CSS inset() that crops `box` down to `origin`, clamped so it stays inside the box. */
export function insetFrom(box: Box, origin: Box): string {
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  const top = clamp(origin.top - box.top, 0, height - 2);
  const left = clamp(origin.left - box.left, 0, width - 2);
  const bottom = clamp(box.bottom - origin.bottom, 0, height - top - 2);
  const right = clamp(box.right - origin.right, 0, width - left - 2);
  return `inset(${Math.round(top)}px ${Math.round(right)}px ${Math.round(bottom)}px ${Math.round(left)}px round 6px)`;
}

/**
 * Pure helpers for the GSS order drop (no Rapier import, so they are testable
 * and cheap): where a parcel spawns, which body a new order reuses, and the
 * resting slots used when motion is reduced.
 */

export const MAX_PARCELS = 12;
/** Parcel size in metres (x, y, z). */
export const PARCEL_SIZE: [number, number, number] = [0.2, 0.14, 0.17];
/** GSS diorama centre in the Experiencia station frame (plinth radius 1.52). */
export const GSS_CENTER: [number, number, number] = [2.15, 0, 0.35];
/** Tray (station frame of Experiencia): centre on the floor and inner size. */
export const TRAY = { center: [2.55, 0, 2.3] as [number, number, number], width: 1.0, depth: 0.7, floor: 0.06 };

export type Vec3 = [number, number, number];

/** Deterministic pseudo-random in [0, 1) for order n (stable across renders). */
export function orderRandom(n: number, salt = 0): number {
  const x = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Body index an order uses: the first twelve add bodies, later ones recycle the oldest. */
export function slotForOrder(order: number): number {
  return (order - 1) % MAX_PARCELS;
}

/** Drop point above the tray with a small random offset. */
export function dropPosition(order: number): Vec3 {
  const [cx, , cz] = TRAY.center;
  return [
    cx + (orderRandom(order, 1) - 0.5) * (TRAY.width - 0.35),
    1.45 + orderRandom(order, 2) * 0.4,
    cz + (orderRandom(order, 3) - 0.5) * (TRAY.depth - 0.3),
  ];
}

export function dropRotation(order: number): Vec3 {
  return [orderRandom(order, 4) * Math.PI, orderRandom(order, 5) * Math.PI, orderRandom(order, 6) * Math.PI];
}

/** Resting position inside the tray (reduced motion: parcels appear settled). */
export function restingPosition(slot: number): Vec3 {
  const [cx, , cz] = TRAY.center;
  const column = slot % 4;
  const row = Math.floor(slot / 4) % 2;
  const layer = Math.floor(slot / 8);
  return [
    cx - 0.36 + column * 0.24,
    TRAY.floor + PARCEL_SIZE[1] / 2 + layer * (PARCEL_SIZE[1] + 0.005),
    cz - 0.15 + row * 0.3,
  ];
}

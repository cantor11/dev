/**
 * Rapier and its WASM (about 770 KB gzip) live in their own chunk. The same
 * loader backs the lazy component and the prefetch fired when the visitor
 * points at or focuses "Registrar pedido", so the first click rarely waits.
 */
export const loadOrderDrop = () => import('@/pages/portfolio/world/gss/OrderDrop');

export function prefetchOrderDrop(): void {
  void loadOrderDrop().catch(() => {
    // A failed prefetch is retried by the real load, which has its own fallback
  });
}

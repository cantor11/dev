/**
 * Every view scrolls inside its own container (cover, classic page) or does not
 * scroll at all (3D). The document itself must stay at 0: browsers still scroll
 * an `overflow: hidden` root programmatically (fragment navigation,
 * scrollIntoView), and a stray offset hid the sticky header with no way to
 * scroll it back. Any such offset is undone as soon as it happens.
 */
export function lockDocumentScroll(): void {
  if (typeof window === 'undefined') return;
  const reset = () => {
    const root = document.scrollingElement;
    if (root && (root.scrollTop !== 0 || root.scrollLeft !== 0)) root.scrollTo(0, 0);
  };
  window.addEventListener('scroll', reset, { passive: true });
}

/**
 * Scrolls `target` into view inside `container` only (never its ancestors),
 * honouring the container's scroll-padding, then moves focus to it so keyboard
 * and screen reader users land where the eye does.
 */
export function scrollWithin(container: HTMLElement, target: HTMLElement, smooth: boolean): void {
  const padding = parseFloat(getComputedStyle(container).scrollPaddingBlockStart) || 0;
  const top =
    target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - padding;
  container.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
  if (!target.matches('a, button, input, textarea, select, [tabindex]')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

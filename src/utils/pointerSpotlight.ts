/**
 * Pointer spotlight for secondary controls: one delegated listener writes the
 * pointer position into --mx / --my of the `.studio-control` under the mouse,
 * and the CSS draws a soft accent light there on hover. Mouse only, so taps
 * on touch screens never leave a stale highlight.
 */
let installed = false;

export function installPointerSpotlight(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.studio-control') : null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`);
      target.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`);
    },
    { passive: true },
  );
}

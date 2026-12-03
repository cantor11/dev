/** The explicit copy button writes through the Clipboard API on a user gesture. */
export function installContentProtection() {
  const prevent = (event: Event) => event.preventDefault();
  for (const type of ['copy', 'cut', 'dragstart']) {
    document.addEventListener(type, prevent);
  }
  document.addEventListener('paste', (event) => {
    const isEditable = (node: EventTarget | null) =>
      node instanceof HTMLElement && (node.matches('input, textarea') || node.isContentEditable);
    // Some clipboard events are retargeted to the document while the field retains focus.
    if (!event.composedPath().some(isEditable) && !isEditable(document.activeElement)) {
      event.preventDefault();
    }
  });
}

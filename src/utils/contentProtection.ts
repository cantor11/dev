/** The explicit copy button writes through the Clipboard API on a user gesture. */
export function installContentProtection() {
  const prevent = (event: Event) => event.preventDefault();
  for (const type of ['cut', 'dragstart']) {
    document.addEventListener(type, prevent);
  }
  document.addEventListener('copy', (event) => {
    const isContactField = (node: EventTarget | null) =>
      node instanceof HTMLElement && node.matches('input[data-contact-clipboard], textarea[data-contact-clipboard]');
    if (event.composedPath().some(isContactField)) return;
    if (event.target === document && isContactField(document.activeElement)) return;
    event.preventDefault();
  });
  document.addEventListener('paste', (event) => {
    const isEditable = (node: EventTarget | null) =>
      node instanceof HTMLElement && (node.matches('input, textarea') || node.isContentEditable);
    // Some clipboard events are retargeted to the document while the field retains focus.
    if (!event.composedPath().some(isEditable) && !isEditable(document.activeElement)) {
      event.preventDefault();
    }
  });
}

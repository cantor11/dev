/** The explicit copy button writes through the Clipboard API on a user gesture. */
export function installContentProtection() {
  const prevent = (event: Event) => event.preventDefault();
  for (const type of ['copy', 'cut', 'dragstart']) {
    document.addEventListener(type, prevent);
  }
  document.addEventListener('paste', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && (target.matches('input, textarea') || target.isContentEditable)) return;
    event.preventDefault();
  });
}

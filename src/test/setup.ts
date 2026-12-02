import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Keep jsdom unit tests isolated from any developer's local .env.local keys
vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
vi.stubEnv('VITE_CONTACT_ENDPOINT', '');

// jsdom reports en-US; the suite is written against the Spanish copy
if (typeof window !== 'undefined') window.localStorage.setItem('jc-portfolio-locale', 'es');

if (typeof window !== 'undefined' && !window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('pointer: fine'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// jsdom does not implement HTMLDialogElement.showModal / close
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

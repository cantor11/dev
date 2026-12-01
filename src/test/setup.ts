import '@testing-library/jest-dom/vitest';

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

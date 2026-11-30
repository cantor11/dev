import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
import '@/index.css';

const root = createRoot(document.getElementById('root')!);

// Development-only studio that renders the landing plate (/?plate). The whole
// branch is removed from production builds because import.meta.env.DEV is false.
if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('plate')) {
  void import('@/pages/plate/PlateStudio').then(({ PlateStudio }) => root.render(<PlateStudio />));
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

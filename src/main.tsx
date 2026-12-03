import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/App';
// Self-hosted fonts (no third-party request, no render-blocking stylesheet);
// unicode-range subsets mean only the latin files are downloaded
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/newsreader/opsz-italic.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@/index.css';
import { installMotionAttribute } from '@/hooks/usePrefersReducedMotion';
import { installPointerSpotlight } from '@/utils/pointerSpotlight';
import { installChunkRecovery } from '@/utils/recovery';
import { installContentProtection } from '@/utils/contentProtection';
import { lockDocumentScroll } from '@/utils/documentScroll';

installMotionAttribute();
installPointerSpotlight();
installChunkRecovery();
lockDocumentScroll();
installContentProtection();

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

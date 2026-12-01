import { RESUME_3D_KEY, usePortfolioStore } from '@/stores/usePortfolioStore';

const CHUNK_RELOAD_KEY = 'jc-portfolio-chunk-reload';
/** At most one automatic reload per minute, so a real outage cannot loop. */
const CHUNK_RELOAD_WINDOW_MS = 60_000;

/**
 * Reloads straight back into the 3D view. A reload clears what a remount
 * cannot: failed loader caches, a broken GPU state and stale chunks.
 */
export function reloadInto3d(): void {
  try {
    window.sessionStorage.setItem(RESUME_3D_KEY, 'world');
  } catch {
    // Without storage the reload lands on the cover, which still works
  }
  window.location.reload();
}

/**
 * A tab opened before a redeploy still asks for the old hashed chunks, which
 * GitHub Pages no longer serves. Vite reports it as `vite:preloadError`; one
 * reload picks up the new index.html. A second failure within a minute is
 * left to the error boundaries, which offer the classic view.
 */
export function installChunkRecovery(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('vite:preloadError', (event) => {
    // Only a view the visitor is waiting for justifies a reload. A failed idle
    // prefetch from the cover (or the classic view) must not reload the page
    // under them: the real load retries and has its own fallback.
    if (usePortfolioStore.getState().appPhase !== 'world') return;
    let last = 0;
    try {
      last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY)) || 0;
      if (Date.now() - last < CHUNK_RELOAD_WINDOW_MS) return;
      window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    } catch {
      return;
    }
    event.preventDefault();
    reloadInto3d();
  });
}

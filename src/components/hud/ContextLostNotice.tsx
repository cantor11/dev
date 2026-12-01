import { RotateCcw } from 'lucide-react';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/**
 * Shown while the GPU context is gone (the browser usually gives it back in
 * a moment and the scene rebuilds itself). The button forces a fresh context
 * if it never comes back.
 */
export function ContextLostNotice() {
  const contextLost = usePortfolioStore((s) => s.contextLost);
  const sceneError = usePortfolioStore((s) => s.sceneError);
  const locale = usePortfolioStore((s) => s.locale);
  const remountScene = usePortfolioStore((s) => s.remountScene);
  if (!contextLost || sceneError) return null;
  const es = locale === 'es';
  return (
    <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center px-4">
      <div
        role="status"
        className="studio-surface pointer-events-auto flex items-center gap-3 rounded-[8px] px-4 py-3 text-sm text-[var(--text-primary)]"
      >
        <span>{es ? 'Recuperando los gráficos de la escena…' : 'Recovering the scene graphics…'}</span>
        <button
          type="button"
          onClick={remountScene}
          className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {es ? 'Reiniciar escena' : 'Restart scene'}
        </button>
      </div>
    </div>
  );
}

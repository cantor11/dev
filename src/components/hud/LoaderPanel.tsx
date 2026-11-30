import { PROFILE } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface LoaderPanelProps {
  /** 0 to 100 */
  progress: number;
  detail: string;
  leaving?: boolean;
}

/**
 * Loading screen shared by the lazy 3D chunk (Suspense fallback) and the
 * asset loader inside the scene. It keeps the graphite surface of the cover
 * so the handoff from the 2D landing has no colour jump in either theme.
 */
export function LoaderPanel({ progress, detail, leaving = false }: LoaderPanelProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const value = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      data-state={leaving ? 'leaving' : 'visible'}
      className="theme-graphite loader-overlay fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-stage)] px-6 text-[var(--text-primary)]"
    >
      <div className="w-full max-w-sm">
        <p className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
          {locale === 'es' ? 'Preparando escena interactiva' : 'Preparing interactive scene'}
        </p>
        <p className="mt-2 font-display text-3xl font-medium tracking-tight">{PROFILE.shortName}</p>
        <div
          className="mt-6 h-[2px] w-full overflow-hidden bg-[var(--border-subtle)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-label={locale === 'es' ? 'Progreso de carga' : 'Loading progress'}
        >
          <div
            className="loader-bar__fill h-full w-full bg-[var(--accent-primary)]"
            style={{ transform: `scaleX(${value / 100})` }}
          />
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-4 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
          <span className="truncate">{detail}</span>
          <span>{value}%</span>
        </div>
      </div>
    </div>
  );
}

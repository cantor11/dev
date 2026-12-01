import type { CSSProperties } from 'react';
import { PROFILE } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface LoaderPanelProps {
  /** 0 to 100 */
  progress: number;
  detail: string;
  leaving?: boolean;
}

const BLINDS = 6;
const TICKS = 24;
/** Three drafting rings that fill in sequence as the scene loads. */
const RINGS = [
  { r: 44, from: 0, to: 0.7, accent: true },
  { r: 35, from: 0.2, to: 0.85, accent: false },
  { r: 26, from: 0.45, to: 1, accent: false },
];

function ringProgress(value: number, from: number, to: number): number {
  return Math.max(0, Math.min(1, (value - from) / (to - from)));
}

/**
 * Loading screen shared by the lazy 3D chunk (Suspense fallback) and the
 * asset loader inside the scene: concentric drafting rings that draw in with
 * the progress (copper on the outer ring only). When the scene is ready the
 * graphite surface opens as six staggered blinds; with reduced motion it
 * simply fades. It keeps the cover's graphite so the handoff has no jump.
 */
export function LoaderPanel({ progress, detail, leaving = false }: LoaderPanelProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const value = Math.max(0, Math.min(100, Math.round(progress)));
  const unit = value / 100;

  return (
    <div
      data-state={leaving ? 'leaving' : 'visible'}
      className="theme-graphite loader-overlay fixed inset-0 z-50 flex items-center justify-center px-6 text-[var(--text-primary)]"
    >
      {/* Only the start and the end are announced, not every asset */}
      <p role="status" className="sr-only">
        {leaving
          ? locale === 'es'
            ? 'Escena lista'
            : 'Scene ready'
          : locale === 'es'
            ? 'Cargando la escena 3D'
            : 'Loading the 3D scene'}
      </p>
      <div aria-hidden="true" className="loader-blinds">
        {Array.from({ length: BLINDS }, (_, i) => (
          <span key={i} className="loader-blind" style={{ '--blind': i } as CSSProperties} />
        ))}
      </div>

      <div className="loader-content relative flex w-full max-w-md items-center gap-6">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={value}
          aria-label={locale === 'es' ? 'Progreso de carga' : 'Loading progress'}
          className="relative h-28 w-28 shrink-0"
        >
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            {Array.from({ length: TICKS }, (_, i) => {
              const a = (i / TICKS) * Math.PI * 2;
              const inner = i % 6 === 0 ? 50 : 52;
              return (
                <line
                  key={i}
                  x1={60 + Math.cos(a) * inner}
                  y1={60 + Math.sin(a) * inner}
                  x2={60 + Math.cos(a) * 55}
                  y2={60 + Math.sin(a) * 55}
                  stroke="var(--border-control)"
                  strokeWidth={1}
                />
              );
            })}
            {RINGS.map((ring) => {
              const length = 2 * Math.PI * ring.r;
              const p = ringProgress(unit, ring.from, ring.to);
              return (
                <g key={ring.r}>
                  <circle cx={60} cy={60} r={ring.r} fill="none" stroke="var(--border-subtle)" strokeWidth={1} />
                  <circle
                    className="loader-ring"
                    cx={60}
                    cy={60}
                    r={ring.r}
                    fill="none"
                    stroke={ring.accent ? 'var(--accent-primary)' : 'var(--text-secondary)'}
                    strokeWidth={ring.accent ? 2 : 1.2}
                    strokeLinecap="round"
                    strokeDasharray={length}
                    strokeDashoffset={length * (1 - p)}
                  />
                </g>
              );
            })}
          </svg>
          <span className="absolute inset-0 grid place-items-center font-mono text-xs tabular-nums text-[var(--text-primary)]">
            {value}%
          </span>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">
            {locale === 'es' ? 'Preparando escena interactiva' : 'Preparing interactive scene'}
          </p>
          <p className="mt-2 font-display text-3xl font-medium tracking-tight">{PROFILE.shortName}</p>
          <p className="mt-2 truncate font-mono text-[11px] text-[var(--text-secondary)]">{detail}</p>
        </div>
      </div>
    </div>
  );
}

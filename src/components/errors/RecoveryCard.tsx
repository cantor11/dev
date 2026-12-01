import { Download, FileText, RotateCcw } from 'lucide-react';
import { PROFILE } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface RecoveryCardProps {
  title: { es: string; en: string };
  body: { es: string; en: string };
  onRetry: () => void;
  onClassic: () => void;
}

/**
 * What a visitor sees when something fails: a plain explanation and three
 * ways forward (try again, read everything without 3D, take the resume).
 * The technical error stays in the console, never on screen.
 */
export function RecoveryCard({ title, body, onRetry, onClassic }: RecoveryCardProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);
  const es = locale === 'es';
  return (
    <div role="alert" className="studio-surface w-full max-w-md rounded-[8px] p-6 text-left">
      <p className="font-mono text-[11px] text-[var(--accent-primary)]">{PROFILE.shortName}</p>
      <h2 className="mt-1 font-display text-2xl font-medium leading-tight text-[var(--text-primary)]">
        {title[locale]}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{body[locale]}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="studio-cta studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-semibold"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {es ? 'Reintentar' : 'Try again'}
        </button>
        <button
          type="button"
          onClick={onClassic}
          className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-medium"
        >
          <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          {es ? 'Ver versión sin 3D' : 'View without 3D'}
        </button>
        <button
          type="button"
          onClick={openResumeModal}
          aria-haspopup="dialog"
          className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-medium"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {es ? 'Hoja de vida (PDF)' : 'Resume (PDF)'}
        </button>
      </div>
    </div>
  );
}

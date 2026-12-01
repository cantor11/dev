import { ArrowUpRight, CodeXml } from 'lucide-react';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import type { CaseStudy, Locale } from '@/data/portfolioData';

interface CaseStudyCardProps {
  study: CaseStudy;
  index: number;
  locale: Locale;
  /** `compact` keeps context, role and approach behind a disclosure (dialog); `full` shows everything. */
  variant?: 'compact' | 'full';
  /** Heading level of the case title inside its page. */
  headingLevel?: 'h3' | 'h4';
}

const LABELS = {
  es: { context: 'Contexto', role: 'Rol', approach: 'Qué construí', outcome: 'Resultado', more: 'Ver contexto, rol y enfoque', repo: 'Repositorio', demo: 'Demo en vivo' },
  en: { context: 'Context', role: 'Role', approach: 'What I built', outcome: 'Result', more: 'Show context, role and approach', repo: 'Repository', demo: 'Live demo' },
} as const;

/**
 * One project told as a case study. The result and the links are always
 * visible (what a recruiter scans first); the rest is one click away in the
 * dialog and fully open in the classic view.
 */
export function CaseStudyCard({ study, index, locale, variant = 'compact', headingLevel = 'h3' }: CaseStudyCardProps) {
  const t = LABELS[locale];
  const Heading = headingLevel;
  const details = (
    <dl className="mt-3 space-y-2.5 text-sm leading-relaxed">
      {(['context', 'role', 'approach'] as const).map((field) => (
        <div key={field}>
          <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{t[field]}</dt>
          <dd className="mt-0.5 text-[var(--text-primary)]">{study[field][locale]}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <li className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <article aria-labelledby={`case-${study.id}`}>
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
          <span aria-hidden="true" className="text-[var(--accent-primary)]">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span>{study.kind[locale]}</span>
          <span aria-hidden="true">·</span>
          <span>{study.year}</span>
        </p>
        <Heading
          id={`case-${study.id}`}
          className="mt-1.5 font-display text-lg font-medium leading-snug text-[var(--text-primary)]"
        >
          {study.title[locale]}
        </Heading>

        <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">{t.outcome}: </span>
          {study.outcome[locale]}
        </p>

        {variant === 'full' ? (
          details
        ) : (
          <details className="case-details mt-2">
            <summary className="studio-press inline-flex cursor-pointer items-center gap-1 rounded-[4px] py-1 text-xs font-medium text-[var(--accent-primary)]">
              {t.more}
            </summary>
            {details}
          </details>
        )}

        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={locale === 'es' ? 'Tecnologías' : 'Technologies'}>
          {study.stack.map((tech) => (
            <li
              key={tech}
              className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]"
            >
              {tech}
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={study.repoUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
          >
            <CodeXml className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.repo}</span>
            <span className="sr-only">: {study.title[locale]}</span>
            <NewTabHint locale={locale} />
          </a>
          {study.demoUrl && (
            <a
              href={study.demoUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
            >
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t.demo}</span>
              <span className="sr-only">: {study.title[locale]}</span>
              <NewTabHint locale={locale} />
            </a>
          )}
        </div>
      </article>
    </li>
  );
}

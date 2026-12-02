import { ArrowUpRight, CodeXml } from 'lucide-react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import type { CaseStudy, Locale } from '@/data/portfolioData';

interface CaseStudyCardProps {
  study: CaseStudy;
  index: number;
  locale: Locale;
}

const LABELS = {
  es: { context: 'Contexto', role: 'Rol', approach: 'Qué construí', outcome: 'Resultado', more: 'Ver contexto, rol y enfoque', repo: 'Repositorio', demo: 'Demo en vivo' },
  en: { context: 'Context', role: 'Role', approach: 'What I built', outcome: 'Result', more: 'Show context, role and approach', repo: 'Repository', demo: 'Live demo' },
} as const;

/** One project told as a compact case study with result and links visible up front. */
export function CaseStudyCard({ study, index, locale }: CaseStudyCardProps) {
  const t = LABELS[locale];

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
        <h3
          id={`case-${study.id}`}
          className="mt-1.5 font-display text-lg font-medium leading-snug text-[var(--text-primary)]"
        >
          {study.title[locale]}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
          <span className="font-mono text-[11px] text-[var(--text-secondary)]">{t.outcome}: </span>
          {study.outcome[locale]}
        </p>

        <details className="case-details mt-2">
          <summary className="studio-press inline-flex cursor-pointer items-center gap-1 rounded-[4px] py-1 text-xs font-medium text-[var(--accent-primary)]">
            {t.more}
          </summary>
          <dl className="mt-3 space-y-2.5 text-sm leading-relaxed">
            {(['context', 'role', 'approach'] as const).map((field) => (
              <div key={field}>
                <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{t[field]}</dt>
                <dd className="mt-0.5 text-[var(--text-primary)]">{study[field][locale]}</dd>
              </div>
            ))}
          </dl>
        </details>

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
          <ExternalLink
            href={study.repoUrl}
            locale={locale}
            className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
          >
            <CodeXml className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{t.repo}</span>
            <span className="sr-only">: {study.title[locale]}</span>
          </ExternalLink>
          {study.demoUrl && (
            <ExternalLink
              href={study.demoUrl}
              locale={locale}
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
            >
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t.demo}</span>
              <span className="sr-only">: {study.title[locale]}</span>
            </ExternalLink>
          )}
        </div>
      </article>
    </li>
  );
}

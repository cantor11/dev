import { ArrowUpRight, Github } from 'lucide-react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import type { CaseStudy, Locale } from '@/data/portfolioData';
import { CLASSIC_COPY, type ClassicSectionId, sectionDomId } from '@/pages/classic/classicCopy';

export const SMALL_BUTTON =
  'studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium';

export function SectionHeading({
  id,
  index,
  title,
  lead,
}: {
  id: ClassicSectionId;
  index: number;
  title: string;
  lead: string;
}) {
  return (
    <header className="reveal mb-10 max-w-2xl">
      <p className="font-mono text-xs tabular-nums text-[var(--accent-primary)]">0{index}</p>
      <h2 id={`${sectionDomId(id)}-title`} className="mt-1 font-display text-4xl font-medium tracking-tight sm:text-5xl">
        {title}
      </h2>
      <p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{lead}</p>
    </header>
  );
}

export function Chips({ items, label }: { items: string[]; label: string }) {
  return (
    <ul translate="no" className="flex flex-wrap gap-1.5" aria-label={label}>
      {items.map((item) => (
        <li
          key={item}
          className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ProjectCard({ study, locale, shown }: { study: CaseStudy; locale: Locale; shown?: boolean }) {
  const t = CLASSIC_COPY[locale];
  return (
    <article
      aria-labelledby={`proj-${study.id}`}
      data-shown={shown ? 'true' : undefined}
      className="classic-card reveal flex flex-col p-5 sm:p-6"
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
        <span className="text-[var(--accent-primary)]">{study.kind[locale]}</span>
        <span aria-hidden="true">·</span>
        <span>{study.year}</span>
      </p>
      <h3 id={`proj-${study.id}`} className="mt-2 font-display text-2xl font-medium leading-snug">
        {study.title[locale]}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{study.context[locale]}</p>
      <dl className="mt-4 space-y-3 text-sm leading-relaxed">
        <div>
          <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{t.role}</dt>
          <dd className="mt-0.5">{study.role[locale]}</dd>
        </div>
        <div>
          <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{t.built}</dt>
          <dd className="mt-0.5">{study.approach[locale]}</dd>
        </div>
        <div className="classic-result">
          <dt className="font-mono text-[11px] text-[var(--accent-primary)]">{t.result}</dt>
          <dd className="mt-0.5">{study.outcome[locale]}</dd>
        </div>
      </dl>
      <div className="mt-5">
        <Chips items={study.stack} label={t.technologies} />
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <ExternalLink href={study.repoUrl} locale={locale} className={SMALL_BUTTON}>
          <Github className="h-3.5 w-3.5" aria-hidden="true" />
          {t.repo}
          <span className="sr-only">: {study.title[locale]}</span>
        </ExternalLink>
        {study.demoUrl && (
          <ExternalLink href={study.demoUrl} locale={locale} className={SMALL_BUTTON}>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            {t.demo}
            <span className="sr-only">: {study.title[locale]}</span>
          </ExternalLink>
        )}
      </div>
    </article>
  );
}

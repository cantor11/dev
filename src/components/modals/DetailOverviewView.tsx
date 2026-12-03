import { type CaseStudy, PROJECT_CASES } from '@/data/projectCases';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink as ExternalLinkIcon, FlaskConical, Gamepad2, Mail, MessageSquare } from 'lucide-react';
import { CaseStudyCard } from '@/components/cases/CaseStudyCard';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { type Locale, type NodeDetail, type NodeLink, stackLabel } from '@/data/portfolioData';

type ActionKind = NonNullable<NodeLink['action']>;

interface DetailOverviewViewProps {
  detail: NodeDetail;
  locale: Locale;
  onAction: (action: ActionKind) => void;
}

const ACTION_ICONS: Record<ActionKind, typeof Mail> = {
  'open-tsl-lab': FlaskConical,
  'open-assistant': MessageSquare,
  'play-arcade': Gamepad2,
  'open-resume': Download,
  'compose-email': Mail,
};

function ProjectCasePager({ studies, locale }: { studies: CaseStudy[]; locale: Locale }) {
  const [{ page, direction }, setPage] = useState<{ page: number; direction?: 'previous' | 'next' }>({ page: 0 });
  const study = studies[page];
  const isSpanish = locale === 'es';
  const buttonClass = 'studio-control inline-flex h-11 w-full max-w-28 items-center justify-center gap-1 rounded-[6px] px-1.5 text-xs font-medium';
  function changePage(step: -1 | 1) {
    setPage((current) => {
      const next = current.page + step;
      if (next < 0 || next >= studies.length) return current;
      return { page: next, direction: step === 1 ? 'next' : 'previous' };
    });
  }

  return (
    <section aria-label={isSpanish ? 'Casos de estudio' : 'Case studies'} className="min-w-0 space-y-3 p-5 sm:p-6">
      <div
        role="group"
        aria-label={isSpanish ? 'Navegar entre proyectos' : 'Browse projects'}
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
      >
        <button
          type="button"
          aria-disabled={page === 0}
          onClick={() => changePage(-1)}
          className={buttonClass}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="max-[359px]:sr-only">{isSpanish ? 'Anterior' : 'Previous'}</span>
        </button>
        <output className="text-center font-mono text-xs text-[var(--text-secondary)]">
          {isSpanish ? `Caso ${page + 1} de ${studies.length}` : `Case ${page + 1} of ${studies.length}`}
          <span className="sr-only"> · {study.title[locale]}</span>
        </output>
        <button
          type="button"
          aria-disabled={page === studies.length - 1}
          onClick={() => changePage(1)}
          className={`${buttonClass} justify-self-end`}
        >
          <span className="max-[359px]:sr-only">{isSpanish ? 'Siguiente' : 'Next'}</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
      <div key={study.id} className="project-case" data-direction={direction}>
        <CaseStudyCard study={study} locale={locale} />
      </div>
    </section>
  );
}

export function DetailOverviewView({ detail, locale, onAction }: DetailOverviewViewProps) {
  const defaultHighlightsHeading = locale === 'es' ? 'Aportes y responsabilidades' : 'Work & responsibilities';
  const highlightsHeading = detail.highlightsTitle?.[locale] ?? defaultHighlightsHeading;
  const studies = detail.id === 'projects-data' ? PROJECT_CASES : undefined;

  return (
    <div
      key={`${detail.id}-overview-view`}
      className={`studio-content-swap grid grid-cols-1 overflow-y-auto overscroll-contain ${
        studies ? 'md:grid-cols-[1.42fr_1.02fr]' : 'md:grid-cols-[1.02fr_1.42fr]'
      }`}
    >
      {studies && <ProjectCasePager key={detail.id} studies={studies} locale={locale} />}
      <div className={`space-y-5 border-[var(--border-subtle)] p-5 sm:p-6 ${
        studies ? 'border-t md:border-t-0 md:border-l' : 'border-b md:border-r md:border-b-0'
      }`}>
        <p className="max-w-[58ch] text-sm leading-relaxed text-[var(--text-primary)]">{detail.summary[locale]}</p>

        <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          {detail.facts.map((fact) => (
            <div key={fact.label.en} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2">
              <dt className="text-xs text-[var(--text-secondary)]">{fact.label[locale]}</dt>
              <dd className="flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                {fact.href ? (
                  fact.href.startsWith('http') ? (
                    <ExternalLink
                      href={fact.href}
                      locale={locale}
                      className="inline-flex items-center underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-primary)]"
                    >
                      {fact.value[locale]}
                    </ExternalLink>
                  ) : (
                    <a
                      href={fact.href}
                      className="inline-flex items-center underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-primary)]"
                    >
                      {fact.value[locale]}
                    </a>
                  )
                ) : (
                  <span className="inline-flex min-h-6 items-center">{fact.value[locale]}</span>
                )}
                {fact.copyable && (
                  <CopyValueButton value={fact.value[locale]} label={fact.label[locale]} locale={locale} />
                )}
              </dd>
            </div>
          ))}
        </dl>

        {detail.links && detail.links.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {detail.links.map((link) => {
              const btnClass = `studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-medium ${
                link.primary ? 'font-semibold studio-cta' : 'studio-control'
              }`;
              if (link.action) {
                const Icon = ACTION_ICONS[link.action];
                const action = link.action;
                return (
                  <button
                    key={link.label.en}
                    type="button"
                    onClick={() => onAction(action)}
                    aria-haspopup={action === 'open-resume' ? 'dialog' : undefined}
                    className={btnClass}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{link.label[locale]}</span>
                  </button>
                );
              }

              if (link.external) {
                return (
                  <ExternalLink key={link.href} href={link.href} locale={locale} className={btnClass}>
                    <span>{link.label[locale]}</span>
                    <ExternalLinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </ExternalLink>
                );
              }

              return (
                <a key={link.href} href={link.href} className={btnClass}>
                  <span>{link.label[locale]}</span>
                </a>
              );
            })}
          </div>
        )}

        <div className="border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-mono text-[11px] text-[var(--accent-primary)]">
            {locale === 'es' ? 'En la escena' : 'In the scene'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{detail.sceneContext[locale]}</p>
        </div>
      </div>

      {!studies && (
        <div className="space-y-6 p-5 sm:p-6">
          {detail.highlights[locale].length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">{highlightsHeading}</h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {detail.highlights[locale].map((item, idx) => (
                  <li key={item} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-0.5 shrink-0 font-mono text-xs text-[var(--accent-primary)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {detail.highlightsFooterNote && (
                <p className="mt-4 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {detail.highlightsFooterNote[locale]}
                </p>
              )}
            </div>
          )}

          {detail.id !== 'contact-terminal' && (
            <div>
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                {locale === 'es' ? 'Tecnologías aplicadas' : 'Technologies used'}
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {detail.stack.map((tech) => (
                  <span
                    key={stackLabel(tech, 'en')}
                    className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)]"
                  >
                    {stackLabel(tech, locale)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

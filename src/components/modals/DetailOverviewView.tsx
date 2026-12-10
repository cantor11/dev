import { type CaseStudy, PROJECT_CASES } from '@/data/projectCases';
import { type ReactNode, type SyntheticEvent, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, ExternalLink as ExternalLinkIcon, FlaskConical, Mail, MessageSquare } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { CaseStudyCard } from '@/components/cases/CaseStudyCard';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { PrivacyPolicyLink } from '@/components/ui/PrivacyPolicyLink';
import { type Locale, type NodeDetail, type NodeLink, splitDotEntry, stackLabel } from '@/data/portfolioData';

type ActionKind = NonNullable<NodeLink['action']>;

interface DetailOverviewViewProps {
  detail: NodeDetail;
  locale: Locale;
  onAction: (action: ActionKind) => void;
}

const ACTION_ICONS: Record<ActionKind, typeof Mail> = {
  'open-tsl-lab': FlaskConical,
  'open-assistant': MessageSquare,
  'open-resume': Download,
  'compose-email': Mail,
};

function playDisclosureSound(event: SyntheticEvent<HTMLDetailsElement>) {
  if (event.target === event.currentTarget) {
    playSfx(event.currentTarget.open ? 'open' : 'close');
  }
}

function ProjectCasePager({ studies, locale }: { studies: CaseStudy[]; locale: Locale }) {
  const [{ page, direction }, setPage] = useState<{ page: number; direction?: 'previous' | 'next' }>({ page: 0 });
  const study = studies[page];
  const isSpanish = locale === 'es';
  const buttonClass = 'studio-control inline-flex h-11 w-full max-w-28 items-center justify-center gap-1 rounded-[6px] px-1.5 text-xs font-medium';
  function changePage(step: -1 | 1) {
    const next = page + step;
    if (next < 0 || next >= studies.length) return;
    playSfx('tick');
    setPage({ page: next, direction: step === 1 ? 'next' : 'previous' });
  }

  return (
    <section aria-label={isSpanish ? 'Casos de estudio' : 'Case studies'} className="min-w-0 space-y-3">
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
        <CaseStudyCard study={study} locale={locale} onToggleDetails={playDisclosureSound} />
      </div>
    </section>
  );
}

function DetailDisclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="detail-disclosure" onToggle={playDisclosureSound}>
      <summary>
        {label}
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
      </summary>
      <div className="detail-disclosure__content space-y-3 pb-4 text-sm leading-relaxed">
        {children}
      </div>
    </details>
  );
}

function DetailFacts({ facts, locale }: { facts: NodeDetail['facts']; locale: Locale }) {
  if (!facts.length) return null;

  const linkClass = 'inline-flex items-center underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-primary)]';
  return (
    <dl className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
      {facts.map((fact) => (
        <div key={fact.label.en} className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
          <dt className="text-xs text-[var(--text-secondary)]">{fact.label[locale]}</dt>
          <dd className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-medium [overflow-wrap:anywhere]">
            {fact.href?.startsWith('http')
              ? <ExternalLink href={fact.href} locale={locale} className={linkClass}>{fact.value[locale]}</ExternalLink>
              : fact.href
                ? <a href={fact.href} className={linkClass}>{fact.value[locale]}</a>
                : <span>{fact.value[locale]}</span>}
            {fact.copyable && (
              <CopyValueButton value={fact.value[locale]} label={fact.label[locale]} locale={locale} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DetailActions({ links, locale, onAction, quiet }: {
  links: NodeDetail['links'];
  locale: Locale;
  onAction: DetailOverviewViewProps['onAction'];
  quiet?: boolean;
}) {
  if (!links?.length) return null;

  return (
    <div className={`flex flex-wrap ${quiet ? 'gap-x-4 gap-y-1' : 'gap-2'}`}>
      {links.map((link) => {
        const className = quiet
          ? 'landing-text-link inline-flex items-center gap-1.5 py-1.5 text-xs font-medium'
          : `studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-2 text-xs font-medium ${
            link.primary ? 'font-semibold studio-cta' : 'studio-control'
          }`;
        const { action } = link;
        if (action) {
          const Icon = ACTION_ICONS[action];
          return (
            <button key={link.label.en} type="button" onClick={() => onAction(action)}
              aria-haspopup={action === 'open-resume' ? 'dialog' : undefined} className={className}>
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {link.label[locale]}
            </button>
          );
        }

        return link.external ? (
          <ExternalLink key={link.href} href={link.href} locale={locale} className={className}>
            {link.label[locale]}
            <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </ExternalLink>
        ) : <a key={link.href} href={link.href} className={className}>{link.label[locale]}</a>;
      })}
    </div>
  );
}

function Highlights({ detail, locale }: Pick<DetailOverviewViewProps, 'detail' | 'locale'>) {
  return (
    <>
      <ul className="space-y-2.5 text-[var(--text-primary)]">
        {detail.highlights[locale].map((item) => <li key={item}>{item}</li>)}
      </ul>
      {detail.highlightsFooterNote && (
        <p className="text-xs text-[var(--text-secondary)]">{detail.highlightsFooterNote[locale]}</p>
      )}
    </>
  );
}

export function DetailOverviewView({ detail, locale, onAction }: DetailOverviewViewProps) {
  const es = locale === 'es';
  const isContact = detail.id === 'contact-terminal';
  const studies = detail.id === 'projects-data' ? PROJECT_CASES : undefined;
  const highlights = detail.highlights[locale];
  const isContactAction = (link: NodeLink) => link.action === 'compose-email' || link.action === 'open-assistant';
  const summary = detail.summary[locale];
  const [description, ...context] = detail.id === 'workstation-hero' ? summary.split(/(?<=\.) /) : [summary];

  return (
    <div
      role="region"
      aria-label={es ? 'Detalles de la estación' : 'Station details'}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The scrollable column needs a keyboard focus target.
      tabIndex={0}
      className="station-detail-copy min-w-0 space-y-4 p-4 sm:px-6 sm:py-5"
    >
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
      <DetailFacts facts={isContact ? detail.facts.filter((fact) => fact.copyable) : detail.facts} locale={locale} />
      <DetailActions links={isContact ? detail.links?.filter(isContactAction) : detail.links} locale={locale} onAction={onAction} />

      <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
        {isContact ? (
          <DetailDisclosure label={detail.highlightsTitle?.[locale] ?? (es ? 'Referencias profesionales' : 'Professional references')}>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {highlights.map(splitDotEntry).map(({ lead, rest }) => (
                <li key={lead} className="py-2 first:pt-0">
                  <p className="font-medium">{lead}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{rest}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[var(--text-secondary)]">{detail.highlightsFooterNote?.[locale]}</p>
          </DetailDisclosure>
        ) : (
          <DetailDisclosure label={detail.highlightsTitle?.[locale] ?? (es ? 'Contexto y aportes' : 'Context & contributions')}>
            {context.length > 0 && <p className="text-[var(--text-secondary)]">{context.join(' ')}</p>}
            {studies && <ProjectCasePager studies={studies} locale={locale} />}
            {highlights.length > 0 && <Highlights detail={detail} locale={locale} />}
            {detail.stack.length > 0 && (
              <ul aria-label={es ? 'Tecnologías aplicadas' : 'Technologies used'} className="flex flex-wrap gap-1.5">
                {detail.stack.map((tech) => (
                  <li key={stackLabel(tech, 'en')} className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-1 font-mono text-[11px]">
                    {stackLabel(tech, locale)}
                  </li>
                ))}
              </ul>
            )}
          </DetailDisclosure>
        )}
        <DetailDisclosure label={es ? 'Objeto en la escena' : 'Object in the scene'}>
          <p className="text-[var(--text-secondary)]">{detail.sceneContext[locale]}</p>
        </DetailDisclosure>
      </div>

      {isContact && (
        <div className="space-y-2">
          <DetailActions links={detail.links?.filter((link) => !isContactAction(link))} locale={locale} onAction={onAction} quiet />
          <PrivacyPolicyLink locale={locale} newTab className="landing-text-link inline-flex items-center text-xs underline underline-offset-2" />
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { ArrowLeft, Box, Download, Mail } from 'lucide-react';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import { CaseStudyCard } from '@/components/cases/CaseStudyCard';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { LocaleToggle, ThemeToggle } from '@/components/ui/PageToggles';
import {
  type InteractiveNodeId,
  type Locale,
  type NodeDetail,
  NODE_DETAILS,
  PROFILE,
  STATIONS,
  stackLabel,
} from '@/data/portfolioData';
import { type ClassicNotice, usePortfolioStore } from '@/stores/usePortfolioStore';
import { reloadInto3d } from '@/utils/recovery';
import { detectWebGLSupport } from '@/utils/webglSupport';

const COPY = {
  es: {
    skip: 'Saltar al contenido',
    eyebrow: 'Versión clásica, sin 3D',
    home: 'Volver a la portada',
    open3d: 'Ver en 3D',
    contents: 'Contenido',
    contact: 'Contacto directo',
    email: 'Correo',
    resume: 'Descargar hoja de vida (PDF)',
    stack: 'Tecnologías',
    footer: 'Misma información que el recorrido 3D, en HTML accesible.',
    code: 'Código de este sitio',
  },
  en: {
    skip: 'Skip to content',
    eyebrow: 'Classic version, no 3D',
    home: 'Back to the cover',
    open3d: 'View in 3D',
    contents: 'Contents',
    contact: 'Direct contact',
    email: 'Email',
    resume: 'Download resume (PDF)',
    stack: 'Technologies',
    footer: 'The same information as the 3D tour, in accessible HTML.',
    code: 'Source code of this site',
  },
} as const;

const NOTICES: Record<Exclude<ClassicNotice, 'none'>, { text: Record<Locale, string>; action?: Record<Locale, string> }> = {
  'no-webgl': {
    text: {
      es: 'Este navegador no ofrece WebGL2, por eso se abrió la versión clásica. El contenido es el mismo.',
      en: 'This browser does not offer WebGL2, so the classic version opened instead. The content is the same.',
    },
  },
  software: {
    text: {
      es: 'Este equipo dibujaría la escena 3D sin aceleración gráfica y se sentiría lenta, por eso se abrió la versión clásica.',
      en: 'This device would draw the 3D scene without graphics acceleration and it would feel slow, so the classic version opened instead.',
    },
    action: { es: 'Abrir el 3D de todos modos', en: 'Open the 3D view anyway' },
  },
  'scene-error': {
    text: {
      es: 'La escena 3D no pudo cargar. Aquí está todo el contenido.',
      en: 'The 3D scene could not load. All the content is here.',
    },
    action: { es: 'Intentar el 3D de nuevo', en: 'Try the 3D view again' },
  },
};

/** Profile links already shown in the header block, so node sections do not repeat them. */
const PROFILE_HREFS = new Set<string>([PROFILE.linkedinUrl, PROFILE.githubUrl, PROFILE.cvPath]);

function sectionId(stationId: string): string {
  return `clasica-${stationId}`;
}

function NodeBlock({ detail, locale }: { detail: NodeDetail; locale: Locale }) {
  const links = (detail.links ?? []).filter(
    (link) => !link.action && link.href.startsWith('http') && !PROFILE_HREFS.has(link.href),
  );
  const isProfile = detail.id === 'workstation-hero';
  return (
    <article aria-labelledby={`classic-${detail.id}`} className="classic-node">
      <p className="font-mono text-[11px] text-[var(--accent-primary)]">{detail.category[locale]}</p>
      <h3 id={`classic-${detail.id}`} className="mt-1 font-display text-2xl font-medium leading-tight">
        {isProfile ? PROFILE.fullName : detail.title[locale]}
      </h3>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        {detail.organization[locale]} · {detail.period[locale]}
      </p>
      {!isProfile && <p className="mt-4 max-w-[68ch] leading-relaxed">{detail.summary[locale]}</p>}

      {detail.highlights[locale].length > 0 && (
        <>
          <h4 className="mt-5 text-xs font-semibold text-[var(--text-secondary)]">
            {detail.highlightsTitle?.[locale] ??
              (locale === 'es' ? 'Aportes y responsabilidades' : 'Work and responsibilities')}
          </h4>
          <ul className="mt-2 max-w-[68ch] space-y-2 leading-relaxed">
            {detail.highlights[locale].map((item) => (
              <li key={item} className="classic-bullet">
                {item}
              </li>
            ))}
          </ul>
        </>
      )}
      {detail.highlightsFooterNote && (
        <p className="mt-3 max-w-[68ch] text-sm text-[var(--text-secondary)]">{detail.highlightsFooterNote[locale]}</p>
      )}

      {detail.cases && detail.cases.length > 0 && (
        <ol className="mt-5 space-y-3">
          {detail.cases.map((study, idx) => (
            <CaseStudyCard key={study.id} study={study} index={idx} locale={locale} variant="full" headingLevel="h4" />
          ))}
        </ol>
      )}

      <dl className="mt-5 grid max-w-[68ch] grid-cols-1 gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
        {detail.facts.map((fact) => (
          <div key={fact.label.en}>
            <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{fact.label[locale]}</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 text-sm">
              {fact.href ? (
                <a
                  href={fact.href}
                  target={fact.href.startsWith('http') ? '_blank' : undefined}
                  rel={fact.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                  className="underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-primary)]"
                >
                  {fact.value[locale]}
                  {fact.href.startsWith('http') && <NewTabHint locale={locale} />}
                </a>
              ) : (
                fact.value[locale]
              )}
              {fact.copyable && <CopyValueButton value={fact.value[locale]} label={fact.label[locale]} locale={locale} />}
            </dd>
          </div>
        ))}
      </dl>

      {detail.id !== 'contact-terminal' && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={COPY[locale].stack}>
          {detail.stack.map((tech) => (
            <li
              key={stackLabel(tech, 'en')}
              className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px]"
            >
              {stackLabel(tech, locale)}
            </li>
          ))}
        </ul>
      )}

      {links.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-2">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer noopener"
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
            >
              {link.label[locale]}
              <NewTabHint locale={locale} />
            </a>
          ))}
        </p>
      )}
    </article>
  );
}

/**
 * The whole portfolio as semantic HTML: no WebGL, no canvas, one h1, an h2
 * per station and the same data the 3D cards use. It is the fallback when
 * WebGL2 is missing or the scene fails, and a direct path for anyone who
 * just wants to read (recruiters in a hurry, screen readers, slow devices).
 */
export function ClassicPage() {
  const locale = usePortfolioStore((s) => s.locale);
  const notice = usePortfolioStore((s) => s.classicNotice);
  const returnToLanding = usePortfolioStore((s) => s.returnToLanding);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const t = COPY[locale];
  const canTry3d = detectWebGLSupport() !== 'none';

  // Arriving here is a change of context: move focus to the page heading
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const nodesFor = (stationId: string): NodeDetail[] =>
    (Object.keys(NODE_DETAILS) as InteractiveNodeId[])
      .map((id) => NODE_DETAILS[id])
      .filter((detail) => detail.stationId === stationId);

  const noticeInfo = notice === 'none' ? null : NOTICES[notice];

  return (
    <div className="classic h-dvh w-full overflow-y-auto bg-[var(--bg-stage)] text-[var(--text-primary)]">
      <a href="#clasica-contenido" className="skip-link">
        {t.skip}
      </a>

      <header className="classic-header sticky top-0 z-20 border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={returnToLanding}
            className="studio-press flex min-w-0 items-center gap-3 rounded-[6px] text-left"
          >
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] border border-[var(--border-control)] font-display text-base italic text-[var(--accent-primary)]"
            >
              JC
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-base font-medium tracking-tight">{PROFILE.shortName}</span>
              <span className="flex items-center gap-1 whitespace-nowrap text-xs text-[var(--text-secondary)]">
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                {t.home}
              </span>
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canTry3d && notice !== 'software' && notice !== 'scene-error' && (
              <button
                type="button"
                onClick={() => enterPortfolio('sobre-mi')}
                aria-label={t.open3d}
                className="studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
              >
                <Box className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="hidden sm:inline">{t.open3d}</span>
              </button>
            )}
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </div>
      </header>

      {noticeInfo && (
        <div role="status" className="mx-auto mt-6 max-w-5xl px-4 sm:px-8">
          <p className="flex flex-col gap-3 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span>{noticeInfo.text[locale]}</span>
            {noticeInfo.action && canTry3d && (
              <button
                type="button"
                // After a scene failure only a reload clears the failed loaders
                onClick={() => (notice === 'scene-error' ? reloadInto3d() : enterPortfolio('sobre-mi'))}
                className="studio-control studio-press shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-medium"
              >
                {noticeInfo.action[locale]}
              </button>
            )}
          </p>
        </div>
      )}

      <main id="clasica-contenido" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
        <p className="font-mono text-xs text-[var(--accent-primary)]">{t.eyebrow}</p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-display text-[clamp(2.75rem,7vw,5rem)] leading-[0.95] font-medium tracking-[-0.02em] outline-none"
        >
          {PROFILE.shortName}
        </h1>
        <p className="mt-4 text-lg">{PROFILE.role[locale]}</p>
        <p className="mt-3 max-w-[64ch] leading-relaxed text-[var(--text-secondary)]">{PROFILE.summary[locale]}</p>

        <section aria-label={t.contact} className="mt-6 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] py-1 pl-3 pr-1 text-sm">
            <Mail className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <a href={`mailto:${PROFILE.email}`} className="underline decoration-[var(--border-control)] underline-offset-4 hover:decoration-[var(--accent-primary)]">
              {PROFILE.email}
            </a>
            <CopyValueButton value={PROFILE.email} label={t.email.toLowerCase()} locale={locale} />
          </span>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="studio-control studio-press inline-flex items-center rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            LinkedIn
            <NewTabHint locale={locale} />
          </a>
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="studio-control studio-press inline-flex items-center rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            GitHub
            <NewTabHint locale={locale} />
          </a>
          <a
            href={PROFILE.cvPath}
            download="Junior_Cantor_CV.pdf"
            className="studio-cta studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.resume}
          </a>
        </section>

        <nav aria-label={t.contents} className="mt-10 border-y border-[var(--border-subtle)] py-4">
          <ol className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {STATIONS.map((station) => (
              <li key={station.id}>
                <a
                  href={`#${sectionId(station.id)}`}
                  className="underline-offset-4 hover:underline"
                >
                  <span className="mr-1.5 font-mono text-xs text-[var(--accent-primary)]">0{station.index}</span>
                  {station.label[locale]}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {STATIONS.map((station) => (
          <section
            key={station.id}
            id={sectionId(station.id)}
            aria-labelledby={`${sectionId(station.id)}-title`}
            className="classic-section border-b border-[var(--border-subtle)] py-12 last:border-b-0"
          >
            <p className="font-mono text-xs text-[var(--accent-primary)]">0{station.index} / 05</p>
            <h2 id={`${sectionId(station.id)}-title`} className="mt-1 font-display text-3xl font-medium sm:text-4xl">
              {station.label[locale]}
            </h2>
            <p className="mt-2 max-w-[68ch] text-[var(--text-secondary)]">{station.subtitle[locale]}</p>
            <div className="mt-8 space-y-12">
              {nodesFor(station.id).map((detail) => (
                <NodeBlock key={detail.id} detail={detail} locale={locale} />
              ))}
            </div>
          </section>
        ))}
      </main>

      <footer className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:justify-between sm:px-8">
          <p>{t.footer}</p>
          <a
            href="https://github.com/cantor11/web3D-project"
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-4 hover:text-[var(--text-primary)]"
          >
            {t.code}
            <NewTabHint locale={locale} />
          </a>
        </div>
      </footer>
    </div>
  );
}

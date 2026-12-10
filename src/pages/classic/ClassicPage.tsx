import { type CaseStudy, PROJECT_CASES } from '@/data/projectCases';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import '@/pages/classic/classic.css';
import {
  ArrowRight,
  Award,
  Box,
  Briefcase,
  Download,
  FolderGit,
  Github,
  GraduationCap,
  Languages,
  Layers,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { LocaleToggle, MotionToggle, ThemeToggle } from '@/components/ui/PageToggles';
import { PrivacyPolicyLink } from '@/components/ui/PrivacyPolicyLink';
import { SetupIllustration } from '@/components/ui/SetupIllustration';
import {
  type StationId,
  PROFILE,
  splitDotEntry,
  stackLabel,
} from '@/data/portfolioData';
import { NODE_DETAILS, SKILL_GROUPS } from '@/data/portfolioDetails';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { scrollWithin } from '@/utils/documentScroll';
import { inertWhen } from '@/utils/inert';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { reloadInto3d } from '@/utils/recovery';
import { detectWebGLSupport } from '@/utils/webglSupport';
import { ChatLauncher } from '@/pages/classic/ChatLauncher';
import {
  CLASSIC_COPY,
  CLASSIC_NOTICES,
  CLASSIC_SECTIONS,
  type ClassicSectionId,
  sectionDomId,
} from '@/pages/classic/classicCopy';
import { Chips, ProjectCard, SectionHeading, SMALL_BUTTON } from '@/pages/classic/ClassicPrimitives';
import { ClassicTerminal } from '@/pages/classic/ClassicTerminal';
import { ContactForm } from '@/pages/classic/ContactForm';
import { WorkTogether } from '@/pages/classic/WorkTogether';

type ProjectDomain = 'all' | CaseStudy['domain'];

const DOMAIN_ORDER: readonly ProjectDomain[] = ['all', 'data', 'software'];

/** One-page HTML portfolio backed by the same data modules as the 3D scene. */
export function ClassicPage() {
  const locale = usePortfolioStore((s) => s.locale);
  const notice = usePortfolioStore((s) => s.classicNotice);
  const classicBootActive = usePortfolioStore((s) => s.classicBootActive);
  const returnToLanding = usePortfolioStore((s) => s.returnToLanding);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);
  const openClassic = usePortfolioStore((s) => s.openClassic);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const projectListRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const [active, setActive] = useState<ClassicSectionId>('sobre-mi');
  const [domain, setDomain] = useState<ProjectDomain>('all');
  const [showTop, setShowTop] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  useLayoutEffect(() => {
    projectListRef.current?.scrollTo?.({ top: 0, behavior: 'instant' });
  }, [domain]);

  useEffect(
    () => () => {
      if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    },
    [],
  );
  const progressRef = useRef<HTMLSpanElement>(null);
  const t = CLASSIC_COPY[locale];
  const canTry3d = notice === 'none' && typeof WebGL2RenderingContext !== 'undefined';
  const noticeInfo = notice === 'none' ? null : CLASSIC_NOTICES[notice];

  const profile = NODE_DETAILS['workstation-hero'];
  const experience = [NODE_DETAILS['uplanner-rack'], NODE_DETAILS['gss-mobile']];
  const site = NODE_DETAILS['projects-web3d'];
  const visibleCases = domain === 'all' ? PROJECT_CASES : PROJECT_CASES.filter((study) => study.domain === domain);
  const education = NODE_DETAILS['certifications-totem'].highlights[locale].map(splitDotEntry);
  const references = NODE_DETAILS['contact-terminal'].highlights[locale].map(splitDotEntry);
  const stats: { value: string; label: string; target: ClassicSectionId }[] = [
    { value: String(experience.length), label: t.stats.experience, target: 'experiencia' },
    { value: String(PROJECT_CASES.length + 1), label: t.stats.projects, target: 'proyectos' },
    { value: String(education.length), label: t.stats.education, target: 'formacion' },
    { value: 'B2', label: t.stats.english, target: 'sobre-mi' },
  ];
  const linkedinHandle = new URL(PROFILE.linkedinUrl).pathname.replace(/\/$/, '');
  const githubHandle = new URL(PROFILE.githubUrl).pathname.replace(/\/$/, '');
  const socials = [
    { href: PROFILE.githubUrl, label: 'GitHub', Icon: Github },
    { href: PROFILE.linkedinUrl, label: 'LinkedIn', Icon: Linkedin },
  ];

  // Arriving here is a change of context: move focus to the page heading once boot settles
  useEffect(() => {
    if (classicBootActive) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [classicBootActive]);

  // Measure the scroll geometry when the layout changes. Scroll frames only read scrollTop.
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const header = root.querySelector('.classic-header');
    const main = root.querySelector('main');
    const sections = CLASSIC_SECTIONS.map(({ id }) => ({
      id,
      element: document.getElementById(sectionDomId(id)),
      threshold: Infinity,
    }));
    let maxScroll = 0;
    let frame = 0;
    let activeSection: ClassicSectionId = CLASSIC_SECTIONS[0].id;
    let topControlVisible = false;

    const update = () => {
      frame = 0;
      const scrollTop = root.scrollTop;
      let current: ClassicSectionId = CLASSIC_SECTIONS[0].id;
      for (const { id, threshold } of sections) {
        if (scrollTop >= threshold) current = id;
      }
      if (current !== activeSection) {
        activeSection = current;
        setActive(current);
      }
      if ((scrollTop > 560) !== topControlVisible) {
        topControlVisible = !topControlVisible;
        setShowTop(topControlVisible);
      }
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0})`;
      }
    };
    const measure = () => {
      const viewport = root.clientHeight;
      const line = root.getBoundingClientRect().top + viewport * 0.4 - root.scrollTop;
      const scrollbar = Math.max(0, root.offsetWidth - root.clientWidth);
      const headerHeight = header?.getBoundingClientRect().height;
      for (const section of sections) {
        if (section.element) section.threshold = section.element.getBoundingClientRect().top - line;
      }
      maxScroll = root.scrollHeight - viewport;
      root.style.setProperty('--classic-sbw', `${scrollbar}px`);
      if (headerHeight !== undefined) root.style.setProperty('--classic-header', `${headerHeight}px`);
      cancelAnimationFrame(frame);
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    measure();
    root.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(root);
    for (const element of root.children) observer?.observe(element);
    for (const element of main?.children ?? []) observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The nav follows the section in view, and blocks reveal quietly as they arrive
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const revealables = Array.from(root.querySelectorAll<HTMLElement>('.reveal'));
    if (typeof IntersectionObserver === 'undefined') {
      revealables.forEach((el) => {
        el.dataset.shown = 'true';
      });
      return;
    }
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.shown = 'true';
          reveal.unobserve(entry.target);
        }
      },
      { root, rootMargin: '0px 0px -8% 0px' },
    );
    revealables.forEach((el) => reveal.observe(el));
    return () => reveal.disconnect();
  }, []);

  const open3d = () => {
    if (detectWebGLSupport() === 'none') {
      openClassic('no-webgl');
    } else {
      enterPortfolio('sobre-mi');
    }
  };
  const scrollToId = (id: string) => {
    const root = scrollerRef.current;
    const target = document.getElementById(id);
    if (root && target) scrollWithin(root, target, !readPrefersReducedMotion());
  };
  const scrollToSection = (id: ClassicSectionId) => scrollToId(sectionDomId(id));

  // In-page links (nav, skip link, CTAs) scroll this container only and keep
  // the URL clean; the default fragment jump also scrolled the document
  const onPageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    if (!link || !id || !document.getElementById(id)) return;
    event.preventDefault();
    scrollToId(id);
    if (id === 'contacto-formulario') {
      document.getElementById('cf-name')?.focus({ preventScroll: true });
    }
  };

  const navLinks = (className: string) =>
    CLASSIC_SECTIONS.map((section) => (
      <li key={section.id} className="shrink-0">
        <a
          href={`#${sectionDomId(section.id)}`}
          aria-current={active === section.id ? 'true' : undefined}
          className={className}
        >
          {section.label[locale]}
        </a>
      </li>
    ));

  return (
    // Delegated handler for in-page anchors; the anchors themselves stay keyboard operable
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      ref={scrollerRef}
      onClick={onPageClick}
      className="classic h-dvh w-full overflow-y-auto bg-[var(--bg-stage)] text-[var(--text-primary)]"
    >
      <a href="#clasica-contenido" className="skip-link">
        {t.skip}
      </a>

      <header className="classic-header sticky top-0 z-20 border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 max-[359px]:gap-2 max-[359px]:px-2 sm:px-8 lg:py-4">
          <button
            type="button"
            onClick={returnToLanding}
            aria-label={`JC, ${PROFILE.shortName}, ${locale === 'es' ? 'volver a la portada' : 'back to the cover'}`}
            className="studio-press flex min-h-9 min-w-0 items-center gap-2.5 rounded-[6px] text-left"
          >
            <span
              aria-hidden="true"
              translate="no"
              className="shrink-0 font-monogram text-[1.375rem] italic leading-none text-[var(--accent-primary)]"
            >
              JC
            </span>
            <span className="hidden truncate font-display text-base font-medium tracking-tight sm:block">
              {PROFILE.shortName}
            </span>
          </button>

          <nav aria-label={t.nav} className="hidden lg:block">
            <ul className="flex items-center gap-1">{navLinks('classic-nav-link rounded-[4px] px-2.5 py-1.5 text-sm')}</ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 max-[359px]:gap-1 sm:gap-2">
            {canTry3d && (
              <button
                type="button"
                onClick={open3d}
                aria-label={t.open3d}
                className="studio-cta studio-press inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-xs font-semibold"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.open3d}</span>
              </button>
            )}
            <SoundToggle />
            <MotionToggle />
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </div>

        {/* Narrow screens: the same sections as a strip that scrolls sideways */}
        <nav aria-label={`${t.nav} (${locale === 'es' ? 'móvil' : 'mobile'})`} className="lg:hidden">
          <ul className="classic-nav-strip mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 sm:px-8">
            {navLinks('classic-nav-link flex items-center rounded-[4px] px-2.5 py-1.5 text-sm')}
          </ul>
        </nav>
        <div aria-hidden="true" className="classic-progress">
          <span ref={progressRef} />
        </div>
      </header>

      {noticeInfo && (
        <div role="status" className="mx-auto mt-6 max-w-6xl px-4 sm:px-8">
          <p className="flex flex-col gap-3 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span>{noticeInfo.text[locale]}</span>
            {noticeInfo.action && (
              <button
                type="button"
                // After a scene failure only a reload clears the failed loaders
                onClick={notice === 'scene-error' ? reloadInto3d : open3d}
                className="studio-control studio-press shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-medium"
              >
                {noticeInfo.action[locale]}
              </button>
            )}
          </p>
        </div>
      )}

      <main id="clasica-contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 outline-none sm:px-8">
        <section aria-labelledby="clasica-titulo" className="grid items-center gap-10 pt-12 pb-12 sm:pt-16 lg:grid-cols-12 lg:pb-16">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border-control)] px-3 py-1 text-xs text-[var(--text-secondary)]">
              <span aria-hidden="true" className="classic-status-dot" />
              {t.status}
            </p>
            <p className="mt-6 font-mono text-sm text-[var(--accent-primary)]">{t.hello}</p>
            <h1
              id="clasica-titulo"
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 font-display text-[clamp(3rem,8vw,6.125rem)] leading-[0.95] font-medium tracking-[-0.02em] outline-none"
            >
              {PROFILE.shortName}
            </h1>
            <p className="mt-5 text-lg font-medium sm:text-xl">{PROFILE.role[locale]}</p>
            <p className="mt-3 max-w-[60ch] leading-relaxed text-[var(--text-secondary)]">{PROFILE.summary[locale]}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={`#${sectionDomId('proyectos')}`}
                className="studio-cta studio-press inline-flex items-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-semibold"
              >
                {t.viewProjects}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={openResumeModal}
                aria-haspopup="dialog"
                className="studio-control studio-press inline-flex items-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-medium"
              >
                <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                {t.downloadCv}
              </button>
              <span className="flex items-center gap-1.5">
                {socials.map(({ href, label, Icon }) => (
                  <ExternalLink key={label} href={href} locale={locale} className="studio-control studio-press grid h-10 w-10 place-items-center rounded-[6px]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">{label}</span>
                  </ExternalLink>
                ))}
                <a
                  href="#contacto-formulario"
                  title={t.email}
                  className="studio-control studio-press grid h-10 w-10 place-items-center rounded-[6px]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{t.email}</span>
                </a>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ClassicTerminal locale={locale} canTry3d={canTry3d} />
          </div>

          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-4 lg:col-span-12">
            {stats.map((stat) => (
              <li key={stat.label} className="flex">
                <a
                  href={`#${sectionDomId(stat.target)}`}
                  className="classic-stat-link w-full px-5 py-4"
                >
                  <span className="mt-1 text-xs text-[var(--text-secondary)]">{stat.label}</span>
                  <span className="font-display text-3xl font-medium tabular-nums sm:text-4xl">{stat.value}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id={sectionDomId('sobre-mi')} aria-labelledby="clasica-sobre-mi-title" className="classic-section">
          <SectionHeading id="sobre-mi" index={1} title={t.aboutTitle} lead={t.aboutLead} />
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="reveal space-y-4 leading-relaxed lg:col-span-5">
              <p>{PROFILE.summary[locale]}</p>
              <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  {profile.organization[locale]}
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  {PROFILE.location}
                </li>
                <li className="flex items-center gap-2">
                  <Languages className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  {PROFILE.languages[locale]}
                </li>
              </ul>
            </div>
            <div className="lg:col-span-7">
              <h3 className="reveal font-mono text-xs text-[var(--text-secondary)]">{t.linesTitle}</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {profile.highlights[locale].map((line, idx) => (
                  <li key={line} className="classic-card reveal p-4 text-sm leading-relaxed">
                    <span aria-hidden="true" className="mb-2 block font-mono text-xs text-[var(--accent-primary)]">
                      0{idx + 1}
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id={sectionDomId('experiencia')} aria-labelledby="clasica-experiencia-title" className="classic-section">
          <SectionHeading id="experiencia" index={2} title={t.expTitle} lead={t.expLead} />
          <ol className="space-y-12">
            {experience.map((job) => (
              <li key={job.id} className="reveal grid gap-3 sm:grid-cols-[11rem_1fr] sm:gap-8">
                <p className="font-mono text-xs text-[var(--text-secondary)] sm:pt-1.5">{job.period[locale]}</p>
                <article aria-labelledby={`job-${job.id}`} className="classic-timeline-item">
                  <p className="flex items-center gap-2 text-sm text-[var(--accent-primary)]">
                    <Briefcase className="h-4 w-4" aria-hidden="true" />
                    {job.organization[locale]}
                  </p>
                  <h3 id={`job-${job.id}`} className="mt-1 font-display text-2xl font-medium">
                    {job.title[locale]}
                  </h3>
                  <p className="mt-3 max-w-[70ch] leading-relaxed text-[var(--text-secondary)]">{job.summary[locale]}</p>
                  <ul className="mt-4 max-w-[70ch] space-y-2 text-sm leading-relaxed">
                    {job.highlights[locale].map((item) => (
                      <li key={item} className="classic-bullet">
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4">
                    <Chips items={job.stack.map((tech) => stackLabel(tech, locale))} label={t.technologies} />
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </section>

        <section id={sectionDomId('proyectos')} aria-labelledby="clasica-proyectos-title" className="classic-section">
          <SectionHeading id="proyectos" index={3} title={t.projectsTitle} lead={t.projectsLead} />

          <article aria-labelledby="proj-this-site" className="classic-card reveal mb-6 grid overflow-hidden lg:grid-cols-2">
            <div className="classic-featured-media grid place-items-center p-5 sm:p-10">
              <SetupIllustration
                sizes="(min-width: 1024px) 40vw, 90vw"
                alt={
                  locale === 'es'
                    ? 'Render del escritorio del recorrido 3D: monitor con código, pantalla de telemetría y lámpara de arquitecto.'
                    : 'Render of the 3D tour desk: code monitor, telemetry display and architect lamp.'
                }
                loading="lazy"
                className="h-auto w-full"
              />
            </div>
            <div className="flex flex-col p-5 sm:p-7">
              <p className="flex items-center gap-2 font-mono text-[11px] text-[var(--accent-primary)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.featured} · 2026
              </p>
              <h3 id="proj-this-site" className="mt-2 font-display text-2xl font-medium leading-snug sm:text-3xl">
                {t.thisSite}: {site.title[locale]}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">{site.summary[locale]}</p>
              <ul className="mt-4 space-y-1.5 text-sm leading-relaxed">
                {site.highlights[locale].slice(0, 4).map((item) => (
                  <li key={item} className="classic-bullet">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                <Chips items={site.stack.map((tech) => stackLabel(tech, locale))} label={t.technologies} />
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                {canTry3d && (
                  <button
                    type="button"
                    onClick={() => enterPortfolio('proyectos')}
                    className="studio-cta studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <Box className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.open3d}
                  </button>
                )}
                <ExternalLink href={PROFILE.repoUrl} locale={locale} className={SMALL_BUTTON}>
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.repo}
                  <span className="sr-only">: {t.thisSite}</span>
                </ExternalLink>
                <ExternalLink href={PROFILE.portfolioUrl} locale={locale} className={SMALL_BUTTON}>
                  GitHub Pages
                </ExternalLink>
              </div>
            </div>
          </article>

          <div
            role="group"
            aria-label={t.filterLabel}
            className="mb-5 flex flex-wrap items-center gap-2"
          >
            {DOMAIN_ORDER.map((id) => {
              const count = id === 'all' ? PROJECT_CASES.length : PROJECT_CASES.filter((study) => study.domain === id).length;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={domain === id}
                  onClick={() => {
                    if (id === domain) projectListRef.current?.scrollTo?.({ top: 0, behavior: 'instant' });
                    setDomain(id);
                  }}
                  className="classic-filter studio-press"
                >
                  <span>{t.filters[id]}</span>
                  <span className="classic-filter__count tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <div
            ref={projectListRef}
            role="region"
            aria-label={t.projectList}
            // The scrollable region needs keyboard focus for native scrolling.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className="classic-project-list"
          >
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              {visibleCases.map((study) => (
                <ProjectCard key={study.id} study={study} locale={locale} />
              ))}
            </div>
          </div>

          <p className="reveal mt-8 text-center">
            <ExternalLink
              href={`${PROFILE.githubUrl}?tab=repositories`}
              locale={locale}
              className="landing-text-link inline-flex items-center gap-1.5 text-sm font-medium"
            >
              <FolderGit className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              {t.moreRepos}
            </ExternalLink>
          </p>
        </section>

        <section id={sectionDomId('habilidades')} aria-labelledby="clasica-habilidades-title" className="classic-section">
          <SectionHeading id="habilidades" index={4} title={t.skillsTitle} lead={t.skillsLead} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SKILL_GROUPS.map((group) => (
              <div key={group.id} className="classic-card reveal p-5">
                <h3 className="flex items-center gap-2 font-medium">
                  <Layers className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  {group.title[locale]}
                </h3>
                <div className="mt-3">
                  <Chips items={group.items} label={group.title[locale]} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id={sectionDomId('formacion')} aria-labelledby="clasica-formacion-title" className="classic-section">
          <SectionHeading id="formacion" index={5} title={t.eduTitle} lead={t.eduLead} />
          <ol className="grid gap-3 md:grid-cols-2">
            {education.map((entry, idx) => (
              <li key={entry.rest} className="classic-card reveal flex gap-4 p-4">
                <span className="font-mono text-sm tabular-nums text-[var(--accent-primary)]">{entry.lead}</span>
                <span className="flex items-start gap-2 text-sm leading-relaxed">
                  {idx === 0 ? (
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                  ) : (
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                  )}
                  {entry.rest}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id={sectionDomId('contacto')} aria-labelledby="clasica-contacto-title" className="classic-section classic-section--story">
          <WorkTogether locale={locale} scrollerRef={scrollerRef} headingId="clasica-contacto-title" />

          {/* The form follows the story straight away; the details sit side by side below it */}
          <div className="reveal pt-4">
            <ContactForm locale={locale} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="classic-card reveal flex flex-col p-5 sm:p-6">
              <h3 className="font-mono text-xs text-[var(--text-secondary)]">{t.info}</h3>
              <dl className="mb-5 mt-3 divide-y divide-[var(--border-subtle)]">
                {[
                  {
                    Icon: Mail,
                    label: t.email,
                    value: (
                      <>
                        <a href={`mailto:${PROFILE.email}`} translate="no" className="landing-text-link inline-flex items-center">
                          {PROFILE.email}
                        </a>
                        <CopyValueButton value={PROFILE.email} label={t.email.toLowerCase()} locale={locale} />
                      </>
                    ),
                  },
                  {
                    Icon: Linkedin,
                    label: 'LinkedIn',
                    value: (
                      <ExternalLink href={PROFILE.linkedinUrl} locale={locale} translate="no" className="landing-text-link inline-flex items-center">
                        {linkedinHandle}
                      </ExternalLink>
                    ),
                  },
                  {
                    Icon: Github,
                    label: 'GitHub',
                    value: (
                      <ExternalLink href={PROFILE.githubUrl} locale={locale} translate="no" className="landing-text-link inline-flex items-center">
                        {githubHandle}
                      </ExternalLink>
                    ),
                  },
                  {
                    Icon: MapPin,
                    label: t.location,
                    value: `${PROFILE.location}, ${t.modalityValue}`,
                  },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="classic-info-row flex flex-wrap items-center justify-between gap-2 py-3">
                    <dt className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                      <Icon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="flex items-center gap-1.5 text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={openResumeModal}
                  aria-haspopup="dialog"
                  className="studio-control studio-press inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-medium"
                >
                  <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  {t.resume} (PDF)
                </button>
              </div>
            </div>

            <div className="classic-card reveal flex flex-col p-5 sm:p-6">
              <h3 className="font-mono text-xs text-[var(--text-secondary)]">{t.references}</h3>
              <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
                {references.map((ref) => (
                  <li key={ref.lead} className="py-3">
                    <p className="font-medium">{ref.lead}</p>
                    <p className="text-sm text-[var(--text-secondary)]">{ref.rest}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-3 text-xs text-[var(--text-secondary)]">{t.referencesNote}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pt-8 pb-24 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-display text-base text-[var(--text-primary)]">{PROFILE.shortName}</p>
            <p className="mt-1 text-xs">
              © 2026 {PROFILE.fullName}. {t.footer}
            </p>
          </div>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <li className="flex">
              <button type="button" onClick={returnToLanding} className="classic-footer-link">
                {t.home}
              </button>
            </li>
            <li className="flex">
              <ExternalLink href={PROFILE.repoUrl} locale={locale} className="classic-footer-link">
                {t.code}
              </ExternalLink>
            </li>
            <li className="flex">
              <PrivacyPolicyLink locale={locale} className="classic-footer-link" />
            </li>
            <li className="flex items-center gap-2">
              {socials.map(({ href, label, Icon }) => (
                <ExternalLink key={label} href={href} locale={locale} className="studio-control studio-press grid h-9 w-9 place-items-center rounded-[6px]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </ExternalLink>
              ))}
            </li>
          </ul>
        </div>
      </footer>

      <button
        type="button"
        onClick={() => {
          scrollerRef.current?.scrollTo({ top: 0, behavior: readPrefersReducedMotion() ? 'instant' : 'smooth' });
          headingRef.current?.focus({ preventScroll: true });
        }}
        aria-label={t.backToTop}
        title={t.backToTop}
        data-visible={showTop && !chatOpen ? 'true' : 'false'}
        className="classic-top-btn studio-control studio-press"
        {...inertWhen(!showTop || chatOpen)}
      >
        <ArrowRight className="h-4 w-4 -rotate-90 text-[var(--accent-primary)]" aria-hidden="true" />
      </button>

      <ChatLauncher
        locale={locale}
        onOpenChange={setChatOpen}
        onSection={(station: StationId) => scrollToSection(station)}
        onCompose={() => {
          scrollToId('contacto-formulario');
          if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
          focusTimerRef.current = window.setTimeout(
            () => document.getElementById('cf-name')?.focus({ preventScroll: true }),
            450,
          );
        }}
      />
    </div>
  );
}

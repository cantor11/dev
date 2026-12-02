import { type ReactNode, useEffect, useRef, useState } from 'react';
import '@/pages/classic/classic.css';
import {
  ArrowRight,
  ArrowUpRight,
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
import { NewTabHint } from '@/components/a11y/NewTabHint';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { LocaleToggle, MotionToggle, ThemeToggle } from '@/components/ui/PageToggles';
import {
  type CaseStudy,
  type Locale,
  type StationId,
  NODE_DETAILS,
  PROFILE,
  SKILL_GROUPS,
  stackLabel,
} from '@/data/portfolioData';
import { type ClassicNotice, usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';
import { scrollWithin } from '@/utils/documentScroll';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { reloadInto3d } from '@/utils/recovery';
import { detectWebGLSupport } from '@/utils/webglSupport';
import { ChatLauncher } from '@/pages/classic/ChatLauncher';
import { ClassicTerminal } from '@/pages/classic/ClassicTerminal';
import { ContactForm } from '@/pages/classic/ContactForm';
import { WorkTogether } from '@/pages/classic/WorkTogether';

type SectionId = 'sobre-mi' | 'experiencia' | 'proyectos' | 'habilidades' | 'formacion' | 'contacto';

const SECTIONS: { id: SectionId; label: Record<Locale, string> }[] = [
  { id: 'sobre-mi', label: { es: 'Sobre mí', en: 'About' } },
  { id: 'experiencia', label: { es: 'Experiencia', en: 'Experience' } },
  { id: 'proyectos', label: { es: 'Proyectos', en: 'Projects' } },
  { id: 'habilidades', label: { es: 'Habilidades', en: 'Skills' } },
  { id: 'formacion', label: { es: 'Formación', en: 'Education' } },
  { id: 'contacto', label: { es: 'Contacto', en: 'Contact' } },
];

const COPY = {
  es: {
    skip: 'Saltar al contenido',
    nav: 'Secciones',
    home: 'Portada',
    open3d: 'Ver en 3D',
    resume: 'Hoja de vida',
    status: 'Noveno semestre aprobado · Software, datos y agentes de IA',
    hello: 'Hola, soy',
    viewProjects: 'Ver proyectos',
    downloadCv: 'Descargar hoja de vida',
    stats: [
      { value: '2', label: 'experiencias profesionales' },
      { value: '6', label: 'proyectos con código público' },
      { value: '10', label: 'formaciones entre 2021 y 2026' },
      { value: 'B2', label: 'nivel de inglés' },
    ],
    aboutTitle: 'Sobre mí',
    aboutLead: 'Ingeniería de Sistemas con foco en software, datos e inteligencia artificial.',
    linesTitle: 'Líneas de trabajo',
    expTitle: 'Experiencia',
    expLead: 'Prácticas y servicios profesionales, del pipeline de datos a la app móvil.',
    projectsTitle: 'Proyectos',
    projectsLead: 'Casos con código abierto: problema, rol, qué construí y resultado.',
    featured: 'Proyecto destacado',
    thisSite: 'Este portafolio',
    role: 'Rol',
    built: 'Qué construí',
    result: 'Resultado',
    repo: 'Código',
    demo: 'Demo',
    moreRepos: 'Más repositorios en GitHub',
    skillsTitle: 'Habilidades',
    skillsLead: 'Las herramientas que nombra la hoja de vida, agrupadas por dominio.',
    eduTitle: 'Formación',
    eduLead: 'Universidad, bootcamps y certificaciones, del más reciente al más antiguo.',
    contactTitle: 'Contacto',
    contactLead: 'La forma más rápida es el correo. También estoy en LinkedIn.',
    write: 'Escribir correo',
    subject: 'Contacto desde tu portafolio',
    info: 'Información',
    email: 'Correo',
    location: 'Ubicación',
    modalityValue: 'remoto o híbrido',
    references: 'Referencias profesionales',
    referencesNote: 'Sus teléfonos están en la hoja de vida en PDF.',
    footer: 'Versión sin 3D del portafolio; la misma información vive en el recorrido 3D.',
    code: 'Código del sitio',
    technologies: 'Tecnologías',
  },
  en: {
    skip: 'Skip to content',
    nav: 'Sections',
    home: 'Cover',
    open3d: 'View in 3D',
    resume: 'Resume',
    status: '9th semester completed · Software, data and AI agents',
    hello: "Hi, I'm",
    viewProjects: 'View projects',
    downloadCv: 'Download resume',
    stats: [
      { value: '2', label: 'professional roles' },
      { value: '6', label: 'projects with public code' },
      { value: '10', label: 'programs from 2021 to 2026' },
      { value: 'B2', label: 'English level' },
    ],
    aboutTitle: 'About',
    aboutLead: 'Systems Engineering focused on software, data and artificial intelligence.',
    linesTitle: 'Lines of work',
    expTitle: 'Experience',
    expLead: 'Internship and professional services, from data pipelines to a mobile app.',
    projectsTitle: 'Projects',
    projectsLead: 'Open-source cases: problem, role, what I built and the result.',
    featured: 'Featured project',
    thisSite: 'This portfolio',
    role: 'Role',
    built: 'What I built',
    result: 'Result',
    repo: 'Code',
    demo: 'Demo',
    moreRepos: 'More repositories on GitHub',
    skillsTitle: 'Skills',
    skillsLead: 'The tools named in the resume, grouped by domain.',
    eduTitle: 'Education',
    eduLead: 'University, bootcamps and certifications, newest first.',
    contactTitle: 'Contact',
    contactLead: 'Email is the fastest way. I am also on LinkedIn.',
    write: 'Write an email',
    subject: 'Contact from your portfolio',
    info: 'Information',
    email: 'Email',
    location: 'Location',
    modalityValue: 'remote or hybrid',
    references: 'Professional references',
    referencesNote: 'Their phone numbers are in the PDF resume.',
    footer: 'Version without 3D of the portfolio; the same information lives in the 3D tour.',
    code: 'Site source code',
    technologies: 'Technologies',
  },
} as const;

const NOTICES: Record<Exclude<ClassicNotice, 'none'>, { text: Record<Locale, string>; action?: Record<Locale, string> }> = {
  'no-webgl': {
    text: {
      es: 'Este navegador no ofrece WebGL2, por eso se abrió la versión sin 3D. El contenido es el mismo.',
      en: 'This browser does not offer WebGL2, so the version without 3D opened instead. The content is the same.',
    },
  },
  software: {
    text: {
      es: 'Este equipo dibujaría la escena 3D sin aceleración gráfica y se sentiría lenta, por eso se abrió la versión sin 3D.',
      en: 'This device would draw the 3D scene without graphics acceleration and it would feel slow, so the version without 3D opened instead.',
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

const sectionDomId = (id: SectionId) => `clasica-${id}`;

/** "2026 · Programa en Institución." into year and text. */
function splitYear(entry: string): { year: string; text: string } {
  const [year, ...rest] = entry.split(' · ');
  return { year, text: rest.join(' · ').replace(/\.$/, '') };
}

/** "Nombre · Cargo en Empresa." into name and detail. */
function splitReference(entry: string): { name: string; detail: string } {
  const [name, ...rest] = entry.split(' · ');
  return { name, detail: rest.join(' · ').replace(/\.$/, '') };
}

function SectionHeading({ id, index, title, lead }: { id: SectionId; index: number; title: string; lead: string }) {
  return (
    <header className="reveal mb-10 max-w-2xl">
      <p className="font-mono text-xs text-[var(--accent-primary)]">0{index}</p>
      <h2 id={`${sectionDomId(id)}-title`} className="mt-1 font-display text-4xl font-medium tracking-tight sm:text-5xl">
        {title}
      </h2>
      <p className="mt-3 leading-relaxed text-[var(--text-secondary)]">{lead}</p>
    </header>
  );
}

function Chips({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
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

function OutLink({ href, children, locale, className }: { href: string; children: ReactNode; locale: Locale; className: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className={className}>
      {children}
      <NewTabHint locale={locale} />
    </a>
  );
}

const SMALL_BUTTON = 'studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium';

function ProjectCard({ study, locale }: { study: CaseStudy; locale: Locale }) {
  const t = COPY[locale];
  return (
    <article aria-labelledby={`proj-${study.id}`} className="classic-card reveal flex flex-col p-5 sm:p-6">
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
        <OutLink href={study.repoUrl} locale={locale} className={SMALL_BUTTON}>
          <Github className="h-3.5 w-3.5" aria-hidden="true" />
          {t.repo}
          <span className="sr-only">: {study.title[locale]}</span>
        </OutLink>
        {study.demoUrl && (
          <OutLink href={study.demoUrl} locale={locale} className={SMALL_BUTTON}>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            {t.demo}
            <span className="sr-only">: {study.title[locale]}</span>
          </OutLink>
        )}
      </div>
    </article>
  );
}

/**
 * The portfolio as a conventional one-page site, for anyone who prefers to
 * read (recruiters in a hurry, screen readers, devices without WebGL2):
 * sticky navigation that follows the current section, hero with calls to
 * action and key figures, about, experience timeline, project cards, skills
 * by domain, education and contact. Everything comes from the same data as
 * the 3D cards, so both versions always say the same thing.
 */
export function ClassicPage() {
  const locale = usePortfolioStore((s) => s.locale);
  const notice = usePortfolioStore((s) => s.classicNotice);
  const returnToLanding = usePortfolioStore((s) => s.returnToLanding);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const [active, setActive] = useState<SectionId>('sobre-mi');

  useEffect(
    () => () => {
      if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    },
    [],
  );
  const progressRef = useRef<HTMLSpanElement>(null);
  const t = COPY[locale];
  const canTry3d = detectWebGLSupport() !== 'none';
  const noticeInfo = notice === 'none' ? null : NOTICES[notice];

  const profile = NODE_DETAILS['workstation-hero'];
  const experience = [NODE_DETAILS['uplanner-rack'], NODE_DETAILS['gss-mobile']];
  const site = NODE_DETAILS['projects-web3d'];
  const cases = NODE_DETAILS['projects-data'].cases ?? [];
  const education = NODE_DETAILS['certifications-totem'].highlights[locale].map(splitYear);
  const references = NODE_DETAILS['contact-terminal'].highlights[locale].map(splitReference);
  const mailto = `mailto:${PROFILE.email}?subject=${encodeURIComponent(t.subject)}`;
  const socials = [
    { href: PROFILE.githubUrl, label: 'GitHub', Icon: Github },
    { href: PROFILE.linkedinUrl, label: 'LinkedIn', Icon: Linkedin },
  ];

  // Arriving here is a change of context: move focus to the page heading
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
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

  // Current section: the last one whose top has passed 40% of the viewport
  // (the first one while the hero is in view), recomputed once per frame
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = root.getBoundingClientRect().top + root.clientHeight * 0.4;
      let current: SectionId = SECTIONS[0].id;
      for (const section of SECTIONS) {
        const el = document.getElementById(sectionDomId(section.id));
        if (el && el.getBoundingClientRect().top <= line) current = section.id;
      }
      setActive(current);
      const max = root.scrollHeight - root.clientHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      root.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const scrollToId = (id: string) => {
    const root = scrollerRef.current;
    const target = document.getElementById(id);
    if (root && target) scrollWithin(root, target, !readPrefersReducedMotion());
  };
  const scrollToSection = (id: SectionId) => scrollToId(sectionDomId(id));

  // In-page links (nav, skip link, CTAs) scroll this container only and keep
  // the URL clean; the default fragment jump also scrolled the document
  const onPageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    if (!link || !id || !document.getElementById(id)) return;
    event.preventDefault();
    scrollToId(id);
  };

  const navLinks = (className: string) =>
    SECTIONS.map((section) => (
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

      {/* ---------- Navigation ---------- */}
      <header className="classic-header sticky top-0 z-20 border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={returnToLanding}
            aria-label={`${PROFILE.shortName}, ${locale === 'es' ? 'volver a la portada' : 'back to the cover'}`}
            className="studio-press flex min-h-9 min-w-0 items-center gap-2.5 rounded-[6px] text-left"
          >
            <span
              aria-hidden="true"
              className="shrink-0 font-display text-[1.375rem] italic leading-none text-[var(--accent-primary)]"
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canTry3d && notice !== 'software' && notice !== 'scene-error' && (
              <button
                type="button"
                onClick={() => enterPortfolio('sobre-mi')}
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

      <main id="clasica-contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 outline-none sm:px-8">
        {/* ---------- Hero ---------- */}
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
              className="mt-2 font-display text-[clamp(3rem,8vw,5.75rem)] leading-[0.95] font-medium tracking-[-0.02em] outline-none"
            >
              {PROFILE.shortName}
            </h1>
            <p className="mt-5 text-lg sm:text-xl">{PROFILE.role[locale]}</p>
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
                  <OutLink key={label} href={href} locale={locale} className="studio-control studio-press grid h-10 w-10 place-items-center rounded-[6px]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">{label}</span>
                  </OutLink>
                ))}
                <a href={mailto} className="studio-control studio-press grid h-10 w-10 place-items-center rounded-[6px]">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{t.email}</span>
                </a>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ClassicTerminal locale={locale} canTry3d={canTry3d} />
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-4 lg:col-span-12">
            {t.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse bg-[var(--bg-surface)] px-5 py-4">
                <dt className="mt-1 text-xs text-[var(--text-secondary)]">{stat.label}</dt>
                <dd className="font-display text-3xl font-medium sm:text-4xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------- About ---------- */}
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

        {/* ---------- Experience ---------- */}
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

        {/* ---------- Projects ---------- */}
        <section id={sectionDomId('proyectos')} aria-labelledby="clasica-proyectos-title" className="classic-section">
          <SectionHeading id="proyectos" index={3} title={t.projectsTitle} lead={t.projectsLead} />

          <article aria-labelledby="proj-this-site" className="classic-card reveal mb-6 grid overflow-hidden lg:grid-cols-2">
            <div className="classic-featured-media grid place-items-center p-5 sm:p-10">
              <img
                src={withBase('images/landing/estudio-setup-800.webp')}
                srcSet={`${withBase('images/landing/estudio-setup-800.webp')} 800w, ${withBase('images/landing/estudio-setup-1600.webp')} 1600w`}
                sizes="(min-width: 1024px) 40vw, 90vw"
                width={1600}
                height={1184}
                alt={
                  locale === 'es'
                    ? 'Render del escritorio del recorrido 3D: monitor con código, pantalla de telemetría y lámpara de arquitecto.'
                    : 'Render of the 3D tour desk: code monitor, telemetry display and architect lamp.'
                }
                loading="lazy"
                decoding="async"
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
                <OutLink href={PROFILE.repoUrl} locale={locale} className={SMALL_BUTTON}>
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.repo}
                  <span className="sr-only">: {t.thisSite}</span>
                </OutLink>
              </div>
            </div>
          </article>

          <div className="grid gap-6 md:grid-cols-2">
            {cases.map((study) => (
              <ProjectCard key={study.id} study={study} locale={locale} />
            ))}
          </div>

          <p className="reveal mt-8 text-center">
            <OutLink
              href="https://github.com/cantor11?tab=repositories"
              locale={locale}
              className="landing-text-link inline-flex items-center gap-1.5 text-sm font-medium"
            >
              <FolderGit className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              {t.moreRepos}
            </OutLink>
          </p>
        </section>

        {/* ---------- Skills ---------- */}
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

        {/* ---------- Education ---------- */}
        <section id={sectionDomId('formacion')} aria-labelledby="clasica-formacion-title" className="classic-section">
          <SectionHeading id="formacion" index={5} title={t.eduTitle} lead={t.eduLead} />
          <ol className="grid gap-3 md:grid-cols-2">
            {education.map((entry, idx) => (
              <li key={entry.text} className="classic-card reveal flex gap-4 p-4">
                <span className="font-mono text-sm text-[var(--accent-primary)]">{entry.year}</span>
                <span className="flex items-start gap-2 text-sm leading-relaxed">
                  {idx === 0 ? (
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                  ) : (
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                  )}
                  {entry.text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- Contact: scrollytelling, then the form ---------- */}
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
                <div className="classic-info-row flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Mail className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    {t.email}
                  </dt>
                  <dd className="flex items-center gap-1.5 text-sm">
                    <a href={`mailto:${PROFILE.email}`} className="landing-text-link inline-flex items-center">
                      {PROFILE.email}
                    </a>
                    <CopyValueButton value={PROFILE.email} label={t.email.toLowerCase()} locale={locale} />
                  </dd>
                </div>
                <div className="classic-info-row flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Linkedin className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    LinkedIn
                  </dt>
                  <dd className="text-sm">
                    <OutLink href={PROFILE.linkedinUrl} locale={locale} className="landing-text-link inline-flex items-center">
                      /in/junior-cantor-arevalo
                    </OutLink>
                  </dd>
                </div>
                <div className="classic-info-row flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Github className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    GitHub
                  </dt>
                  <dd className="text-sm">
                    <OutLink href={PROFILE.githubUrl} locale={locale} className="landing-text-link inline-flex items-center">
                      /cantor11
                    </OutLink>
                  </dd>
                </div>
                <div className="classic-info-row flex flex-wrap items-center justify-between gap-2 py-3">
                  <dt className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <MapPin className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    {t.location}
                  </dt>
                  <dd className="text-sm">
                    {PROFILE.location}, {t.modalityValue}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={openResumeModal}
                aria-haspopup="dialog"
                className="studio-control studio-press mt-auto inline-flex items-center gap-2 self-start rounded-[6px] px-4 py-2 text-sm font-medium"
              >
                <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                {t.resume} (PDF)
              </button>
            </div>

            <div className="classic-card reveal flex flex-col p-5 sm:p-6">
              <h3 className="font-mono text-xs text-[var(--text-secondary)]">{t.references}</h3>
              <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
                {references.map((ref) => (
                  <li key={ref.name} className="py-3">
                    <p className="font-medium">{ref.name}</p>
                    <p className="text-sm text-[var(--text-secondary)]">{ref.detail}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-3 text-xs text-[var(--text-secondary)]">{t.referencesNote}</p>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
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
              <OutLink href={PROFILE.repoUrl} locale={locale} className="classic-footer-link">
                {t.code}
              </OutLink>
            </li>
            <li className="flex items-center gap-2">
              {socials.map(({ href, label, Icon }) => (
                <OutLink key={label} href={href} locale={locale} className="studio-control studio-press grid h-9 w-9 place-items-center rounded-[6px]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </OutLink>
              ))}
            </li>
          </ul>
        </div>
      </footer>

      <ChatLauncher
        locale={locale}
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

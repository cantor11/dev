import { PROJECT_CASES } from '@/data/projectCases';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { NODE_DETAILS, SKILL_GROUPS } from '@/data/portfolioDetails';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

interface Line {
  id: number;
  kind: 'command' | 'output' | 'accent';
  text: string;
}

interface ClassicTerminalProps {
  locale: Locale;
  canTry3d: boolean;
}

/** Suggested commands, named in the active language (both names always work). */
const SUGGESTED: Record<Locale, readonly string[]> = {
  es: ['help', 'whoami', 'proyectos', 'stack', 'contacto', 'cv'],
  en: ['help', 'whoami', 'projects', 'stack', 'contact', 'cv'],
};
const MAX_LINES = 60;

const TEXT = {
  es: {
    title: 'junior@portafolio: ~',
    label: 'Escribe un comando de la consola',
    hint: 'Prueba un comando:',
    placeholder: 'escribe help y Enter',
    help: [
      'Comandos disponibles:',
      '  whoami       quién soy',
      '  sobre        resumen profesional',
      '  experiencia  dónde he trabajado',
      '  proyectos    casos con código público',
      '  stack        herramientas por dominio',
      '  contacto     cómo escribirme',
      '  cv           descargar la hoja de vida',
      '  3d           abrir el recorrido 3D',
      '  tema | idioma | clear',
    ],
    notFound: (cmd: string) => `comando no encontrado: ${cmd}. Prueba "help".`,
    cv: 'Abriendo selector de hoja de vida (ES / EN)…',
    open3d: 'Abriendo el recorrido 3D…',
    no3d: 'Este navegador no tiene WebGL2: el recorrido 3D no está disponible aquí.',
    theme: 'Tema cambiado.',
    lang: 'Language switched to English.',
    sudo: `sudo: permiso denegado. Mejor escríbeme a ${PROFILE.email}`,
    goTo: (s: string) => `→ Ver la sección ${s} abajo.`,
  },
  en: {
    title: 'junior@portfolio: ~',
    label: 'Type a console command',
    hint: 'Try a command:',
    placeholder: 'type help and Enter',
    help: [
      'Available commands:',
      '  whoami       who I am',
      '  about        professional summary',
      '  experience   where I have worked',
      '  projects     cases with public code',
      '  stack        tools by domain',
      '  contact      how to reach me',
      '  cv           download the resume',
      '  3d           open the 3D tour',
      '  theme | lang | clear',
    ],
    notFound: (cmd: string) => `command not found: ${cmd}. Try "help".`,
    cv: 'Opening resume selector (EN / ES)…',
    open3d: 'Opening the 3D tour…',
    no3d: 'This browser has no WebGL2: the 3D tour is not available here.',
    theme: 'Theme switched.',
    lang: 'Idioma cambiado a español.',
    sudo: `sudo: permission denied. Better email me at ${PROFILE.email}`,
    goTo: (s: string) => `→ See the ${s} section below.`,
  },
} as const;

/** Spanish and English names lead to the same command. */
const ALIASES: Record<string, string> = {
  ayuda: 'help',
  '?': 'help',
  sobre: 'about',
  'sobre-mi': 'about',
  experiencia: 'experience',
  proyectos: 'projects',
  'ls proyectos': 'projects',
  'ls projects': 'projects',
  habilidades: 'stack',
  skills: 'stack',
  contacto: 'contact',
  'hoja de vida': 'cv',
  resume: 'cv',
  tema: 'theme',
  idioma: 'lang',
  language: 'lang',
  limpiar: 'clear',
  cls: 'clear',
};

/**
 * A small working console in the hero: a familiar, playful way to explore the
 * same content (commands answer from the portfolio data). The log is a polite
 * live region, the input is labelled, history moves with the arrow keys and
 * the opening `whoami` only types itself with full motion.
 */
export function ClassicTerminal({ locale, canTry3d }: ClassicTerminalProps) {
  const t = TEXT[locale];
  const toggleTheme = usePortfolioStore((s) => s.toggleTheme);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState('');
  const [typing, setTyping] = useState('');
  // The automatic opening line is not announced; the visitor's own commands are
  const [announce, setAnnounce] = useState(false);
  const history = useRef<string[]>([]);
  const historyIndex = useRef(-1);
  const nextId = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const enter3dTimerRef = useRef<number | null>(null);
  const userInteractedRef = useRef(false);
  const mountedLocaleRef = useRef(locale);

  useEffect(
    () => () => {
      if (enter3dTimerRef.current !== null) window.clearTimeout(enter3dTimerRef.current);
    },
    [],
  );

  const push = (kind: Line['kind'], text: string | readonly string[]) => {
    const items = (Array.isArray(text) ? text : [text]).map((line) => ({ id: nextId.current++, kind, text: line }));
    setLines((current) => [...current, ...items].slice(-MAX_LINES));
  };

  const answer = (raw: string, answerLocale = locale): string[] | null => {
    const cmd = ALIASES[raw] ?? raw;
    const profile = NODE_DETAILS['workstation-hero'];
    switch (cmd) {
      case 'help':
        return [...t.help];
      case 'whoami':
        return [`${PROFILE.fullName}`, PROFILE.role[answerLocale], `${PROFILE.location} · ${PROFILE.languages[answerLocale]}`];
      case 'about':
        return [PROFILE.summary[locale], profile.organization[locale]];
      case 'experience':
        return [
          ...[NODE_DETAILS['uplanner-rack'], NODE_DETAILS['gss-mobile']].map(
            (job) => `${job.period[locale]}  ${job.title[locale]} · ${job.organization[locale]}`,
          ),
          t.goTo(locale === 'es' ? 'Experiencia' : 'Experience'),
        ];
      case 'projects':
        return [
          ...PROJECT_CASES.map((study) => `${study.year}  ${study.title[locale]}`),
          t.goTo(locale === 'es' ? 'Proyectos' : 'Projects'),
        ];
      case 'stack':
        return SKILL_GROUPS.map((group) => `${group.title[locale]}: ${group.items.join(', ')}`);
      case 'contact':
        return [`email     ${PROFILE.email}`, `linkedin  ${PROFILE.linkedinUrl}`, `github    ${PROFILE.githubUrl}`];
      case 'cv':
        openResumeModal();
        return [t.cv];
      case '3d':
        if (!canTry3d) return [t.no3d];
        if (enter3dTimerRef.current !== null) window.clearTimeout(enter3dTimerRef.current);
        enter3dTimerRef.current = window.setTimeout(() => enterPortfolio('sobre-mi'), 500);
        return [t.open3d];
      case 'theme':
        toggleTheme();
        return [t.theme];
      case 'lang':
        toggleLocale();
        return [t.lang];
      default:
        if (cmd.startsWith('sudo')) return [t.sudo];
        return null;
    }
  };

  const run = (input: string, byVisitor = true) => {
    const raw = input.trim().toLowerCase();
    if (!raw) return;
    if (byVisitor) {
      userInteractedRef.current = true;
      setTyping('');
      setAnnounce(true);
    }
    history.current = [raw, ...history.current.filter((h) => h !== raw)].slice(0, 20);
    historyIndex.current = -1;
    if (raw === 'clear' || ALIASES[raw] === 'clear') {
      setLines([]);
      return;
    }
    push('command', raw);
    const output = answer(raw, byVisitor ? locale : usePortfolioStore.getState().locale);
    if (output) push('output', output);
    else push('accent', t.notFound(raw));
  };

  // Opening line: `whoami` types itself (or appears at once with reduced motion)
  useEffect(() => {
    const command = 'whoami';
    if (readPrefersReducedMotion()) {
      run(command, false);
      return;
    }
    let index = 0;
    const timers: number[] = [];
    const step = () => {
      if (userInteractedRef.current) return;
      index += 1;
      setTyping(command.slice(0, index));
      if (index < command.length) timers.push(window.setTimeout(step, 90));
      else
        timers.push(
          window.setTimeout(() => {
            setTyping('');
            if (!userInteractedRef.current) run(command, false);
          }, 280),
        );
    };
    timers.push(window.setTimeout(step, 700));
    return () => timers.forEach((id) => window.clearTimeout(id));
    // The opening line runs once; live locale updates below keep it translated
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the automatic opening `whoami` aligned if the visitor switches ES <-> EN live
  useEffect(() => {
    if (mountedLocaleRef.current === locale) return;
    mountedLocaleRef.current = locale;
    if (userInteractedRef.current) return;
    setLines((current) => {
      if (current.length === 0) return current;
      const localized = [PROFILE.fullName, PROFILE.role[locale], `${PROFILE.location} · ${PROFILE.languages[locale]}`];
      return [
        { id: nextId.current++, kind: 'command', text: 'whoami' },
        ...localized.map((text) => ({ id: nextId.current++, kind: 'output' as const, text })),
      ];
    });
  }, [locale]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [lines, typing]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    run(value);
    setValue('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const list = history.current;
    if (list.length === 0) return;
    historyIndex.current =
      event.key === 'ArrowUp'
        ? Math.min(list.length - 1, historyIndex.current + 1)
        : Math.max(-1, historyIndex.current - 1);
    setValue(historyIndex.current === -1 ? '' : list[historyIndex.current]);
  };

  return (
    <div className="classic-terminal" translate="no">
      <div className="classic-terminal__bar" aria-hidden="true">
        <span />
        <span />
        <span />
        <p>{t.title}</p>
      </div>
      {/* Clicking the window focuses the prompt, like a real terminal */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div className="classic-terminal__body" onClick={() => inputRef.current?.focus()}>
        <div
          ref={logRef}
          role="log"
          aria-live={announce ? 'polite' : 'off'}
          aria-label={t.title}
          className="classic-terminal__log"
        >
          {lines.map((line) => (
            <p key={line.id} className={`classic-terminal__line classic-terminal__line--${line.kind}`}>
              {line.kind === 'command' && <span aria-hidden="true">$ </span>}
              {line.text}
            </p>
          ))}
          {typing && (
            <p aria-hidden="true" className="classic-terminal__line classic-terminal__line--command">
              $ {typing}
              <span className="classic-terminal__caret" />
            </p>
          )}
        </div>
        <form onSubmit={onSubmit} className="classic-terminal__prompt">
          <span aria-hidden="true">$</span>
          <label htmlFor="classic-terminal-input" className="sr-only">
            {t.label}
          </label>
          <input
            ref={inputRef}
            id="classic-terminal-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.placeholder}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
          />
        </form>
      </div>
      <div className="classic-terminal__chips">
        <span className="sr-only">{t.hint}</span>
        {SUGGESTED[locale].map((cmd) => (
          <button key={cmd} type="button" onClick={() => run(cmd)} className="studio-press">
            {cmd}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, ExternalLink, Mail } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { bumpSpeechPulse } from '@/audio/speechPulse';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import {
  ASSISTANT_ENTRIES,
  ASSISTANT_INTRO,
  type AssistantAction,
  type AssistantEntry,
} from '@/data/assistantKnowledge';
import { getStationById, type Locale, PROFILE, type StationId } from '@/data/portfolioData';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const WORD_MS = 34;
const THINK_MS = 420;

interface Message {
  key: number;
  role: 'user' | 'assistant';
  /** Null for the intro, which follows the active locale. */
  entry: AssistantEntry | null;
  /** Words revealed so far (assistant only). */
  shown: number;
}

const UI = {
  es: {
    label: 'Asistente de preguntas sobre Junior',
    log: 'Conversación con el asistente',
    suggestions: 'Preguntas sugeridas',
    typing: 'Escribiendo',
    reset: 'Reiniciar conversación',
    you: 'Tú',
    assistant: 'Asistente',
    station: (name: string) => `Ir a ${name}`,
    cv: 'Descargar hoja de vida',
    linkedin: 'LinkedIn',
    github: 'GitHub',
    compose: 'Redactar correo',
  },
  en: {
    label: 'Question assistant about Junior',
    log: 'Conversation with the assistant',
    suggestions: 'Suggested questions',
    typing: 'Typing',
    reset: 'Restart conversation',
    you: 'You',
    assistant: 'Assistant',
    station: (name: string) => `Go to ${name}`,
    cv: 'Download resume',
    linkedin: 'LinkedIn',
    github: 'GitHub',
    compose: 'Draft email',
  },
} as const;

function wordsOf(entry: AssistantEntry | null, locale: Locale): string[] {
  return (entry ? entry.answer[locale] : ASSISTANT_INTRO[locale]).split(' ');
}

interface AssistantPanelProps {
  locale: Locale;
  onCompose: () => void;
  /** Where "go to station" leads. Defaults to the 3D camera flight; the 2D page scrolls instead. */
  onStation?: (station: StationId) => void;
}

/**
 * Chat-like panel with predefined questions. Answers are revealed word by
 * word (instantly with reduced motion); screen readers get each answer once,
 * complete, through the log region. While it "speaks" the beacon breathes.
 */
export function AssistantPanel({ locale, onCompose, onStation }: AssistantPanelProps) {
  const navigateTo = usePortfolioStore((s) => s.navigateTo);
  const goToStation = onStation ?? navigateTo;
  const t = UI[locale];
  const [messages, setMessages] = useState<Message[]>([
    { key: 0, role: 'assistant', entry: null, shown: Number.POSITIVE_INFINITY },
  ]);
  const [thinking, setThinking] = useState(false);
  const [asked, setAsked] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const nextKey = useRef(1);

  const typing = thinking || messages.some((m) => m.role === 'assistant' && m.shown < wordsOf(m.entry, locale).length);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  // Keep the newest message in view
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, thinking]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const revealWords = (key: number, total: number) => {
    let shown = 0;
    const tick = () => {
      shown += 1;
      setMessages((list) => list.map((m) => (m.key === key ? { ...m, shown } : m)));
      bumpSpeechPulse();
      if (shown % 2 === 1) playSfx('type');
      if (shown < total) later(tick, WORD_MS);
    };
    tick();
  };

  const ask = (entry: AssistantEntry) => {
    if (typing) return;
    playSfx('select');
    const reduced = readPrefersReducedMotion();
    const userKey = nextKey.current++;
    const answerKey = nextKey.current++;
    setAsked((list) => (list.includes(entry.id) ? list : [...list, entry.id]));
    setMessages((list) => [...list, { key: userKey, role: 'user', entry, shown: 0 }]);

    if (reduced) {
      setMessages((list) => [...list, { key: answerKey, role: 'assistant', entry, shown: Number.POSITIVE_INFINITY }]);
      bumpSpeechPulse(0.6);
      return;
    }
    setThinking(true);
    later(() => {
      setThinking(false);
      setMessages((list) => [...list, { key: answerKey, role: 'assistant', entry, shown: 0 }]);
      revealWords(answerKey, wordsOf(entry, locale).length);
    }, THINK_MS);
  };

  const reset = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setThinking(false);
    setAsked([]);
    setMessages([{ key: nextKey.current++, role: 'assistant', entry: null, shown: Number.POSITIVE_INFINITY }]);
  };

  const renderAction = (action: AssistantAction, index: number) => {
    const base = 'studio-press inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium studio-control';
    switch (action.kind) {
      case 'station': {
        const station = getStationById(action.station);
        return (
          <button key={index} type="button" className={base} onClick={() => goToStation(action.station)}>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.station(station.shortLabel[locale])}</span>
          </button>
        );
      }
      case 'compose':
        return (
          <button key={index} type="button" className={base} onClick={onCompose}>
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.compose}</span>
          </button>
        );
      case 'cv':
        return (
          <button
            key={index}
            type="button"
            className={base}
            aria-haspopup="dialog"
            onClick={() => usePortfolioStore.getState().openResumeModal()}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.cv}</span>
          </button>
        );
      case 'linkedin':
      case 'github':
        return (
          <a
            key={index}
            className={base}
            href={action.kind === 'linkedin' ? PROFILE.linkedinUrl : PROFILE.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span>{action.kind === 'linkedin' ? t.linkedin : t.github}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <NewTabHint locale={locale} />
          </a>
        );
    }
  };

  return (
    <section aria-label={t.label} className="flex flex-col gap-4">
      <div
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the scrollable conversation needs a keyboard focus target.
        tabIndex={0}
        ref={logRef}
        role="log"
        aria-label={t.log}
        aria-live="polite"
        className="flex max-h-[38dvh] min-h-[180px] flex-col gap-3 overflow-y-auto overscroll-contain rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 sm:p-4"
      >
        {messages.map((message) => {
          if (message.role === 'user' && message.entry) {
            return (
              <div key={message.key} className="flex justify-end">
                <p className="max-w-[85%] rounded-[6px] border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--text-primary)]">
                  <span className="sr-only">{t.you}: </span>
                  {message.entry.question[locale]}
                </p>
              </div>
            );
          }
          const words = wordsOf(message.entry, locale);
          const done = message.shown >= words.length;
          const full = words.join(' ');
          return (
            <div key={message.key} className="flex flex-col items-start gap-2">
              <p className="max-w-[92%] rounded-[6px] bg-[var(--bg-surface)] px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)]">
                <span className="mb-0.5 block font-mono text-[11px] text-[var(--accent-primary)]" aria-hidden="true">
                  {t.assistant}
                </span>
                <span aria-hidden="true">{done ? full : words.slice(0, message.shown).join(' ')}</span>
                <span className="sr-only">{`${t.assistant}: ${full}`}</span>
              </p>
              {done && message.entry && message.entry.actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">{message.entry.actions.map(renderAction)}</div>
              )}
            </div>
          );
        })}
        {thinking && (
          <p className="font-mono text-xs text-[var(--text-secondary)]" aria-hidden="true">
            {t.typing}
            <span className="assistant-dots" />
          </p>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-medium text-[var(--text-secondary)]">{t.suggestions}</h2>
          {asked.length > 0 && (
            <button type="button" onClick={reset} className="text-xs text-[var(--text-secondary)] underline-offset-4 hover:underline">
              {t.reset}
            </button>
          )}
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {ASSISTANT_ENTRIES.map((entry) => {
            const wasAsked = asked.includes(entry.id);
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => ask(entry)}
                  aria-disabled={typing}
                  className={`studio-press rounded-[6px] px-2.5 py-1.5 text-left text-xs font-medium ${
                    wasAsked ? 'studio-control text-[var(--text-secondary)]' : 'studio-control text-[var(--text-primary)]'
                  } ${typing ? 'cursor-wait opacity-70' : ''}`}
                >
                  {entry.question[locale]}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

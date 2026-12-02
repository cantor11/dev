import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import type { Locale, StationId } from '@/data/portfolioData';
import { inertWhen } from '@/utils/inert';

/** The assistant (questions and answers) only downloads when the visitor opens it. */
const AssistantPanel = lazy(() =>
  import('@/components/assistant/AssistantPanel').then((module) => ({ default: module.AssistantPanel })),
);

const COPY = {
  es: {
    open: 'Preguntarle al asistente',
    short: 'Asistente',
    title: 'Asistente de Junior',
    subtitle: 'Respuestas escritas desde la hoja de vida, sin modelo de lenguaje.',
    close: 'Cerrar asistente',
    loading: 'Cargando preguntas…',
  },
  en: {
    open: 'Ask the assistant',
    short: 'Assistant',
    title: "Junior's assistant",
    subtitle: 'Answers written from the resume, no language model.',
    close: 'Close assistant',
    loading: 'Loading questions…',
  },
} as const;

interface ChatLauncherProps {
  locale: Locale;
  /** Scrolls to the section that matches a station of the 3D tour. */
  onSection: (station: StationId) => void;
  /** Takes the visitor to the contact form. */
  onCompose: () => void;
  /** Notifies the host page when the panel opens or closes (hides overlapping corner buttons). */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Floating assistant for the page without 3D: a launcher in the corner opens
 * a non-modal panel with the pinned questions. Escape or the close button
 * dismiss it and focus returns to the launcher; "go to" answers scroll the
 * page instead of flying a camera.
 */
export function ChatLauncher({ locale, onSection, onCompose, onOpenChange }: ChatLauncherProps) {
  const t = COPY[locale];
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) requestAnimationFrame(() => launcherRef.current?.focus());
  };

  // Escape closes the panel while it is open (focus goes back to the launcher)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      requestAnimationFrame(() => launcherRef.current?.focus());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Move focus into the panel when it opens
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      const panel = panelRef.current;
      const firstQuestion = panel?.querySelector<HTMLElement>('.classic-chat__body button');
      (firstQuestion ?? panel?.querySelector<HTMLElement>('button'))?.focus();
    }, 250);
    return () => window.clearTimeout(id);
  }, [open]);

  return (
    <>
      <div
        ref={panelRef}
        id="classic-chat"
        role="dialog"
        aria-modal="false"
        aria-labelledby="classic-chat-title"
        data-open={open ? 'true' : 'false'}
        className="classic-chat"
        {...inertWhen(!open)}
      >
        {/* A div, not <header>: outside <main> a header would read as a second page banner */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <div>
            <h2 id="classic-chat-title" className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden="true" className="classic-status-dot" />
              {t.title}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => close()}
            aria-label={t.close}
            className="studio-control studio-press grid h-8 w-8 shrink-0 place-items-center rounded-[6px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="classic-chat__body">
          {open && (
            <Suspense fallback={<p className="p-4 font-mono text-xs text-[var(--text-secondary)]">{t.loading}</p>}>
              <AssistantPanel
                locale={locale}
                onCompose={() => {
                  close(false);
                  onCompose();
                }}
                onStation={(station) => {
                  close(false);
                  onSection(station);
                }}
              />
            </Suspense>
          )}
        </div>
      </div>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="classic-chat"
        aria-label={t.open}
        className="classic-chat-launcher studio-cta studio-press"
      >
        <MessageSquare className="shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{t.short}</span>
      </button>
    </>
  );
}

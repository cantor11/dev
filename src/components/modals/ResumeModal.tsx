import { useEffect, useLayoutEffect, useRef } from 'react';
import { ExternalLink, FileText, X } from 'lucide-react';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { playSfx } from '@/audio/sfx';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const COPY = {
  es: {
    eyebrow: 'Hoja de vida · Google Drive',
    title: 'Elige el idioma de la hoja de vida',
    lead: 'Se abrirá en una pestaña nueva de Google Drive con la versión más reciente.',
    primaryTag: 'Principal',
    secondaryTag: 'Otra versión',
    close: 'Cerrar selector de hoja de vida',
    options: {
      es: {
        title: 'Hoja de vida en español',
        detail: 'Versión principal en español · PDF en Google Drive',
        cta: 'Abrir en español',
      },
      en: {
        title: 'Resume in English',
        detail: 'Versión en inglés · PDF en Google Drive',
        cta: 'Abrir en inglés',
      },
    },
  },
  en: {
    eyebrow: 'Resume · Google Drive',
    title: 'Choose resume language',
    lead: 'Opens the latest version in a new Google Drive tab.',
    primaryTag: 'Primary',
    secondaryTag: 'Other version',
    close: 'Close resume selector',
    options: {
      en: {
        title: 'Resume in English',
        detail: 'Primary English version · PDF on Google Drive',
        cta: 'Open in English',
      },
      es: {
        title: 'Hoja de vida en español',
        detail: 'Spanish version · PDF on Google Drive',
        cta: 'Open in Spanish',
      },
    },
  },
} as const;

function isOutsideDialog(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

/**
 * Native modal <dialog> for picking the Spanish or English CV hosted on Google Drive.
 * The active site locale is promoted first as the primary option; the other language
 * stays one click below. Uses native showModal() + closedby="any" with a coordinate
 * pointer fallback where HTMLDialogElement.prototype.closedBy is unsupported.
 */
export function ResumeModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const open = usePortfolioStore((s) => s.resumeModalOpen);
  const locale = usePortfolioStore((s) => s.locale);
  const closeResumeModal = usePortfolioStore((s) => s.closeResumeModal);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        playSfx('open');
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onClose = () => {
      dialog.returnValue = '';
      if (usePortfolioStore.getState().resumeModalOpen) {
        playSfx('close');
        closeResumeModal();
      }
    };

    dialog.addEventListener('close', onClose);

    // Fallback light-dismiss when native closedby="any" is unavailable (e.g. Safari)
    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutsideRef.current = isOutsideDialog(event, dialog);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutsideRef.current && isOutsideDialog(event, dialog)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('close', onClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [closeResumeModal]);

  const t = COPY[locale];
  const ordered: { lang: Locale; primary: boolean }[] =
    locale === 'en'
      ? [
          { lang: 'en', primary: true },
          { lang: 'es', primary: false },
        ]
      : [
          { lang: 'es', primary: true },
          { lang: 'en', primary: false },
        ];

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog studio-dialog--compact"
      aria-labelledby="resume-dialog-title"
      onPointerDown={(event) => event.stopPropagation()}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="bg-[var(--bg-surface-elevated)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-wide text-[var(--accent-primary)]">{t.eyebrow}</p>
            <h1
              id="resume-dialog-title"
              className="mt-1 font-display text-xl font-medium leading-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t.title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{t.lead}</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.close}
            className="studio-control studio-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {ordered.map(({ lang, primary }) => {
            const item = t.options[lang];
            const href = PROFILE.cvUrls[lang];
            return (
              <a
                key={lang}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                onClick={() => dialogRef.current?.close()}
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus={primary}
                className={`studio-press flex items-center justify-between gap-4 rounded-[8px] px-4 py-3.5 text-left ${
                  primary ? 'studio-cta' : 'studio-control'
                }`}
              >
                <span className="flex min-w-0 items-start gap-3">
                  <FileText
                    className={`mt-0.5 h-5 w-5 shrink-0 ${primary ? '' : 'text-[var(--accent-primary)]'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{item.title}</span>
                      <span
                        className={`rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          primary
                            ? 'border-current/40 text-current'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)]'
                        }`}
                      >
                        {primary ? t.primaryTag : t.secondaryTag}
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 block text-xs ${
                        primary ? 'text-current' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {item.detail}
                    </span>
                  </span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                <NewTabHint locale={locale} />
              </a>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { ExternalLink as ExternalLinkIcon, FileText, X } from 'lucide-react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { useDialogLightDismiss } from '@/hooks/useDialogLightDismiss';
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
    atsLead: '¿Necesitas versión compatible con filtros ATS?',
    atsLink: 'Ver hoja de vida ATS (ES/EN · PDF y DOCX)',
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
    atsLead: 'Need an ATS-compatible version?',
    atsLink: 'View ATS resume (EN/ES · PDF & DOCX)',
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

/**
 * Native modal <dialog> for picking the Spanish or English CV hosted on Google Drive.
 * The active site locale is promoted first as the primary option.
 */
export function ResumeModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = usePortfolioStore((s) => s.resumeModalOpen);
  const locale = usePortfolioStore((s) => s.locale);
  const closeResumeModal = usePortfolioStore((s) => s.closeResumeModal);

  const dismiss = useCallback(() => {
    dialogRef.current?.close();
  }, []);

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
    return () => dialog.removeEventListener('close', onClose);
  }, [closeResumeModal]);

  useDialogLightDismiss(dialogRef, dismiss);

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
            <h2
              id="resume-dialog-title"
              className="mt-1 font-display text-xl font-medium leading-tight text-[var(--text-primary)] sm:text-2xl"
            >
              {t.title}
            </h2>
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
              <ExternalLink
                key={lang}
                href={href}
                locale={locale}
                onClick={dismiss}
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
                <ExternalLinkIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </ExternalLink>
            );
          })}
        </div>

        <p className="mt-4 border-t border-[var(--border-subtle)] pt-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.atsLead}{' '}
          <ExternalLink
            href={PROFILE.atsResumeUrl}
            locale={locale}
            onClick={dismiss}
            className="landing-text-link inline-flex items-center gap-1 font-medium text-[var(--text-primary)]"
          >
            <span>{t.atsLink}</span>
            <ExternalLinkIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          </ExternalLink>
        </p>
      </div>
    </dialog>
  );
}

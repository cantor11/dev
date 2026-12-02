import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Locale } from '@/data/portfolioData';

interface CopyValueButtonProps {
  value: string;
  /** What is copied, for the accessible name ("Copiar correo"). */
  label: string;
  locale: Locale;
}

/** Copies a value on an explicit click and confirms it for sighted and screen reader users. */
export function CopyValueButton({ value, label, locale }: CopyValueButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        if (!navigator.clipboard?.writeText) {
          setCopied(false);
          return;
        }
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
      aria-label={`${locale === 'es' ? 'Copiar' : 'Copy'} ${label}`}
      className="studio-press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] studio-control"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span role="status" className="sr-only">
        {copied ? (locale === 'es' ? 'Copiado' : 'Copied') : ''}
      </span>
    </button>
  );
}

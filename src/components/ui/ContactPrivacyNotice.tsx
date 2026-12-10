import type { RefObject } from 'react';
import { PrivacyPolicyLink } from '@/components/ui/PrivacyPolicyLink';
import type { Locale } from '@/data/portfolioData';

interface ContactPrivacyNoticeProps {
  id: string;
  locale: Locale;
  inputRef: RefObject<HTMLInputElement>;
  showError: boolean;
  onChange: () => void;
  disabled: boolean;
  turnstileEnabled: boolean;
}

export function ContactPrivacyNotice({
  id, locale, inputRef, showError, onChange, disabled, turnstileEnabled,
}: ContactPrivacyNoticeProps) {
  const es = locale === 'es';
  return (
    <div className="border-t border-[var(--border-subtle)] pt-3 text-xs">
      <p id={`${id}-notice`} className="leading-relaxed text-[var(--text-secondary)]">
        {turnstileEnabled && (es
          ? 'Cloudflare Turnstile ayuda a proteger el envío. '
          : 'Cloudflare Turnstile helps protect the form. ')}
        {es
          ? 'Puedes consultar, corregir o solicitar la eliminación de tus datos. Evita incluir datos sensibles o de menores. '
          : 'You can access, correct, or request deletion of your data. Avoid including sensitive data or children’s data. '}
        <PrivacyPolicyLink locale={locale} newTab className="landing-text-link font-medium underline underline-offset-2" />
      </p>
      <label htmlFor={id} className="mt-1.5 flex items-center gap-2.5 leading-relaxed">
        <input
          ref={inputRef}
          id={id}
          type="checkbox"
          required
          disabled={disabled}
          onChange={onChange}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? `${id}-notice ${id}-error` : `${id}-notice`}
          className="!min-h-0 !min-w-0 h-4 w-4 shrink-0 accent-[var(--accent-fill)]"
        />
        <span className="flex min-h-[var(--target-size)] items-center">
          {es
            ? 'Autorizo a Junior Cantor a usar mis datos para gestionar y responder mi mensaje y proteger el formulario.'
            : 'I authorize Junior Cantor to use my data to handle and respond to my message and protect the form.'}
        </span>
      </label>
      {showError && (
        <p id={`${id}-error`} role="alert" className="mt-1 font-medium text-[var(--status-error)]">
          {es ? 'Marca la casilla para autorizar el tratamiento antes de enviar.' : 'Check the box to authorize data processing before sending.'}
        </p>
      )}
    </div>
  );
}

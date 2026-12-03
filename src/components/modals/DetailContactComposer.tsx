import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Loader2, Send } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { MailDispatchAnimation } from '@/components/ui/MailDispatchAnimation';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { useTurnstile } from '@/hooks/useTurnstile';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { submitContactMessage } from '@/utils/contactTransport';
import {
  buildMailtoDraft,
  isValidEmail,
  MAX_CONTACT_SUBJECT_LENGTH,
  MIN_CONTACT_MESSAGE_LENGTH,
  MIN_CONTACT_NAME_LENGTH,
  MIN_CONTACT_SUBJECT_LENGTH,
} from '@/utils/contactValidation';

interface ComposerValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface ComposerErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const SUBJECT_PRESETS = {
  es: [
    'Oportunidad Full-Stack / Backend',
    'Ingeniería de Datos y ETL',
    'Colaboración en proyecto Web 3D',
  ],
  en: [
    'Full-Stack / Backend opportunity',
    'Data Engineering & ETL',
    'Web 3D project collaboration',
  ],
} as const;

interface DetailContactComposerProps {
  locale: Locale;
  onBack: () => void;
}

export function DetailContactComposer({ locale, onBack }: DetailContactComposerProps) {
  const theme = usePortfolioStore((s) => s.theme);
  const turnstile = useTurnstile(locale, theme);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const subjectInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(Date.now());
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const [values, setValues] = useState<ComposerValues>({ name: '', email: '', subject: '', message: '' });
  const [touched, setTouched] = useState<Record<keyof ComposerValues, boolean>>({
    name: false,
    email: false,
    subject: false,
    message: false,
  });
  const [errors, setErrors] = useState<ComposerErrors>({});
  const [sending, setSending] = useState(false);
  const [deliveryError, setDeliveryError] = useState('');
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const [submittedDraft, setSubmittedDraft] = useState<{ mailtoHref: string; plainText: string } | null>(null);
  const [dispatchCount, setDispatchCount] = useState(0);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => nameInputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!copiedFeedback) return;
    const id = window.setTimeout(() => setCopiedFeedback(false), 2600);
    return () => window.clearTimeout(id);
  }, [copiedFeedback]);

  const validateField = useCallback(
    (field: keyof ComposerValues, rawValue: string): string | undefined => {
      const val = rawValue.trim();
      if (field === 'name' && val.length < MIN_CONTACT_NAME_LENGTH) {
        return locale === 'es'
          ? 'Ingresa tu nombre o entidad (mínimo 2 caracteres).'
          : 'Enter your name or company (at least 2 characters).';
      }
      if (field === 'email' && !isValidEmail(val)) {
        return locale === 'es'
          ? 'Ingresa un correo electrónico válido (ejemplo: nombre@empresa.com).'
          : 'Enter a valid email address (example: name@company.com).';
      }
      if (field === 'subject' && val.length < MIN_CONTACT_SUBJECT_LENGTH) {
        return locale === 'es'
          ? 'Indica un asunto breve (mínimo 3 caracteres).'
          : 'Provide a short subject (at least 3 characters).';
      }
      if (field === 'message' && val.length < MIN_CONTACT_MESSAGE_LENGTH) {
        return locale === 'es'
          ? 'Escribe los detalles del mensaje (mínimo 10 caracteres).'
          : 'Write the message details (at least 10 characters).';
      }
      return undefined;
    },
    [locale],
  );

  const handleFieldChange = (field: keyof ComposerValues, nextVal: string) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    setSubmittedDraft(null);
    setSentEmail(null);
    if (deliveryError) setDeliveryError('');
    if (touched[field] || errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, nextVal) }));
    }
  };

  const handleFieldBlur = (field: keyof ComposerValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateField(field, values[field]) }));
  };

  const buildLocalDraft = () => {
    const cleanName = values.name.trim();
    const cleanEmail = values.email.trim();
    const cleanSubject = values.subject.trim();
    const cleanMessage = values.message.trim();
    const formattedBody = [
      `${locale === 'es' ? 'Remitente' : 'From'}: ${cleanName} <${cleanEmail}>`,
      '',
      cleanMessage,
    ].join('\n');
    const { mailtoHref } = buildMailtoDraft({ to: PROFILE.email, subject: cleanSubject, body: formattedBody });
    const draftLabels =
      locale === 'es'
        ? { to: 'Para', from: 'De', subject: 'Asunto' }
        : { to: 'To', from: 'From', subject: 'Subject' };
    const plainText = `${draftLabels.to}: ${PROFILE.email}\n${draftLabels.from}: ${cleanName} <${cleanEmail}>\n${draftLabels.subject}: ${cleanSubject}\n\n${cleanMessage}`;
    return { mailtoHref, plainText };
  };

  const showDraftFallback = () => {
    playSfx('select');
    setCopiedFeedback(false);
    setDeliveryError('');
    setDispatchCount((n) => n + 1);
    setSubmittedDraft(buildLocalDraft());
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const nextErrors: ComposerErrors = {
      name: validateField('name', values.name),
      email: validateField('email', values.email),
      subject: validateField('subject', values.subject),
      message: validateField('message', values.message),
    };
    setTouched({ name: true, email: true, subject: true, message: true });
    setErrors(nextErrors);

    if (nextErrors.name) {
      nameInputRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailInputRef.current?.focus();
      return;
    }
    if (nextErrors.subject) {
      subjectInputRef.current?.focus();
      return;
    }
    if (nextErrors.message) {
      messageInputRef.current?.focus();
      return;
    }

    setSending(true);
    setDeliveryError('');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const turnstileToken = await turnstile.getToken();
      if (!mountedRef.current) return;
      if (turnstile.enabled && !turnstileToken) {
        setDeliveryError(
          locale === 'es'
            ? 'No se pudo completar la verificación anti-bot. Inténtalo de nuevo o prepara el borrador.'
            : 'Anti-bot verification could not be completed. Try again or prepare a draft.',
        );
        return;
      }

      const outcome = await submitContactMessage(
        {
          name: values.name.trim(),
          email: values.email.trim(),
          topic: values.subject.trim(),
          message: values.message.trim(),
          company: honeypotRef.current?.value ?? '',
          elapsedMs: Date.now() - startedAtRef.current,
          locale,
          ...(turnstileToken ? { turnstileToken } : {}),
        },
        controller.signal,
      );
      if (!mountedRef.current) return;

      if (outcome.kind === 'sent') {
        playSfx('select');
        turnstile.reset();
        setDispatchCount((n) => n + 1);
        setSentEmail(values.email.trim());
        return;
      }
      if (outcome.kind === 'fallback') {
        showDraftFallback();
        return;
      }
      if (outcome.kind === 'invalid' && outcome.field) {
        const key = outcome.field === 'topic' ? 'subject' : (outcome.field as keyof ComposerValues);
        if (key in values) {
          setErrors({ [key]: validateField(key, values[key]) ?? (locale === 'es' ? 'Valor inválido.' : 'Invalid value.') });
          return;
        }
      }
      turnstile.reset();
      setDeliveryError(
        outcome.kind === 'rate-limited'
          ? locale === 'es'
            ? 'Llegaron muchos mensajes seguidos. Espera unos minutos o prepara el borrador.'
            : 'Too many messages in a row. Wait a few minutes or prepare a draft.'
          : outcome.kind === 'captcha'
            ? locale === 'es'
              ? 'No se pudo completar la verificación anti-bot. Inténtalo de nuevo o prepara el borrador.'
              : 'Anti-bot verification could not be completed. Try again or prepare a draft.'
            : locale === 'es'
              ? 'Hubo un problema con el envío. Puedes intentarlo de nuevo o preparar el borrador.'
              : 'Something went wrong while sending. Try again or prepare a draft.',
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      if (mountedRef.current) setSending(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!submittedDraft || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(submittedDraft.plainText);
      setCopiedFeedback(true);
    } catch {
      setCopiedFeedback(false);
    }
  };

  return (
    <div key="contact-composer-view" className="studio-content-swap overflow-y-auto overscroll-contain p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={onBack}
          className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium studio-control"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === 'es' ? 'Volver a canales y referencias' : 'Back to channels & references'}</span>
        </button>
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {locale === 'es' ? 'Destinatario:' : 'To:'} {PROFILE.email}
        </span>
      </div>

      {sentEmail ? (
        <div
          role="status"
          aria-live="polite"
          className="studio-content-swap space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <MailDispatchAnimation key={dispatchCount} mode="sent" locale={locale} />
          <div className="rounded-[6px] border border-[var(--status-ok)] bg-[var(--status-ok-soft)] p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {locale === 'es' ? '¡Mensaje enviado!' : 'Message sent!'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {locale === 'es'
                ? `Gracias por escribir. Te responderé a ${sentEmail}.`
                : `Thanks for writing. I will reply to ${sentEmail}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSentEmail(null);
              setValues({ name: '', email: '', subject: '', message: '' });
              setTouched({ name: false, email: false, subject: false, message: false });
              setErrors({});
              startedAtRef.current = Date.now();
            }}
            className="studio-press inline-flex items-center rounded-[6px] px-3 py-2 text-xs font-medium studio-control"
          >
            {locale === 'es' ? 'Escribir otro mensaje' : 'Write another message'}
          </button>
        </div>
      ) : submittedDraft ? (
        <div
          role="status"
          aria-live="polite"
          className="studio-content-swap space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <MailDispatchAnimation key={dispatchCount} mode="draft" locale={locale} />
          <div className="rounded-[6px] border border-[var(--status-ok)] bg-[var(--status-ok-soft)] p-3.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {locale === 'es' ? 'Borrador listo' : 'Draft ready'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {locale === 'es'
                ? `Ábrelo en tu correo para enviarlo a ${PROFILE.email}, o copia el texto y pégalo donde prefieras.`
                : `Open it in your mail app to send it to ${PROFILE.email}, or copy the text and paste it wherever you like.`}
            </p>
          </div>

          <pre className="max-h-44 overflow-y-auto rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-primary)]">
            {submittedDraft.plainText}
          </pre>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={submittedDraft.mailtoHref}
              onClick={() => {
                playSfx('select');
                setDispatchCount((n) => n + 1);
              }}
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-semibold studio-cta"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === 'es' ? 'Abrir en tu correo' : 'Open in your mail app'}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyDraft}
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-2 text-xs font-medium studio-control"
            >
              {copiedFeedback ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedFeedback
                  ? locale === 'es'
                    ? 'Copiado'
                    : 'Copied'
                  : locale === 'es'
                    ? 'Copiar texto'
                    : 'Copy text'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubmittedDraft(null)}
              className="studio-press inline-flex items-center rounded-[6px] px-3 py-2 text-xs font-medium studio-control"
            >
              {locale === 'es' ? 'Editar mensaje' : 'Edit message'}
            </button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-4 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
        >
          <p className="text-[11px] text-[var(--text-secondary)]">
            {locale === 'es' ? 'Todos los campos son obligatorios.' : 'All fields are required.'}
          </p>
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="contact-company">{locale === 'es' ? 'No completes este campo' : 'Do not fill in this field'}</label>
            <input ref={honeypotRef} id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[var(--text-primary)]">
                {locale === 'es' ? 'Nombre o entidad' : 'Name or organization'}
              </label>
              <input
                ref={nameInputRef}
                id="contact-name"
                data-contact-clipboard
                name="name"
                type="text"
                autoComplete="name"
                value={values.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                onBlur={() => handleFieldBlur('name')}
                placeholder={locale === 'es' ? 'Ej. Ana Gómez / Tech Recruiter' : 'e.g. Jane Doe / Tech Recruiter'}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contact-name-error' : undefined}
                className="studio-input mt-1.5 w-full px-3 py-2 text-xs"
              />
              {errors.name && (
                <p id="contact-name-error" role="alert" className="mt-1 text-[11px] font-medium text-[var(--status-error)]">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[var(--text-primary)]">
                {locale === 'es' ? 'Correo de respuesta' : 'Reply-to email'}
              </label>
              <input
                ref={emailInputRef}
                id="contact-email"
                data-contact-clipboard
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={values.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                onBlur={() => handleFieldBlur('email')}
                placeholder={locale === 'es' ? 'nombre@empresa.com' : 'name@company.com'}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contact-email-error' : undefined}
                className="studio-input mt-1.5 w-full px-3 py-2 text-xs"
              />
              {errors.email && (
                <p id="contact-email-error" role="alert" className="mt-1 text-[11px] font-medium text-[var(--status-error)]">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-xs font-medium text-[var(--text-primary)]">
              {locale === 'es' ? 'Asunto' : 'Subject'}
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5 pb-2">
              {SUBJECT_PRESETS[locale].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleFieldChange('subject', preset)}
                  className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              ref={subjectInputRef}
              id="contact-subject"
              data-contact-clipboard
              name="subject"
              type="text"
              maxLength={MAX_CONTACT_SUBJECT_LENGTH}
              value={values.subject}
              onChange={(e) => handleFieldChange('subject', e.target.value)}
              onBlur={() => handleFieldBlur('subject')}
              placeholder={locale === 'es' ? 'Propuesta de rol o consulta técnica' : 'Role proposal or technical inquiry'}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
              className="studio-input w-full px-3 py-2 text-xs"
            />
            {errors.subject && (
              <p id="contact-subject-error" role="alert" className="mt-1 text-[11px] font-medium text-[var(--status-error)]">
                {errors.subject}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[var(--text-primary)]">
              {locale === 'es' ? 'Mensaje' : 'Message'}
            </label>
            <textarea
              ref={messageInputRef}
              id="contact-message"
              data-contact-clipboard
              name="message"
              rows={4}
              value={values.message}
              onChange={(e) => handleFieldChange('message', e.target.value)}
              onBlur={() => handleFieldBlur('message')}
              placeholder={
                locale === 'es'
                  ? 'Describe el equipo, alcance del proyecto o disponibilidad para conversar...'
                  : 'Describe the team, project scope, or availability to talk...'
              }
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'contact-message-error' : undefined}
              className="studio-input mt-1.5 w-full resize-y px-3 py-2 text-xs leading-relaxed"
            />
            {errors.message && (
              <p id="contact-message-error" role="alert" className="mt-1 text-[11px] font-medium text-[var(--status-error)]">
                {errors.message}
              </p>
            )}
          </div>

          {deliveryError && (
            <div role="alert" className="rounded-[6px] border border-[var(--status-error)] bg-[var(--status-error-soft)] p-3 text-xs">
              <p className="font-medium text-[var(--text-primary)]">{deliveryError}</p>
              <button
                type="button"
                onClick={showDraftFallback}
                className="studio-control studio-press mt-2 inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-medium"
              >
                {locale === 'es' ? 'Preparar borrador en mi correo' : 'Prepare draft in my mail app'}
              </button>
            </div>
          )}

          {turnstile.enabled && <div ref={turnstile.containerRef} />}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-[11px] text-[var(--text-secondary)]">
              {locale === 'es'
                ? 'Envío directo al correo; si el host es estático, se prepara el borrador.'
                : 'Delivered directly by email; on static hosts a mail draft is prepared.'}
            </p>
            <button
              type="submit"
              disabled={sending}
              aria-busy={sending}
              className="studio-press inline-flex items-center gap-1.5 rounded-[6px] px-4 py-2 text-xs font-semibold studio-cta"
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {sending
                  ? locale === 'es'
                    ? 'Enviando…'
                    : 'Sending…'
                  : locale === 'es'
                    ? 'Enviar mensaje'
                    : 'Send message'}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

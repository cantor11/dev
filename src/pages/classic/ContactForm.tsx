import { type FormEvent, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mail, Send } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { ContactPrivacyNotice } from '@/components/ui/ContactPrivacyNotice';
import { MailDispatchAnimation } from '@/components/ui/MailDispatchAnimation';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { useTurnstile } from '@/hooks/useTurnstile';
import { useContactAuthorization } from '@/hooks/useContactAuthorization';
import { scrollWithin } from '@/utils/documentScroll';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { submitContactMessage } from '@/utils/contactTransport';
import {
  isValidEmail,
  MAX_CONTACT_SUBJECT_LENGTH,
  MIN_CONTACT_MESSAGE_LENGTH,
  MIN_CONTACT_NAME_LENGTH,
  MIN_CONTACT_SUBJECT_LENGTH,
} from '@/utils/contactValidation';

const FIELDS = ['name', 'email', 'subject', 'message'] as const;
const ContactDraftPanel = lazy(() => import('@/components/ui/ContactDraftPanel'));
type Field = (typeof FIELDS)[number];
type DeliveryError = 'errorRate' | 'errorCaptcha' | 'errorDelivery' | 'errorPrivacyVersion';
type Status = 'idle' | 'sending' | 'sent' | 'draft' | 'unavailable' | 'error';

const COPY = {
  es: {
    title: 'Envíame un mensaje',
    note: 'Todos los campos son obligatorios. Te respondo al correo que escribas.',
    name: 'Nombre o empresa',
    email: 'Tu correo',
    subject: 'Asunto',
    suggestions: 'Temas sugeridos',
    topics: ['Oportunidad laboral', 'Datos y ETL', 'Proyecto web o 3D', 'Otro'],
    message: 'Mensaje',
    placeholderMessage: 'Cuéntame del equipo, el reto o la vacante…',
    send: 'Enviar mensaje',
    sending: 'Enviando…',
    honeypot: 'No completes este campo',
    errors: {
      name: 'Escribe tu nombre o el de tu empresa.',
      email: 'Escribe un correo válido, por ejemplo nombre@empresa.com.',
      subject: 'Escribe un asunto de al menos 3 caracteres.',
      message: 'Escribe un mensaje de al menos 10 caracteres.',
    },
    sentTitle: '¡Mensaje enviado!',
    sentBody: 'Gracias por escribir. Te responderé a',
    direct: 'También puedes escribir directamente a',
    errorTitle: 'No se pudo confirmar el envío',
    errorRate: 'Llegaron muchos mensajes seguidos. Espera unos minutos o escríbeme directo.',
    errorCaptcha: 'No se completó la verificación anti-bot. Puedes volver a intentar o preparar un borrador.',
    errorPrivacyVersion: 'La política se actualizó. Recarga esta página para revisarla o prepara un borrador.',
    errorDelivery: 'El servidor no confirmó el envío. Puedes volver a intentar o preparar un borrador.',
    retry: 'Intentar de nuevo',
    prepareDraft: 'Preparar borrador',
    again: 'Escribir otro mensaje',
  },
  en: {
    title: 'Send me a message',
    note: 'All fields are required. I will reply to the email you enter.',
    name: 'Name or company',
    email: 'Your email',
    subject: 'Subject',
    suggestions: 'Suggested topics',
    topics: ['Job opportunity', 'Data and ETL', 'Web or 3D project', 'Other'],
    message: 'Message',
    placeholderMessage: 'Tell me about the team, the challenge or the role…',
    send: 'Send message',
    sending: 'Sending…',
    honeypot: 'Do not fill in this field',
    errors: {
      name: 'Enter your name or your company.',
      email: 'Enter a valid email, for example name@company.com.',
      subject: 'Write a subject of at least 3 characters.',
      message: 'Write a message of at least 10 characters.',
    },
    sentTitle: 'Message sent!',
    sentBody: 'Thanks for writing. I will reply to',
    direct: 'You can also write directly to',
    errorTitle: 'Sending could not be confirmed',
    errorRate: 'Too many messages in a row. Wait a few minutes or email me directly.',
    errorCaptcha: 'Anti-bot verification could not be completed. Try again or prepare a draft.',
    errorPrivacyVersion: 'The policy has changed. Reload this page to review it or prepare a draft.',
    errorDelivery: 'The server did not confirm sending. Try again or prepare a draft.',
    retry: 'Try again',
    prepareDraft: 'Prepare draft',
    again: 'Write another message',
  },
} as const;

/**
 * Contact form backed by a serverless function (Vercel + Resend). Validation
 * runs here and again on the server; a hidden honeypot field and the time
 * spent on the form keep bots out. Where the function does not exist (a
 * static host, local dev) it presents a draft the visitor can copy or open.
 */
export function ContactForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const theme = usePortfolioStore((s) => s.theme);
  const turnstile = useTurnstile(locale, theme);
  const privacy = useContactAuthorization();
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [topic, setTopic] = useState<number | string>(0);
  const [errors, setErrors] = useState<Partial<Record<Field, true>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [deliveryError, setDeliveryError] = useState<DeliveryError>('errorDelivery');
  const startedAt = useRef(Date.now());
  const honeypotRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const subject = typeof topic === 'number' ? t.topics[topic] : topic;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const focusField = (name: Field | 'privacy') => {
    const field = document.getElementById(`cf-${name}`);
    const scroller = field?.closest<HTMLElement>('.classic');
    if (scroller && field) scrollWithin(scroller, field.parentElement ?? field, false, field);
    else field?.focus();
  };

  const validate = () => {
    const next: Partial<Record<Field, true>> = {};
    if (values.name.trim().length < MIN_CONTACT_NAME_LENGTH) next.name = true;
    if (!isValidEmail(values.email)) next.email = true;
    if (subject.trim().length < MIN_CONTACT_SUBJECT_LENGTH) next.subject = true;
    if (values.message.trim().length < MIN_CONTACT_MESSAGE_LENGTH) next.message = true;
    return next;
  };

  const send = async (privacyVersion: string) => {
    setStatus('sending');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const turnstileToken = await turnstile.getToken();
      if (!mountedRef.current) return;
      if (turnstile.enabled && !turnstileToken) {
        setDeliveryError('errorCaptcha');
        setStatus('error');
        return;
      }

      const outcome = await submitContactMessage(
        {
          name: values.name.trim(),
          email: values.email.trim(),
          topic: subject.trim(),
          message: values.message.trim(),
          company: honeypotRef.current?.value ?? '',
          elapsedMs: Date.now() - startedAt.current,
          locale,
          privacyVersion,
          ...(turnstileToken ? { turnstileToken } : {}),
        },
        controller.signal,
      );
      if (!mountedRef.current) return;

      if (outcome.kind === 'sent') {
        playSfx('select');
        turnstile.reset();
        setStatus('sent');
        return;
      }
      if (outcome.kind === 'fallback') {
        setStatus('unavailable');
        return;
      }
      const rejectedField = outcome.kind === 'invalid'
        ? outcome.field === 'topic' ? 'subject' : outcome.field
        : undefined;
      const invalidField = FIELDS.find((name) => name === rejectedField);
      if (invalidField) {
        setErrors({ [invalidField]: true });
        setStatus('idle');
        focusField(invalidField);
        return;
      }
      turnstile.reset();
      setDeliveryError(
        outcome.kind === 'rate-limited' ? 'errorRate'
          : outcome.kind === 'captcha' ? 'errorCaptcha'
            : outcome.kind === 'privacy-version' ? 'errorPrivacyVersion' : 'errorDelivery',
      );
      setStatus('error');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    const next = validate();
    setErrors(next);
    const first = FIELDS.find((field) => next[field]);
    if (first) {
      focusField(first);
      return;
    }
    const privacyVersion = privacy.validate();
    if (!privacyVersion) {
      focusField('privacy');
      return;
    }
    void send(privacyVersion);
  };

  const reset = () => {
    setStatus('idle');
    setValues({ name: '', email: '', message: '' });
    setTopic(0);
    setErrors({});
    privacy.clearError();
    startedAt.current = Date.now();
  };

  const field = (name: Field) => ({
    id: `cf-${name}`,
    name,
    value: name === 'subject' ? subject : values[name],
    onChange: (event: { target: { value: string } }) => {
      if (name === 'subject') setTopic(event.target.value);
      else setValues((current) => ({ ...current, [name]: event.target.value }));
      if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    },
    'data-contact-clipboard': '',
    required: true,
    disabled: status === 'sending',
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `cf-${name}-error` : undefined,
  });

  const fieldError = (name: Field) =>
    errors[name] ? (
      <p id={`cf-${name}-error`} className="mt-1 text-xs font-medium text-[var(--status-error)]">
        {t.errors[name]}
      </p>
    ) : null;

  if (status === 'draft' || status === 'unavailable') {
    return (
      <section id="contacto-formulario" className="classic-card p-5 sm:p-6">
        <Suspense fallback={<p role="status">{locale === 'es' ? 'Preparando borrador…' : 'Preparing draft…'}</p>}>
          <ContactDraftPanel {...values} locale={locale} subject={subject} unavailable={status === 'unavailable'}
            onEdit={() => setStatus('idle')} />
        </Suspense>
      </section>
    );
  }

  if (status === 'sent') {
    return (
      <div id="contacto-formulario" role="status" className="classic-card space-y-4 p-5 sm:p-6">
        <MailDispatchAnimation locale={locale} />
        <div>
          <p className="flex items-center gap-2 font-medium">
            <Check className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
            {t.sentTitle}
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {t.sentBody} {values.email.trim()}. {t.direct}{' '}
            <a href={`mailto:${PROFILE.email}`} className="landing-text-link underline underline-offset-2">{PROFILE.email}</a>.
          </p>
          <button
            type="button"
            onClick={reset}
            className="studio-control studio-press mt-4 rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            {t.again}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form id="contacto-formulario" noValidate onSubmit={onSubmit} className="classic-card space-y-4 p-5 sm:p-6">
      <div>
        <h3 className="font-medium">{t.title}</h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.note}</p>
      </div>

      {/* Honeypot: invisible and unreachable for people; bots that fill every field reveal themselves */}
      <div aria-hidden="true" className="classic-honeypot">
        <label htmlFor="cf-company">{t.honeypot}</label>
        <input ref={honeypotRef} id="cf-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className="block text-xs font-medium">
            {t.name}
          </label>
          <input {...field('name')} type="text" autoComplete="name" className="studio-input mt-1.5 w-full px-3 py-2 text-sm" />
          {fieldError('name')}
        </div>
        <div>
          <label htmlFor="cf-email" className="block text-xs font-medium">
            {t.email}
          </label>
          <input
            {...field('email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            className="studio-input mt-1.5 w-full px-3 py-2 text-sm"
          />
          {fieldError('email')}
        </div>
      </div>
      <div>
        <label htmlFor="cf-subject" className="block text-xs font-medium">
          {t.subject}
        </label>
        <div role="group" aria-label={t.suggestions} className="mt-1.5 flex flex-wrap gap-1.5">
          {t.topics.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={subject === label}
              disabled={status === 'sending'}
              onClick={() => {
                setTopic(index);
                if (errors.subject) setErrors((current) => ({ ...current, subject: undefined }));
              }}
              className="classic-topic studio-press rounded-full px-3 py-1 text-xs"
            >
              {label}
            </button>
          ))}
        </div>
        <input
          {...field('subject')}
          type="text"
          maxLength={MAX_CONTACT_SUBJECT_LENGTH}
          className="studio-input mt-1.5 w-full px-3 py-2 text-sm"
        />
        {fieldError('subject')}
      </div>
      <div>
        <label htmlFor="cf-message" className="block text-xs font-medium">
          {t.message}
        </label>
        <textarea
          {...field('message')}
          rows={5}
          maxLength={5000}
          placeholder={t.placeholderMessage}
          className="studio-input mt-1.5 w-full resize-y px-3 py-2 text-sm leading-relaxed"
        />
        {fieldError('message')}
      </div>

      <ContactPrivacyNotice id="cf-privacy" locale={locale} inputRef={privacy.inputRef}
        showError={privacy.showError} onChange={privacy.clearError} disabled={status === 'sending'} turnstileEnabled={turnstile.enabled} />

      {status === 'error' && (
        <div role="alert" className="rounded-[6px] border border-[var(--status-error)] px-3 py-2 text-sm">
          <p className="font-medium">{t.errorTitle}</p>
          <p className="mt-0.5 text-[var(--text-secondary)]">{t[deliveryError]}</p>
          <button
            type="button"
            onClick={() => setStatus('draft')}
            className="studio-control studio-press mt-2 inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {t.prepareDraft}
          </button>
        </div>
      )}

      {turnstile.enabled && <div ref={turnstile.containerRef} />}

      <button
        type="submit"
        disabled={status === 'sending'}
        aria-busy={status === 'sending'}
        className="studio-cta studio-press inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold"
      >
        {status === 'sending' ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-4 w-4" aria-hidden="true" />
        )}
        {status === 'sending' ? t.sending : status === 'error' ? t.retry : t.send}
      </button>
    </form>
  );
}

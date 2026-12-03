import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mail, Send } from 'lucide-react';
import { playSfx } from '@/audio/sfx';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { MailDispatchAnimation } from '@/components/ui/MailDispatchAnimation';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { useTurnstile } from '@/hooks/useTurnstile';
import { scrollWithin } from '@/utils/documentScroll';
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

const FIELDS = ['name', 'email', 'subject', 'message'] as const;
type Field = (typeof FIELDS)[number];
type DeliveryError = 'errorRate' | 'errorCaptcha' | 'errorDelivery';
type Status = 'idle' | 'sending' | 'sent' | 'mailto' | 'error';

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
    mailtoTitle: 'Tu correo se abrió con el mensaje listo',
    mailtoBody: 'El envío directo no está disponible aquí. Si tu correo no se abrió, copia el texto y envíalo a',
    errorTitle: 'No se pudo enviar el mensaje',
    errorRate: 'Llegaron muchos mensajes seguidos. Espera unos minutos o escríbeme directo.',
    errorCaptcha: 'No se pudo completar la verificación anti-bot. Inténtalo de nuevo o ábrelo en tu correo.',
    errorDelivery: 'Hubo un problema con el envío. Puedes intentarlo de nuevo o abrirlo en tu correo.',
    retry: 'Intentar de nuevo',
    openMail: 'Abrir en mi correo',
    again: 'Escribir otro mensaje',
    from: 'De',
    copyLabel: 'el mensaje',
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
    mailtoTitle: 'Your mail app opened with the message ready',
    mailtoBody: 'Direct sending is not available here. If your mail app did not open, copy the text and send it to',
    errorTitle: 'The message could not be sent',
    errorRate: 'Too many messages in a row. Wait a few minutes or email me directly.',
    errorCaptcha: 'Anti-bot verification could not be completed. Try again or open it in your mail app.',
    errorDelivery: 'Something went wrong while sending. Try again or open it in your mail app.',
    retry: 'Try again',
    openMail: 'Open in my mail app',
    again: 'Write another message',
    from: 'From',
    copyLabel: 'the message',
  },
} as const;

/**
 * Contact form backed by a serverless function (Vercel + Resend). Validation
 * runs here and again on the server; a hidden honeypot field and the time
 * spent on the form keep bots out. Where the function does not exist (a
 * static host, local dev) it falls back to the visitor's mail app with the
 * message already written, so the form always leads somewhere.
 */
export function ContactForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const theme = usePortfolioStore((s) => s.theme);
  const turnstile = useTurnstile(locale, theme);
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [topic, setTopic] = useState<number | string>(0);
  const [errors, setErrors] = useState<Partial<Record<Field, true>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [deliveryError, setDeliveryError] = useState<DeliveryError>('errorDelivery');
  const [draft, setDraft] = useState('');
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

  const focusField = (name: Field) => {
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

  const compose = () => {
    const { mailtoHref, plainText } = buildMailtoDraft({
      to: PROFILE.email,
      subject: `${subject.trim()} · ${values.name.trim()}`,
      body: `${values.message.trim()}\n\n${t.from}: ${values.name.trim()} <${values.email.trim()}>`,
    });
    return { text: plainText, mailto: mailtoHref };
  };

  const openMailApp = () => {
    const { text, mailto } = compose();
    setDraft(text);
    window.location.href = mailto;
    playSfx('select');
    setStatus('mailto');
  };

  const send = async () => {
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
        openMailApp();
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
      setDeliveryError(outcome.kind === 'rate-limited' ? 'errorRate' : outcome.kind === 'captcha' ? 'errorCaptcha' : 'errorDelivery');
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
    void send();
  };

  const reset = () => {
    setStatus('idle');
    setValues({ name: '', email: '', message: '' });
    setTopic(0);
    setErrors({});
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

  if (status === 'sent' || status === 'mailto') {
    const sent = status === 'sent';
    return (
      <div id="contacto-formulario" role="status" className="classic-card space-y-4 p-5 sm:p-6">
        <MailDispatchAnimation mode={sent ? 'sent' : 'draft'} locale={locale} />
        <div>
          <p className="flex items-center gap-2 font-medium">
            <Check className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
            {sent ? t.sentTitle : t.mailtoTitle}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-[var(--text-secondary)]">
            {sent ? `${t.sentBody} ${values.email.trim()}.` : `${t.mailtoBody} ${PROFILE.email}`}
            {!sent && <CopyValueButton value={draft} label={t.copyLabel} locale={locale} />}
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

      {status === 'error' && (
        <div role="alert" className="rounded-[6px] border border-[var(--status-error)] px-3 py-2 text-sm">
          <p className="font-medium">{t.errorTitle}</p>
          <p className="mt-0.5 text-[var(--text-secondary)]">{t[deliveryError]}</p>
          <button
            type="button"
            onClick={openMailApp}
            className="studio-control studio-press mt-2 inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {t.openMail}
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

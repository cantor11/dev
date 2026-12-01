import { type FormEvent, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { type Locale, PROFILE } from '@/data/portfolioData';

type Field = 'name' | 'email' | 'message';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY = {
  es: {
    title: 'Envíame un mensaje',
    note: 'Todos los campos son obligatorios. Nada se envía desde aquí: se abre tu correo con el mensaje listo.',
    name: 'Nombre o empresa',
    email: 'Tu correo',
    topic: 'Tema',
    topics: ['Oportunidad laboral', 'Datos y ETL', 'Proyecto web o 3D', 'Otro'],
    message: 'Mensaje',
    placeholderMessage: 'Cuéntame del equipo, el reto o la vacante…',
    send: 'Abrir en mi correo',
    errors: {
      name: 'Escribe tu nombre o el de tu empresa.',
      email: 'Escribe un correo válido, por ejemplo nombre@empresa.com.',
      message: 'Escribe un mensaje de al menos 10 caracteres.',
    },
    sentTitle: 'Tu correo se abrió con el mensaje listo',
    sentBody: 'Si no se abrió, copia el texto y envíalo a',
    again: 'Escribir otro mensaje',
    from: 'De',
    copyLabel: 'el mensaje',
  },
  en: {
    title: 'Send me a message',
    note: 'All fields are required. Nothing is sent from here: your mail app opens with the message ready.',
    name: 'Name or company',
    email: 'Your email',
    topic: 'Topic',
    topics: ['Job opportunity', 'Data and ETL', 'Web or 3D project', 'Other'],
    message: 'Message',
    placeholderMessage: 'Tell me about the team, the challenge or the role…',
    send: 'Open in my mail app',
    errors: {
      name: 'Enter your name or your company.',
      email: 'Enter a valid email, for example name@company.com.',
      message: 'Write a message of at least 10 characters.',
    },
    sentTitle: 'Your mail app opened with the message ready',
    sentBody: 'If it did not open, copy the text and send it to',
    again: 'Write another message',
    from: 'From',
    copyLabel: 'the message',
  },
} as const;

/**
 * Contact form for a static site: validated in place, accessible errors, and
 * an honest hand-off to the visitor's mail app (mailto) with the subject and
 * body already written. The text can be copied if no mail app is set up.
 */
export function ContactForm({ locale }: { locale: Locale }) {
  const t = COPY[locale];
  const [values, setValues] = useState({ name: '', email: '', message: '' });
  const [topic, setTopic] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sent, setSent] = useState<string | null>(null);

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (values.name.trim().length < 2) next.name = t.errors.name;
    if (!EMAIL.test(values.email.trim())) next.email = t.errors.email;
    if (values.message.trim().length < 10) next.message = t.errors.message;
    return next;
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    const first = (['name', 'email', 'message'] as Field[]).find((field) => next[field]);
    if (first) {
      document.getElementById(`cf-${first}`)?.focus();
      return;
    }
    const subject = `${t.topics[topic]} · ${values.name.trim()}`;
    const body = `${values.message.trim()}\n\n${t.from}: ${values.name.trim()} <${values.email.trim()}>`;
    window.location.href = `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(`${subject}\n\n${body}`);
  };

  const field = (name: Field) => ({
    id: `cf-${name}`,
    name,
    value: values[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    },
    required: true,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `cf-${name}-error` : undefined,
  });

  const errorText = (name: Field) =>
    errors[name] ? (
      <p id={`cf-${name}-error`} className="mt-1 text-xs font-medium text-[var(--status-error)]">
        {errors[name]}
      </p>
    ) : null;

  if (sent) {
    return (
      <div role="status" className="classic-card p-5 sm:p-6">
        <p className="flex items-center gap-2 font-medium">
          <Check className="h-4 w-4 text-[var(--status-ok)]" aria-hidden="true" />
          {t.sentTitle}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-[var(--text-secondary)]">
          {t.sentBody} {PROFILE.email}
          <CopyValueButton value={sent} label={t.copyLabel} locale={locale} />
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(null);
            setValues({ name: '', email: '', message: '' });
          }}
          className="studio-control studio-press mt-4 rounded-[6px] px-3 py-1.5 text-xs font-medium"
        >
          {t.again}
        </button>
      </div>
    );
  }

  return (
    <form id="contacto-formulario" noValidate onSubmit={onSubmit} className="classic-card space-y-4 p-5 sm:p-6">
      <div>
        <h3 className="font-medium">{t.title}</h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.note}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className="block text-xs font-medium">
            {t.name}
          </label>
          <input {...field('name')} type="text" autoComplete="name" className="studio-input mt-1.5 w-full px-3 py-2 text-sm" />
          {errorText('name')}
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
            className="studio-input mt-1.5 w-full px-3 py-2 text-sm"
          />
          {errorText('email')}
        </div>
      </div>
      <fieldset>
        <legend className="text-xs font-medium">{t.topic}</legend>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {t.topics.map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={topic === index}
              onClick={() => setTopic(index)}
              className="classic-topic studio-press rounded-full px-3 py-1 text-xs"
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="cf-message" className="block text-xs font-medium">
          {t.message}
        </label>
        <textarea
          {...field('message')}
          rows={5}
          placeholder={t.placeholderMessage}
          className="studio-input mt-1.5 w-full resize-y px-3 py-2 text-sm leading-relaxed"
        />
        {errorText('message')}
      </div>
      <button type="submit" className="studio-cta studio-press inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-sm font-semibold">
        <Send className="h-4 w-4" aria-hidden="true" />
        {t.send}
      </button>
    </form>
  );
}

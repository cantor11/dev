import { useEffect, useId, useRef } from 'react';
import { FileText, Mail } from 'lucide-react';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { type Locale, PROFILE } from '@/data/portfolioData';
import { buildMailtoDraft } from '@/utils/contactValidation';

interface ContactDraftPanelProps {
  locale: Locale;
  name: string;
  email: string;
  subject: string;
  message: string;
  unavailable: boolean;
  onEdit: () => void;
}

const ACTION = 'studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-3 py-2 text-xs font-medium';

export default function ContactDraftPanel({ locale, name, email, subject, message, unavailable, onEdit }: ContactDraftPanelProps) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const es = locale === 'es';
  const body = `${message.trim()}\n\n${es ? 'De' : 'From'}: ${name.trim()} <${email.trim()}>`;
  const { mailtoHref } = buildMailtoDraft({ to: PROFILE.email, subject, body });

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="space-y-4 text-sm">
      <div>
        <h3 ref={heading} tabIndex={-1} className="flex items-center gap-2 font-semibold">
          <FileText className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          {es ? 'Borrador de correo' : 'Email draft'}
        </h3>
        <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
          {unavailable && (es ? 'El envío directo no está disponible. El mensaje aún está por enviar. ' : 'Direct sending is unavailable. This message is still unsent. ')}
          {es
            ? 'Copia el asunto y el mensaje en Gmail, Outlook o el correo que uses habitualmente.'
            : 'Copy the subject and message into Gmail, Outlook, or the email service you use.'}
        </p>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)]">{es ? 'Para' : 'To'}</span>
          <input readOnly data-contact-clipboard aria-label={es ? 'Correo del destinatario' : 'Recipient email'}
            value={PROFILE.email} className="studio-input min-w-0 px-2 py-1.5 text-xs" />
          <CopyValueButton locale={locale} value={PROFILE.email} label={es ? 'correo del destinatario' : 'recipient email'} />
          <label htmlFor={`${id}-subject`} className="text-xs text-[var(--text-secondary)]">{es ? 'Asunto' : 'Subject'}</label>
          <input id={`${id}-subject`} readOnly data-contact-clipboard value={subject.trim()}
            className="studio-input min-w-0 px-2 py-1.5 text-xs" />
          <CopyValueButton locale={locale} value={subject.trim()} label={es ? 'asunto' : 'subject'} />
        </div>
        <textarea aria-label={es ? 'Mensaje del borrador' : 'Draft message'} readOnly data-contact-clipboard
          value={body} rows={4} className="studio-input block w-full resize-y px-3 py-2 text-sm" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyValueButton locale={locale} value={body} label={es ? 'mensaje' : 'message'} showLabel />
        <a href={mailtoHref} className={ACTION}>
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          {es ? 'Abrir app de correo' : 'Open mail app'}
        </a>
        <button type="button" className={ACTION} onClick={onEdit}>
          {es ? 'Editar mensaje' : 'Edit message'}
        </button>
      </div>
    </div>
  );
}

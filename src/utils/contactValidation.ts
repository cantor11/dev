export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_CONTACT_NAME_LENGTH = 2;
export const MIN_CONTACT_SUBJECT_LENGTH = 3;
export const MAX_CONTACT_SUBJECT_LENGTH = 80;
export const MIN_CONTACT_MESSAGE_LENGTH = 10;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function buildMailtoDraft(params: {
  to: string;
  subject: string;
  body: string;
}): { mailtoHref: string; plainText: string } {
  const subject = params.subject.trim();
  const body = params.body.trim();
  return {
    mailtoHref: `mailto:${params.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    plainText: `${subject}\n\n${body}`,
  };
}

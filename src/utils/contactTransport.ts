import type { Locale } from '@/data/portfolioData';

const DEFAULT_ENDPOINT = '/api/contact';
const TIMEOUT_MS = 12_000;

export function getContactEndpoint(): string {
  const configured = (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined)?.trim();
  return configured || DEFAULT_ENDPOINT;
}

export interface ContactSubmission {
  name: string;
  email: string;
  topic: string;
  message: string;
  company: string;
  elapsedMs: number;
  locale: Locale;
  privacyVersion: string;
  turnstileToken?: string;
}

export type ContactSubmitOutcome =
  | { kind: 'sent' }
  | { kind: 'fallback' }
  | { kind: 'invalid'; field?: string }
  | { kind: 'captcha' }
  | { kind: 'privacy-version' }
  | { kind: 'rate-limited' }
  | { kind: 'error' };

/**
 * Shared client transport for both 2D Classic and 3D Contact forms.
 * An absent endpoint can offer a draft. A failed request may have reached the
 * server, so it cannot confirm delivery or whether it is safe to send again.
 */
export async function submitContactMessage(
  payload: ContactSubmission,
  signal?: AbortSignal,
): Promise<ContactSubmitOutcome> {
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', onOuterAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(getContactEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') ?? '';
    const data = contentType.includes('application/json')
      ? (await response.json().catch(() => null)) as { ok?: boolean; sent?: boolean; error?: string; field?: string } | null
      : null;
    if (response.status === 404 || response.status === 405 ||
        (response.ok && contentType.includes('text/html')) ||
        (response.status === 503 && data?.error === 'not-configured')) {
      return { kind: 'fallback' };
    }
    if (response.ok && data?.ok === true && data.sent !== false) return { kind: 'sent' };

    if (response.status === 400 && data?.field) return { kind: 'invalid', field: data.field };
    if (response.status === 429) return { kind: 'rate-limited' };
    if (response.status === 403 && data?.error === 'captcha') return { kind: 'captcha' };
    if (response.status === 428 && data?.error === 'privacy-version') return { kind: 'privacy-version' };
    return { kind: 'error' };
  } catch {
    return { kind: 'error' };
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}

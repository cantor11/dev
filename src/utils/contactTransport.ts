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
  turnstileToken?: string;
}

export type ContactSubmitOutcome =
  | { kind: 'sent' }
  | { kind: 'fallback' }
  | { kind: 'invalid'; field?: string }
  | { kind: 'captcha' }
  | { kind: 'rate-limited' }
  | { kind: 'error' };

/**
 * Shared client transport for both 2D Classic and 3D Contact forms.
 * Falls back cleanly to mailto when no serverless endpoint exists behind the
 * current host (static hosting, offline, local dev without Vercel CLI).
 */
export async function submitContactMessage(
  payload: ContactSubmission,
  signal?: AbortSignal,
): Promise<ContactSubmitOutcome> {
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  signal?.addEventListener('abort', onOuterAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(getContactEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const isJson = response.headers.get('content-type')?.includes('application/json');
    if (!isJson || response.status === 404 || response.status === 405 || response.status === 503) {
      return { kind: 'fallback' };
    }
    if (response.ok) return { kind: 'sent' };

    const data = (await response.json().catch(() => ({}))) as { error?: string; field?: string };
    if (response.status === 400 && data.field) return { kind: 'invalid', field: data.field };
    if (response.status === 429) return { kind: 'rate-limited' };
    if (response.status === 403 && data.error === 'captcha') return { kind: 'captcha' };
    return { kind: 'error' };
  } catch {
    return { kind: 'fallback' };
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}

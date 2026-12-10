// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIVACY_POLICY_VERSION } from '@/data/privacyPolicy';
import {
  MIN_FILL_MS,
  OPTIONS,
  POST,
  buildEmail,
  escapeHtml,
  looksLikeBot,
  rateLimited,
  validateContact,
  verifyTurnstile,
} from '../../api/contact';

const valid = {
  name: 'Ana Gómez',
  email: 'ana@empresa.co',
  topic: 'Datos y ETL',
  message: 'Hola Junior, conversemos sobre una vacante.',
  company: '',
  elapsedMs: MIN_FILL_MS + 1000,
  locale: 'es',
  privacyVersion: PRIVACY_POLICY_VERSION,
};

function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://portafolio.vercel.app/api/contact', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://portafolio.vercel.app',
      host: 'portafolio.vercel.app',
      'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 200)}`,
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Contact function (Vercel + Resend)', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('CONTACT_TO_EMAIL', 'inbox@example.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('validates and cleans the fields', () => {
    expect(validateContact(valid)).toMatchObject({ ok: true, data: { name: 'Ana Gómez', locale: 'es' } });
    expect(validateContact({ ...valid, name: ' ' })).toEqual({ ok: false, field: 'name' });
    expect(validateContact({ ...valid, email: 'no-at-sign' })).toEqual({ ok: false, field: 'email' });
    expect(validateContact({ ...valid, message: 'corto' })).toEqual({ ok: false, field: 'message' });
    expect(validateContact(null)).toEqual({ ok: false, field: 'body' });
    const long = validateContact({ ...valid, message: 'x'.repeat(9000) });
    expect(long.ok && long.data.message.length).toBe(5000);
  });

  it('spots bots by the honeypot and by sending too fast', () => {
    expect(looksLikeBot(valid)).toBe(false);
    expect(looksLikeBot({ ...valid, company: 'Acme' })).toBe(true);
    expect(looksLikeBot({ ...valid, elapsedMs: 300 })).toBe(true);
    expect(looksLikeBot({ ...valid, elapsedMs: undefined })).toBe(true);
  });

  it('escapes the message in the HTML email and keeps a plain-text version', () => {
    expect(escapeHtml('<script>"x"&\'y\'</script>')).toBe('&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;');
    const email = buildEmail({ ...valid, message: '<b>hola</b>' });
    expect(email.subject).toBe('[Portafolio] Datos y ETL · Ana Gómez');
    expect(email.html).toContain('&lt;b&gt;hola&lt;/b&gt;');
    expect(email.html).not.toContain('<b>hola</b>');
    expect(email.text).toContain('<b>hola</b>');
  });

  it('rate-limits a burst from one client', () => {
    const key = `burst-${Date.now()}`;
    const results = Array.from({ length: 6 }, () => rateLimited(key));
    expect(results.slice(0, 5).every((r) => !r)).toBe(true);
    expect(results[5]).toBe(true);
  });

  it('sends through Resend with the visitor as reply-to', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"id":"1"}', { status: 200 }));
    const response = await POST(request(valid));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, sent: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    const payload = JSON.parse(String((init as RequestInit).body));
    expect(payload).toMatchObject({ to: ['inbox@example.com'], reply_to: 'ana@empresa.co' });
    expect(payload.text).toContain(`Autorización de tratamiento de datos · Política ${PRIVACY_POLICY_VERSION} · ES · `);
    expect(payload.html).toContain(`Autorización de tratamiento de datos · Política ${PRIVACY_POLICY_VERSION} · ES · `);
    expect(payload.text).toMatch(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/);
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer re_test' });
  });

  it('requires authorization for the current policy before asking providers to process the submission', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '0x_secret_test');
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    for (const privacyVersion of [undefined, '2025-01-01']) {
      const response = await POST(request({ ...valid, privacyVersion, turnstileToken: 'good-token' }));
      expect(response.status).toBe(428);
      expect(await response.json()).toEqual({ ok: false, error: 'privacy-version' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects other origins, missing configuration, invalid data and answers bots without sending', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    expect((await POST(request(valid, { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await POST(request({ ...valid, email: 'x' }))).status).toBe(400);
    expect((await POST(request('not json'))).status).toBe(400);
    const rejected = await POST(request({ ...valid, company: 'Acme' }));
    expect(rejected.status).toBe(200);
    expect(await rejected.json()).toEqual({ ok: true, sent: false });
    expect(fetchMock).not.toHaveBeenCalled();
    vi.stubEnv('RESEND_API_KEY', '');
    expect((await POST(request(valid))).status).toBe(503);
  });

  it('reports a delivery failure from Resend as 502', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"message":"bad"}', { status: 422 }));
    expect((await POST(request(valid))).status).toBe(502);
  });

  it('handles CORS preflight for allowed origins and rejects unknown origins', () => {
    vi.stubEnv('ALLOWED_ORIGINS', 'https://cantor11.github.io');
    const ok = OPTIONS(
      new Request('https://portafolio.vercel.app/api/contact', {
        method: 'OPTIONS',
        headers: { origin: 'https://cantor11.github.io', host: 'portafolio.vercel.app' },
      }),
    );
    expect(ok.status).toBe(204);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://cantor11.github.io');

    const denied = OPTIONS(
      new Request('https://portafolio.vercel.app/api/contact', {
        method: 'OPTIONS',
        headers: { origin: 'https://evil.example', host: 'portafolio.vercel.app' },
      }),
    );
    expect(denied.status).toBe(403);
  });

  it('enforces Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '0x_secret_test');

    // Missing token -> 403 captcha without calling Resend
    const missingFetch = vi.spyOn(globalThis, 'fetch');
    const missing = await POST(request({ ...valid, elapsedMs: 200 }));
    expect(missing.status).toBe(403);
    expect(await missing.json()).toEqual({ ok: false, error: 'captcha' });
    expect(missingFetch).not.toHaveBeenCalled();

    // Invalid token rejected by siteverify -> 403 captcha
    missingFetch.mockResolvedValueOnce(new Response('{"success":false}', { status: 200 }));
    const rejected = await POST(request({ ...valid, turnstileToken: 'bad-token' }));
    expect(rejected.status).toBe(403);
    expect(missingFetch).toHaveBeenCalledTimes(1);

    // Valid token verified by siteverify -> calls Resend and returns 200
    missingFetch
      .mockResolvedValueOnce(new Response('{"success":true}', { status: 200 }))
      .mockResolvedValueOnce(new Response('{"id":"email_123"}', { status: 200 }));
    const ok = await POST(request({ ...valid, elapsedMs: 200, turnstileToken: 'good-token' }));
    expect(ok.status).toBe(200);
    expect(missingFetch).toHaveBeenCalledTimes(3);
    expect(missingFetch.mock.calls[1][0]).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(missingFetch.mock.calls[2][0]).toBe('https://api.resend.com/emails');

    // Helper rejects empty/oversized tokens directly
    expect(await verifyTurnstile('', '0x_secret_test', '1.2.3.4')).toBe(false);
    expect(await verifyTurnstile('a'.repeat(3000), '0x_secret_test', '1.2.3.4')).toBe(false);
  });

  it('rejects oversized payloads with 413', async () => {
    const huge = JSON.stringify({ ...valid, message: 'x'.repeat(20_000) });
    const res = await POST(request(huge));
    expect(res.status).toBe(413);
  });
});

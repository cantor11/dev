/**
 * POST /api/contact: serverless contact form for Vercel, delivered by Resend.
 *
 * The browser never talks to Resend: this function validates the message,
 * verifies Cloudflare Turnstile (when TURNSTILE_SECRET_KEY is configured),
 * filters bots (honeypot field, minimum fill time, Origin check, per-IP rate
 * limit) and calls the Resend REST API with the secret key, which only exists
 * as a Vercel environment variable. `reply_to` is the visitor, so answering
 * the email answers them.
 *
 * Environment (Vercel -> Settings -> Environment Variables):
 * - RESEND_API_KEY        required, "re_..."
 * - CONTACT_TO_EMAIL      required, inbox that receives the messages
 * - CONTACT_FROM_EMAIL    optional, "Portafolio <contacto@tu-dominio.com>" once
 *                         the domain is verified in Resend; defaults to onboarding@resend.dev
 * - TURNSTILE_SECRET_KEY  optional (recommended), Cloudflare Turnstile secret key
 * - ALLOWED_ORIGINS       optional, comma-separated extra origins (e.g. https://cantor11.github.io)
 */

import { PRIVACY_POLICY_VERSION } from '../src/data/privacyPolicy.js';

export interface ContactInput {
  name: string;
  email: string;
  topic: string;
  message: string;
  /** Honeypot: hidden from people, bots fill it. */
  company?: string;
  /** Milliseconds between showing the form and sending it. */
  elapsedMs?: number;
  /** Single-use Cloudflare Turnstile token verified server-side. */
  turnstileToken?: string;
  locale?: 'es' | 'en';
  privacyVersion?: string;
}

export type ValidationResult =
  | { ok: true; data: Required<Pick<ContactInput, 'name' | 'email' | 'topic' | 'message'>> & { locale: 'es' | 'en' } }
  | { ok: false; field: 'name' | 'email' | 'topic' | 'message' | 'body' };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIMITS = { name: 100, email: 200, topic: 80, message: 5000, token: 2048 } as const;
const MAX_BODY_BYTES = 16_384;
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
/** Minimum fill time for deployments without Turnstile. */
export const MIN_FILL_MS = 2500;

/** Collapses whitespace and strips control characters (no header tricks in the subject). */
function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

export function validateContact(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object') return { ok: false, field: 'body' };
  const raw = input as Record<string, unknown>;
  const name = clean(raw.name, LIMITS.name).replace(/\s+/g, ' ');
  const email = clean(raw.email, LIMITS.email);
  const topic = clean(raw.topic, LIMITS.topic).replace(/\s+/g, ' ') || 'Contacto';
  const message = clean(raw.message, LIMITS.message);
  if (name.length < 2) return { ok: false, field: 'name' };
  if (!EMAIL.test(email)) return { ok: false, field: 'email' };
  if (message.length < 10) return { ok: false, field: 'message' };
  const locale = raw.locale === 'en' ? 'en' : 'es';
  return { ok: true, data: { name, email, topic, message, locale } };
}

/** True when the request looks automated (honeypot filled or sent too fast). */
export function looksLikeBot(input: unknown, checkFillTime = true): boolean {
  if (!input || typeof input !== 'object') return true;
  const raw = input as Record<string, unknown>;
  if (typeof raw.company === 'string' && raw.company.trim() !== '') return true;
  if (!checkFillTime) return false;
  const elapsed = Number(raw.elapsedMs);
  return !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEmail(data: { name: string; email: string; topic: string; message: string }, authorization?: string) {
  const subject = `[Portafolio] ${data.topic} · ${data.name}`;
  const text = `${data.message}\n\n--\n${data.name} <${data.email}>\nEnviado desde el formulario del portafolio.${authorization ? `\n${authorization}` : ''}`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#161513">
<p style="margin:0 0 4px;color:#a3410f;font-size:12px;letter-spacing:.04em">${escapeHtml(data.topic)}</p>
<p style="margin:0 0 16px"><strong>${escapeHtml(data.name)}</strong> &lt;${escapeHtml(data.email)}&gt;</p>
<p style="margin:0;white-space:pre-wrap">${escapeHtml(data.message)}</p>
<hr style="border:0;border-top:1px solid #ddd;margin:24px 0 8px">
<p style="margin:0;color:#57524a;font-size:12px">Enviado desde el formulario del portafolio. Responde este correo para contestar.</p>
${authorization ? `<p style="margin:0;color:#57524a;font-size:12px">${escapeHtml(authorization)}</p>` : ''}
</div>`;
  return { subject, text, html };
}

/* Best-effort rate limit (per warm instance)
   Serverless instances are short-lived and not shared, so this only slows a
   burst from one client. For a hard limit add a Vercel Firewall rule. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function rateLimited(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_PER_WINDOW;
}

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(status: number, body: Record<string, unknown>, origin: string | null = null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin),
    },
  });
}

/** Same-origin requests only (plus ALLOWED_ORIGINS), so other sites cannot use the endpoint. */
function allowedOrigin(request: Request): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const extra = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const normalized = origin.replace(/\/$/, '');
  try {
    if (new URL(origin).host === host || extra.includes(normalized)) return origin;
    return null;
  } catch {
    return null;
  }
}

/** Verifies a Cloudflare Turnstile token on the server when TURNSTILE_SECRET_KEY is set. */
export async function verifyTurnstile(token: unknown, secret: string, remoteIp: string): Promise<boolean> {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > LIMITS.token) return false;

  const form = new URLSearchParams({ secret, response: trimmed });
  if (remoteIp && remoteIp !== 'unknown') form.set('remoteip', remoteIp);

  try {
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export function OPTIONS(request: Request): Response {
  const origin = allowedOrigin(request);
  if (!origin) return json(403, { ok: false, error: 'origin' });
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(request: Request): Promise<Response> {
  const origin = allowedOrigin(request);
  if (!origin) return json(403, { ok: false, error: 'origin' });

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) return json(503, { ok: false, error: 'not-configured' }, origin);

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'payload-too-large' }, origin);
  }

  const ip = (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  if (rateLimited(ip)) return json(429, { ok: false, error: 'rate-limited' }, origin);

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return json(400, { ok: false, error: 'body' }, origin);
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'payload-too-large' }, origin);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return json(400, { ok: false, error: 'body' }, origin);
  }

  const turnstileSecret = (process.env.TURNSTILE_SECRET_KEY ?? '').trim();
  // A valid challenge is stronger evidence than typing time, which is unreliable with pasted text.
  if (looksLikeBot(body, !turnstileSecret)) return json(200, { ok: true, sent: false }, origin);

  const result = validateContact(body);
  if (!result.ok) return json(400, { ok: false, error: 'invalid', field: result.field }, origin);

  const { privacyVersion, turnstileToken } = body as Record<string, unknown>;
  if (privacyVersion !== PRIVACY_POLICY_VERSION) {
    return json(428, { ok: false, error: 'privacy-version' }, origin);
  }

  if (turnstileSecret) {
    const verified = await verifyTurnstile(turnstileToken, turnstileSecret, ip);
    if (!verified) return json(403, { ok: false, error: 'captcha' }, origin);
  }

  const authorization = `Autorización de tratamiento de datos · Política ${privacyVersion} · ${result.data.locale.toUpperCase()} · ${new Date().toISOString()}`;
  const { subject, text, html } = buildEmail(result.data, authorization);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Portafolio <onboarding@resend.dev>',
      to: [to],
      reply_to: result.data.email,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    console.error('Resend error', response.status);
    return json(502, { ok: false, error: 'delivery' }, origin);
  }
  return json(200, { ok: true, sent: true }, origin);
}

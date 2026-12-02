import { useCallback, useEffect, useRef } from 'react';
import type { Locale } from '@/data/portfolioData';
import type { ThemeMode } from '@/stores/usePortfolioStore';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TOKEN_TIMEOUT_MS = 10_000;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      execution?: 'render' | 'execute';
      appearance?: 'always' | 'execute' | 'interaction-only';
      theme?: 'light' | 'dark' | 'auto';
      language?: string;
      callback?: (token: string) => void;
      'error-callback'?: () => void;
      'expired-callback'?: () => void;
    },
  ) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi | null> | null = null;

function loadTurnstileScript(): Promise<TurnstileApi | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.turnstile ?? null), { once: true });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile ?? null);
    script.onerror = () => {
      scriptPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function getTurnstileSiteKey(): string {
  return ((import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '').trim();
}

/**
 * Invisible / interaction-only Cloudflare Turnstile integration.
 * Loads zero external scripts when VITE_TURNSTILE_SITE_KEY is unset.
 * When configured, executes silently on submit to mint a fresh single-use token.
 */
export function useTurnstile(locale: Locale, theme: ThemeMode, siteKeyOverride?: string) {
  const siteKey = (siteKeyOverride ?? getTurnstileSiteKey()).trim();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const resolverRef = useRef<((token: string | null) => void) | null>(null);

  const settle = useCallback((token: string | null) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    resolve?.(token);
  }, []);

  useEffect(() => {
    if (!siteKey) return;
    let active = true;

    void loadTurnstileScript().then((api) => {
      const container = containerRef.current;
      if (!active || !api || !container) return;
      if (widgetIdRef.current) {
        api.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
      widgetIdRef.current = api.render(container, {
        sitekey: siteKey,
        execution: 'execute',
        appearance: 'interaction-only',
        theme,
        language: locale,
        callback: (token) => settle(token),
        'error-callback': () => settle(null),
        'expired-callback': () => settle(null),
      });
    });

    return () => {
      active = false;
      settle(null);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, locale, theme, settle]);

  const getToken = useCallback(async (): Promise<string | null | undefined> => {
    if (!siteKey) return undefined;
    const api = window.turnstile ?? (await loadTurnstileScript());
    const widgetId = widgetIdRef.current;
    if (!api || !widgetId) return null;

    return new Promise<string | null>((resolve) => {
      const timer = window.setTimeout(() => {
        settle(null);
      }, TOKEN_TIMEOUT_MS);
      resolverRef.current = (token) => {
        window.clearTimeout(timer);
        resolve(token);
      };
      try {
        api.reset(widgetId);
        api.execute(widgetId);
      } catch {
        settle(null);
      }
    });
  }, [siteKey, settle]);

  const reset = useCallback(() => {
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, []);

  return {
    containerRef,
    enabled: Boolean(siteKey),
    getToken,
    reset,
  };
}

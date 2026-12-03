import { useCallback, useEffect, useRef } from 'react';
import type { Locale } from '@/data/portfolioData';
import type { ThemeMode } from '@/stores/usePortfolioStore';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const SCRIPT_TIMEOUT_MS = 10_000;
const TOKEN_TIMEOUT_MS = 45_000;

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
      'timeout-callback'?: () => void;
    },
  ) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

interface Widget {
  api: TurnstileApi;
  id: string;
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
    const script = document.createElement('script');
    const finish = (api: TurnstileApi | null) => {
      window.clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      if (!api) {
        script.remove();
        scriptPromise = null;
      }
      resolve(api);
    };
    const timer = window.setTimeout(() => finish(null), SCRIPT_TIMEOUT_MS);
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => finish(window.turnstile ?? null);
    script.onerror = () => finish(null);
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
  const widgetRef = useRef<Widget | null>(null);
  const ensureWidgetRef = useRef<(() => Promise<Widget | null>) | null>(null);
  const resolverRef = useRef<((token: string | null) => void) | null>(null);

  const settle = useCallback((token: string | null) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    resolve?.(token);
  }, []);

  useEffect(() => {
    if (!siteKey) return;
    let active = true;

    const ensureWidget = async () => {
      const api = await loadTurnstileScript();
      const container = containerRef.current;
      if (!active || !api || !container) return null;
      if (!widgetRef.current) {
        const report = (token: string | null) => {
          if (active) settle(token);
        };
        try {
          const id = api.render(container, {
            sitekey: siteKey,
            execution: 'execute',
            appearance: 'interaction-only',
            theme,
            language: locale,
            callback: report,
            'error-callback': () => report(null),
            'expired-callback': () => report(null),
            'timeout-callback': () => report(null),
          });
          widgetRef.current = { api, id };
        } catch {
          return null;
        }
      }
      return widgetRef.current;
    };
    ensureWidgetRef.current = ensureWidget;
    void ensureWidget();

    return () => {
      active = false;
      ensureWidgetRef.current = null;
      settle(null);
      const widget = widgetRef.current;
      widgetRef.current = null;
      if (widget) widget.api.remove(widget.id);
    };
  }, [siteKey, locale, theme, settle]);

  const getToken = useCallback(async (): Promise<string | null | undefined> => {
    if (!siteKey) return undefined;
    const widget = await ensureWidgetRef.current?.();
    if (!widget || widget !== widgetRef.current) return null;

    return new Promise<string | null>((resolve) => {
      const timer = window.setTimeout(() => {
        settle(null);
      }, TOKEN_TIMEOUT_MS);
      resolverRef.current = (token) => {
        window.clearTimeout(timer);
        resolve(token);
      };
      try {
        widget.api.reset(widget.id);
        widget.api.execute(widget.id);
      } catch {
        settle(null);
      }
    });
  }, [siteKey, settle]);

  const reset = useCallback(() => {
    const widget = widgetRef.current;
    if (widget) widget.api.reset(widget.id);
  }, []);

  return {
    containerRef,
    enabled: Boolean(siteKey),
    getToken,
    reset,
  };
}

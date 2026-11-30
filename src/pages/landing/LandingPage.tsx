import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Globe, Moon, Sun } from 'lucide-react';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { LANDING_COPY } from '@/data/landingCopy';
import { PROFILE, STATIONS, type StationId } from '@/data/portfolioData';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { ScribbleCover } from '@/pages/landing/ScribbleCover';
import type { ScribbleDirection } from '@/pages/landing/scribbleTimeline';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';

const PLATE_WIDTH = 1600;
const PLATE_HEIGHT = 1000;
const ASSET_WAIT_TIMEOUT_MS = 2500;
// React 18 only forwards the lowercase attribute for <img fetchpriority>
const HERO_IMAGE_PRIORITY = { fetchpriority: 'high' } as Record<string, string>;

interface LandingPageProps {
  /** Warms up the lazy 3D chunk (and its GLB preloads) before the visitor enters. */
  onPrefetch: () => void;
  /** Runs inside the CTA click so audio can start under a user gesture. */
  onEnterIntent?: () => void;
}

function scheduleIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 400);
  return () => window.clearTimeout(id);
}

/**
 * 2D editorial cover shown before the 3D portfolio. A graphite scribble cover
 * unwinds on first entrance; "Ver portafolio" winds it back and mounts the
 * 3D scene behind the existing loader.
 */
export function LandingPage({ onPrefetch, onEnterIntent }: LandingPageProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const theme = usePortfolioStore((s) => s.theme);
  const targetSection = usePortfolioStore((s) => s.targetSection);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const toggleTheme = usePortfolioStore((s) => s.toggleTheme);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);

  const plateRef = useRef<HTMLImageElement>(null);
  const pendingStationRef = useRef<StationId>(targetSection);
  const [assetsReady, setAssetsReady] = useState(false);
  const [direction, setDirection] = useState<ScribbleDirection>('uncover');
  // Reduced motion skips the entrance entirely and shows the uncovered composition
  const [uncovered, setUncovered] = useState(readPrefersReducedMotion);
  const [ctaActive, setCtaActive] = useState(false);

  // Predecode the plate and wait for web fonts so the unwind reveals a finished page
  useEffect(() => {
    let cancelled = false;
    const img = plateRef.current;
    const imageReady = img
      ? (img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
        ).then(() => img.decode?.().catch(() => undefined))
      : Promise.resolve();
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, ASSET_WAIT_TIMEOUT_MS));

    Promise.race([Promise.all([imageReady, fontsReady]), timeout]).then(() => {
      if (!cancelled) setAssetsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Once the cover is gone, fetch the 3D chunk in idle time
  useEffect(() => {
    if (!uncovered) return;
    return scheduleIdle(onPrefetch);
  }, [uncovered, onPrefetch]);

  const handleSettled = useCallback(
    (finished: ScribbleDirection) => {
      if (finished === 'uncover') setUncovered(true);
      else enterPortfolio(pendingStationRef.current);
    },
    [enterPortfolio],
  );

  const enter = (station?: StationId) => {
    if (direction === 'cover') return;
    pendingStationRef.current = station ?? targetSection;
    onEnterIntent?.();
    onPrefetch();
    if (readPrefersReducedMotion()) {
      enterPortfolio(pendingStationRef.current);
      return;
    }
    setDirection('cover');
  };

  const activateCta = () => {
    setCtaActive(true);
    onPrefetch();
  };

  return (
    <div
      className="landing relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-[var(--bg-stage)] text-[var(--text-primary)]"
      data-cta-active={ctaActive ? 'true' : 'false'}
    >
      <div aria-hidden="true" className="landing-grid pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="landing-crop landing-crop--tl" />
      <span aria-hidden="true" className="landing-crop landing-crop--tr" />
      <span aria-hidden="true" className="landing-crop landing-crop--bl" />
      <span aria-hidden="true" className="landing-crop landing-crop--br" />

      <div className="relative z-10 mx-auto flex min-h-full max-w-[1440px] flex-col px-4 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-3 pt-5 sm:pt-7">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] border border-[var(--border-control)] font-display text-base italic text-[var(--accent-primary)]"
            >
              JC
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-medium tracking-tight">{PROFILE.shortName}</p>
              <p className="hidden truncate text-xs text-[var(--text-secondary)] sm:block">
                {PROFILE.university}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2" data-landing-controls>
            <SoundToggle compact />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? locale === 'es'
                    ? 'Cambiar a tema claro'
                    : 'Switch to light theme'
                  : locale === 'es'
                    ? 'Cambiar a tema oscuro'
                    : 'Switch to dark theme'
              }
              className="studio-control studio-press inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? (locale === 'es' ? 'Claro' : 'Light') : locale === 'es' ? 'Oscuro' : 'Dark'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={locale === 'es' ? 'Cambiar idioma a inglés' : 'Switch language to Spanish'}
              className="studio-control studio-press inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 font-mono text-xs font-medium"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
              <span>{locale.toUpperCase()}</span>
            </button>
          </div>
        </header>

        <main className="grid flex-1 grid-cols-1 items-end gap-8 py-8 lg:grid-cols-12 lg:gap-12 lg:py-10">
          <section
            aria-labelledby="landing-title"
            className="order-2 flex flex-col lg:order-1 lg:col-span-6 xl:col-span-5"
          >
            <p className="font-mono text-xs tracking-wide text-[var(--accent-primary)]">
              {LANDING_COPY.eyebrow[locale]}
            </p>
            <h1
              id="landing-title"
              className="mt-3 font-display text-[clamp(3.25rem,8vw,7.25rem)] leading-[0.92] font-medium tracking-[-0.02em]"
            >
              <span className="block">Junior</span> <span className="block">Cantor</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-[var(--text-primary)] sm:text-lg">
              {LANDING_COPY.role[locale]}
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
              {PROFILE.summary[locale]}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => enter()}
                onPointerEnter={activateCta}
                onPointerLeave={() => setCtaActive(false)}
                onFocus={activateCta}
                onBlur={() => setCtaActive(false)}
                className="studio-cta studio-press landing-cta inline-flex items-center justify-center gap-2.5 rounded-[6px] px-6 py-3 text-sm font-semibold"
              >
                <span>{LANDING_COPY.cta[locale]}</span>
                <ArrowRight className="landing-cta__arrow h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={PROFILE.cvPath}
                download="Junior_Cantor_CV.pdf"
                className="landing-link inline-flex items-center justify-center gap-2 rounded-[6px] px-3 py-3 text-sm font-medium text-[var(--text-primary)] sm:justify-start"
              >
                <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{LANDING_COPY.resume[locale]}</span>
              </a>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{LANDING_COPY.ctaHint[locale]}</p>

            <dl className="mt-8 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-3">
              {LANDING_COPY.facts.map((fact) => (
                <div key={fact.label.es}>
                  <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{fact.label[locale]}</dt>
                  <dd className="mt-0.5 text-sm text-[var(--text-primary)]">{fact.value[locale]}</dd>
                </div>
              ))}
            </dl>
          </section>

          <figure className="landing-plate order-1 lg:order-2 lg:col-span-6 xl:col-span-7">
            <div
              className="relative overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[#11100e]"
              style={{ aspectRatio: `${PLATE_WIDTH} / ${PLATE_HEIGHT}` }}
            >
              <img
                ref={plateRef}
                src={withBase('images/landing/estudio-render-1600.webp')}
                srcSet={`${withBase('images/landing/estudio-render-800.webp')} 800w, ${withBase('images/landing/estudio-render-1600.webp')} 1600w`}
                sizes="(min-width: 1280px) 58vw, (min-width: 1024px) 50vw, 100vw"
                width={PLATE_WIDTH}
                height={PLATE_HEIGHT}
                alt={LANDING_COPY.plateAlt[locale]}
                {...HERO_IMAGE_PRIORITY}
                decoding="async"
                className="landing-plate__image h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-2.5 flex items-center justify-between gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
              <span>{LANDING_COPY.plateCaption[locale]}</span>
              <span aria-hidden="true">01 / 05</span>
            </figcaption>
          </figure>
        </main>

        <footer className="border-t border-[var(--border-subtle)] py-4 sm:py-5">
          <nav aria-label={LANDING_COPY.contents[locale]}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                {LANDING_COPY.contents[locale]}
              </p>
              <ol className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:flex md:flex-wrap md:gap-1.5">
                {STATIONS.map((station) => (
                  <li key={station.id}>
                    <button
                      type="button"
                      onClick={() => enter(station.id)}
                      aria-label={`${LANDING_COPY.enterStation[locale]} ${station.label[locale]}`}
                      className="landing-index studio-press inline-flex w-full items-baseline gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-sm text-[var(--text-secondary)]"
                    >
                      <span className="font-mono text-[11px] text-[var(--accent-primary)]">0{station.index}</span>
                      <span className="landing-index__label">{station.label[locale]}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="hidden font-mono text-[11px] text-[var(--text-secondary)] xl:block">
                {LANDING_COPY.contentsHint[locale]}
              </p>
            </div>
          </nav>
        </footer>
      </div>

      {(!uncovered || direction === 'cover') && (
        <ScribbleCover
          direction={direction}
          ready={assetsReady}
          onSettled={handleSettled}
          initialProgress={uncovered ? 1 : 0}
        />
      )}
    </div>
  );
}

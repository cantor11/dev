import type { CSSProperties } from 'react';
import { RollText } from '@/components/motion/RollText';
import { ScrambleText } from '@/components/motion/ScrambleText';
import { useMagnetic } from '@/hooks/useMagnetic';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { NewTabHint } from '@/components/a11y/NewTabHint';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { LocaleToggle, ThemeToggle } from '@/components/ui/PageToggles';
import { LANDING_COPY } from '@/data/landingCopy';
import { PROFILE, STATIONS, type StationId } from '@/data/portfolioData';
import { readPrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { ScribbleCover } from '@/pages/landing/ScribbleCover';
import type { ScribbleDirection } from '@/pages/landing/scribbleTimeline';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { withBase } from '@/utils/assetUrl';
import { detectWebGLSupport } from '@/utils/webglSupport';

const PLATE_WIDTH = 1600;
const PLATE_HEIGHT = 1184;
/** Cover tone per theme: always graphite, but lifted on the dark page so the unwind reads. */
const COVER_COLOR = { dark: '#24221e', light: '#11100e' } as const;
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
/** Time from the start of the cover unwind to the page entrance. */
const ENTRANCE_DELAY_MS = 650;

function enterDelay(ms: number): CSSProperties {
  return { '--enter-delay': `${ms}ms` } as CSSProperties;
}

export function LandingPage({ onPrefetch, onEnterIntent }: LandingPageProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const theme = usePortfolioStore((s) => s.theme);
  const targetSection = usePortfolioStore((s) => s.targetSection);
  const enterPortfolio = usePortfolioStore((s) => s.enterPortfolio);
  const openClassic = usePortfolioStore((s) => s.openClassic);
  const openResumeModal = usePortfolioStore((s) => s.openResumeModal);

  const plateRef = useRef<HTMLImageElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const ctaMagnetRef = useMagnetic<HTMLSpanElement>();
  const pendingStationRef = useRef<StationId>(targetSection);
  const [assetsReady, setAssetsReady] = useState(false);
  const [direction, setDirection] = useState<ScribbleDirection>('uncover');
  // Every load (and refresh) starts covered; reduced motion turns the unwind into a fade
  const [uncovered, setUncovered] = useState(false);
  const [ctaActive, setCtaActive] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  // Page entrance (line settle, wipes, signal rule): starts while the cover unwinds
  const [entered, setEntered] = useState(false);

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
    let timeoutId = 0;
    const timeout = new Promise<void>((resolve) => {
      timeoutId = window.setTimeout(resolve, ASSET_WAIT_TIMEOUT_MS);
    });

    Promise.race([Promise.all([imageReady, fontsReady]), timeout]).then(() => {
      window.clearTimeout(timeoutId);
      if (!cancelled) setAssetsReady(true);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    if (!assetsReady) return;
    const id = window.setTimeout(() => setEntered(true), ENTRANCE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [assetsReady, reducedMotion]);

  // Pointer light over the grid and a slight tilt of the setup (fine pointers only)
  useEffect(() => {
    const root = rootRef.current;
    const plate = plateRef.current;
    if (!root || !plate || reducedMotion) return;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    let last: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      if (!last) return;
      const rootRect = root.getBoundingClientRect();
      const rect = plate.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      root.style.setProperty('--px', `${Math.round(last.clientX - rootRect.left)}px`);
      root.style.setProperty('--py', `${Math.round(last.clientY - rootRect.top + root.scrollTop)}px`);
      root.style.setProperty('--tilt-x', clamp((last.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)).toFixed(3));
      root.style.setProperty('--tilt-y', clamp((last.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)).toFixed(3));
      root.dataset.pointer = 'on';
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      last = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      root.dataset.pointer = 'off';
      root.style.setProperty('--tilt-x', '0');
      root.style.setProperty('--tilt-y', '0');
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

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
    // No WebGL2, or only a software rasterizer: the classic view, not a frozen scene
    const support = detectWebGLSupport();
    if (support !== 'hardware') {
      openClassic(support === 'none' ? 'no-webgl' : 'software');
      return;
    }
    // The main call to action always starts the tour at Sobre Mi; the station
    // links of the footer still jump straight to their station
    pendingStationRef.current = station ?? 'sobre-mi';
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
      ref={rootRef}
      className="landing relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-[var(--bg-stage)] text-[var(--text-primary)]"
      data-cta-active={ctaActive ? 'true' : 'false'}
      data-motion={reducedMotion ? 'reduced' : 'full'}
      data-entrance={entered ? 'in' : 'pending'}
    >
      <div aria-hidden="true" className="landing-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="landing-spotlight" />
      <span aria-hidden="true" className="landing-crop landing-crop--tl" />
      <span aria-hidden="true" className="landing-crop landing-crop--tr" />
      <span aria-hidden="true" className="landing-crop landing-crop--bl" />
      <span aria-hidden="true" className="landing-crop landing-crop--br" />

      <div className="relative z-10 mx-auto flex min-h-full max-w-[1440px] flex-col px-4 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-3 pt-5 sm:pt-7">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="shrink-0 font-display text-[1.375rem] italic leading-none text-[var(--accent-primary)]"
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
            <SoundToggle />
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </header>

        <main className="grid flex-1 grid-cols-1 items-center gap-8 py-8 lg:grid-cols-12 lg:gap-12 lg:py-12">
          <section
            aria-labelledby="landing-title"
            className="order-2 flex flex-col lg:order-1 lg:col-span-6 xl:col-span-5"
          >
            <p className="font-mono text-xs tracking-wide text-[var(--accent-primary)]">
              {reducedMotion ? (
                LANDING_COPY.eyebrow[locale]
              ) : entered ? (
                <ScrambleText key={locale} text={LANDING_COPY.eyebrow[locale]} animateOnMount />
              ) : (
                <span className="invisible">{LANDING_COPY.eyebrow[locale]}</span>
              )}
            </p>
            <h1
              id="landing-title"
              className="mt-3 font-display text-[clamp(3.25rem,8vw,7.25rem)] leading-[0.92] font-medium tracking-[-0.02em]"
            >
              <span className="enter-rise block" style={enterDelay(0)}>
                Junior
              </span>{' '}
              <span className="enter-rise block" style={enterDelay(110)}>
                Cantor
              </span>
            </h1>
            <p className="enter-wipe mt-5 max-w-md text-base text-[var(--text-primary)] sm:text-lg" style={enterDelay(280)}>
              {LANDING_COPY.role[locale]}
            </p>
            <p className="enter-wipe mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]" style={enterDelay(380)}>
              {PROFILE.summary[locale]}
            </p>

            <div className="enter-fade mt-7 flex flex-col gap-3 sm:flex-row sm:items-center" style={enterDelay(500)}>
              <span ref={ctaMagnetRef} className="magnetic">
                <button
                  type="button"
                  onClick={() => enter()}
                  onPointerEnter={activateCta}
                  onPointerLeave={() => setCtaActive(false)}
                  onFocus={activateCta}
                  onBlur={() => setCtaActive(false)}
                  className="studio-cta studio-press landing-cta roll-host inline-flex items-center justify-center gap-2.5 rounded-[6px] px-6 py-3 text-sm font-semibold"
                >
                  <RollText text={LANDING_COPY.cta[locale]} />
                  <ArrowRight className="landing-cta__arrow h-4 w-4" aria-hidden="true" />
                </button>
              </span>
              <button
                type="button"
                onClick={openResumeModal}
                aria-haspopup="dialog"
                className="landing-link roll-host inline-flex items-center justify-center gap-2 rounded-[6px] px-3 py-3 text-sm font-medium text-[var(--text-primary)] sm:justify-start"
              >
                <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <RollText text={LANDING_COPY.resume[locale]} />
              </button>
            </div>
            <p className="enter-fade mt-2 text-xs text-[var(--text-secondary)]" style={enterDelay(580)}>
              {LANDING_COPY.ctaHint[locale]}
              <span aria-hidden="true"> · </span>
              <button
                type="button"
                onClick={() => openClassic()}
                className="landing-text-link font-medium text-[var(--text-primary)]"
              >
                {LANDING_COPY.classic[locale]}
              </button>
            </p>
            <ul
              aria-label={locale === 'es' ? 'Contacto directo' : 'Direct contact'}
              className="enter-fade mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
              style={enterDelay(620)}
            >
              <li className="inline-flex items-center gap-1">
                <a href={`mailto:${PROFILE.email}`} className="landing-text-link inline-flex items-center font-mono">
                  {PROFILE.email}
                </a>
                <CopyValueButton
                  value={PROFILE.email}
                  label={locale === 'es' ? 'correo' : 'email'}
                  locale={locale}
                />
              </li>
              <li className="inline-flex items-center">
                <a href={PROFILE.linkedinUrl} target="_blank" rel="noreferrer noopener" className="landing-text-link inline-flex items-center">
                  LinkedIn
                  <NewTabHint locale={locale} />
                </a>
              </li>
              <li className="inline-flex items-center">
                <a href={PROFILE.githubUrl} target="_blank" rel="noreferrer noopener" className="landing-text-link inline-flex items-center">
                  GitHub
                  <NewTabHint locale={locale} />
                </a>
              </li>
            </ul>

            {/* Signal rule: a copper line draws across, then settles into the divider */}
            <div aria-hidden="true" className="landing-rule mt-8" style={enterDelay(640)} />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 pt-5 sm:grid-cols-3">
              {LANDING_COPY.facts.map((fact, i) => (
                <div key={fact.label.es} className="enter-fade" style={enterDelay(760 + i * 80)}>
                  <dt className="font-mono text-[11px] text-[var(--text-secondary)]">{fact.label[locale]}</dt>
                  <dd className="mt-0.5 text-sm text-[var(--text-primary)]">{fact.value[locale]}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Cutout render with alpha: the setup sits on the page, no frame or box */}
          <figure className="landing-plate order-1 mx-auto w-full max-w-3xl lg:order-2 lg:col-span-6 xl:col-span-7">
            <img
              ref={plateRef}
              src={withBase('images/landing/estudio-setup-1600.webp')}
              srcSet={`${withBase('images/landing/estudio-setup-800.webp')} 800w, ${withBase('images/landing/estudio-setup-1600.webp')} 1600w`}
              sizes="(min-width: 1280px) 50vw, (min-width: 1024px) 46vw, 100vw"
              width={PLATE_WIDTH}
              height={PLATE_HEIGHT}
              alt={LANDING_COPY.plateAlt[locale]}
              {...HERO_IMAGE_PRIORITY}
              decoding="async"
              className="landing-plate__image h-auto w-full"
            />
            <figcaption className="mt-1 text-center font-mono text-[11px] text-[var(--text-secondary)]">
              {LANDING_COPY.plateCaption[locale]}
            </figcaption>
          </figure>
        </main>

        <footer className="border-t border-[var(--border-subtle)] py-4 sm:py-5">
          <nav aria-label={LANDING_COPY.contents[locale]} className="enter-fade" style={enterDelay(940)}>
            <div className="flex flex-col items-center gap-2">
              <ol className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
                {STATIONS.map((station) => (
                  <li key={station.id}>
                    <button
                      type="button"
                      onClick={() => enter(station.id)}
                      aria-label={`${LANDING_COPY.enterStation[locale]} ${station.label[locale]}`}
                      className="landing-index roll-host studio-press inline-flex items-baseline gap-2 rounded-[4px] px-2.5 py-1.5 text-sm text-[var(--text-secondary)]"
                    >
                      <span className="font-mono text-[11px] text-[var(--accent-primary)]">0{station.index}</span>
                      <span className="landing-index__label">
                        <RollText text={station.label[locale]} />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="text-center font-mono text-[11px] text-[var(--text-secondary)]">
                {LANDING_COPY.contents[locale]} · {LANDING_COPY.contentsHint[locale]}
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
          coverColor={COVER_COLOR[theme]}
        />
      )}
    </div>
  );
}

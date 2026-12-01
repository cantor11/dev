import { type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Download, Settings } from 'lucide-react';
import { SettingsPanel } from '@/components/hud/SettingsPanel';
import { SoundToggle } from '@/components/hud/SoundToggle';
import { useMagnetic } from '@/hooks/useMagnetic';
import { PROFILE, STATIONS, getStationById } from '@/data/portfolioData';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/** Collapsed regions stay mounted for the height animation but leave the tab order. */
function inertWhen(closed: boolean): Record<string, string> {
  return closed ? { inert: '' } : {};
}

function useIsMobileNav(): boolean {
  const query = '(max-width: 767px)';
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches),
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    setMatches(mql.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);
  return matches;
}

/**
 * Top HUD: brand, the five stations and two actions (settings gear and the
 * resume). Sound, theme, language and graphics live behind the gear so the
 * bar stays readable.
 */
export function TopNavHUD() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const resumeMagnetRef = useMagnetic<HTMLSpanElement>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isMobileNav = useIsMobileNav();
  const navButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverPillRef = useRef<HTMLLIElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const settingsToggleRef = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  const targetSection = usePortfolioStore((s) => s.targetSection);
  const isTransitioning = usePortfolioStore((s) => s.isTransitioning);
  const transitionRequestId = usePortfolioStore((s) => s.transitionRequestId);
  const flightDurationMs = usePortfolioStore((s) => s.flightDurationMs);
  const locale = usePortfolioStore((s) => s.locale);
  const navigateTo = usePortfolioStore((s) => s.navigateTo);
  const returnToLanding = usePortfolioStore((s) => s.returnToLanding);

  const activeStation = getStationById(targetSection);
  const activeIndex = STATIONS.findIndex((s) => s.id === targetSection);
  const es = locale === 'es';

  // Sliding copper indicator: measured from the active button, moved with transforms
  useLayoutEffect(() => {
    const measure = () => {
      const button = navButtonRefs.current[activeIndex];
      if (!button || button.offsetWidth === 0) return;
      setIndicator((prev) => ({
        x: button.offsetLeft + 10,
        width: Math.max(0, button.offsetWidth - 20),
        ready: prev.ready || prev.width > 0,
      }));
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [activeIndex, locale, isMobileNav]);

  // Hover pill: one soft plate that glides between the station tabs under the
  // mouse instead of each tab lighting up on its own. Written straight to the
  // DOM (no re-render per hover); touch keeps the plain pressed state.
  const showHoverPill = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const pill = hoverPillRef.current;
    if (!pill || event.pointerType !== 'mouse') return;
    const button = event.currentTarget;
    const wasHidden = pill.dataset.visible !== 'true';
    pill.style.width = `${button.offsetWidth}px`;
    pill.style.height = `${button.offsetHeight}px`;
    pill.style.transform = `translate3d(${button.offsetLeft}px, ${button.offsetTop}px, 0)`;
    // From hidden, settle on the tab before fading in so it never slides in from the last spot
    if (wasHidden) pill.getBoundingClientRect();
    pill.dataset.visible = 'true';
  };
  const hideHoverPill = () => {
    if (hoverPillRef.current) hoverPillRef.current.dataset.visible = 'false';
  };

  // Escape closes the open layer and returns focus to the control that opened it
  useEffect(() => {
    if (!mobileMenuOpen && !settingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (settingsOpen) {
        setSettingsOpen(false);
        settingsToggleRef.current?.focus();
      } else if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, settingsOpen]);

  // Light dismiss: a press outside the panel and its gear closes the settings
  useEffect(() => {
    if (!settingsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (settingsPanelRef.current?.contains(target) || settingsToggleRef.current?.contains(target)) return;
      setSettingsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [settingsOpen]);

  return (
    <header
      data-transitioning={isTransitioning ? 'true' : 'false'}
      className="hud-safe-top pointer-events-none fixed inset-x-0 top-0 z-40"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="pointer-events-auto relative mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[6px] studio-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5 lg:flex-nowrap">
            {/* Way out (top-left corner) and brand */}
            <div className="order-1 flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={returnToLanding}
                aria-keyshortcuts="Escape"
                aria-label={es ? 'Volver a la portada' : 'Back to the cover'}
                title={es ? 'Volver a la portada (Esc)' : 'Back to the cover (Esc)'}
                className="home-exit studio-control studio-press inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
              >
                <ArrowLeft className="home-exit__icon h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="hidden sm:inline">{es ? 'Inicio' : 'Home'}</span>
                <kbd className="hidden rounded-[3px] border border-[var(--border-control)] px-1 font-mono text-[10px] leading-4 text-[var(--text-secondary)] lg:inline">
                  Esc
                </kbd>
              </button>
              <div className="min-w-0">
                <p className="whitespace-nowrap font-display text-base font-medium tracking-tight text-[var(--text-primary)] sm:text-lg">
                  {PROFILE.shortName}
                </p>
                <p className="hidden whitespace-nowrap text-xs text-[var(--text-secondary)] sm:block">
                  {PROFILE.role[locale]}
                </p>
              </div>
            </div>

            {/* Mobile drawer trigger (<768px) */}
            <div className="order-3 w-full border-t border-[var(--border-subtle)] pt-1.5 md:hidden">
              <button
                ref={mobileToggleRef}
                type="button"
                onClick={() => {
                  setMobileMenuOpen((prev) => !prev);
                  setSettingsOpen(false);
                }}
                aria-expanded={mobileMenuOpen}
                aria-controls="portfolio-station-nav"
                aria-label={es ? 'Abrir navegación de secciones' : 'Open sections navigation'}
                className="flex w-full items-center justify-between gap-2 rounded-[4px] px-1 py-1 text-left text-xs font-medium text-[var(--text-primary)]"
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                    0{activeStation.index} / 05
                  </span>
                  <span className="truncate font-semibold">{activeStation.label[locale]}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[var(--text-secondary)]">
                  <span>{es ? 'Secciones' : 'Sections'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </span>
              </button>
            </div>

            {/* Single semantic navigation landmark adapted across breakpoints */}
            <nav
              id="portfolio-station-nav"
              aria-label={es ? 'Estaciones del portafolio' : 'Portfolio stations'}
              data-open={mobileMenuOpen ? 'true' : 'false'}
              className="hud-drawer order-4 w-full md:border-t md:border-[var(--border-subtle)] md:pt-1.5 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0"
              {...inertWhen(isMobileNav && !mobileMenuOpen)}
            >
              <div className="hud-drawer__inner">
                <ul
                  onPointerLeave={hideHoverPill}
                  className="relative grid grid-cols-1 gap-1 border-t border-[var(--border-subtle)] pt-2 md:flex md:items-center md:justify-between md:border-t-0 md:pt-0 lg:justify-center lg:gap-1 xl:gap-2"
                >
                  <li
                    ref={hoverPillRef}
                    aria-hidden="true"
                    data-visible="false"
                    className="nav-hover-pill pointer-events-none absolute left-0 top-0 hidden md:block"
                  />
                  {STATIONS.map((station, index) => {
                    const isActive = targetSection === station.id;
                    return (
                      <li key={station.id}>
                        <button
                          ref={(el) => {
                            navButtonRefs.current[index] = el;
                          }}
                          type="button"
                          onClick={() => {
                            navigateTo(station.id);
                            setMobileMenuOpen(false);
                          }}
                          onPointerEnter={showHoverPill}
                          aria-current={isActive ? 'page' : undefined}
                          className={`studio-press relative flex w-full items-baseline justify-between gap-2 whitespace-nowrap rounded-[6px] px-3 py-2 text-xs md:inline-flex md:w-auto md:justify-start md:rounded-[4px] md:px-2.5 md:py-1.5 ${
                            isActive
                              ? 'border border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)] md:border-transparent md:bg-transparent'
                              : 'border border-transparent font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] md:hover:bg-transparent'
                          }`}
                        >
                          <span className="md:order-2">{station.label[locale]}</span>
                          <span
                            className={`font-mono text-[11px] md:order-1 ${
                              isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            0{station.index}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  <li
                    aria-hidden="true"
                    className="nav-indicator pointer-events-none absolute left-0 hidden h-[2px] bg-[var(--accent-primary)] md:block md:-bottom-[6px] lg:-bottom-[9px]"
                    data-ready={indicator.ready ? 'true' : 'false'}
                    style={{ width: indicator.width, transform: `translateX(${indicator.x}px)` }}
                  />
                </ul>
              </div>
            </nav>

            {/* Actions: master mute, settings gear and resume */}
            <div className="order-2 flex shrink-0 items-center gap-1.5 sm:gap-2 lg:order-3">
              <SoundToggle compact />
              <button
                ref={settingsToggleRef}
                type="button"
                onClick={() => {
                  setSettingsOpen((prev) => !prev);
                  setMobileMenuOpen(false);
                }}
                aria-expanded={settingsOpen}
                aria-controls="hud-settings-panel"
                aria-label={es ? 'Abrir ajustes de sonido, apariencia y gráficos' : 'Open sound, appearance and graphics settings'}
                data-open={settingsOpen ? 'true' : 'false'}
                className="settings-trigger studio-control inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium"
              >
                <Settings className="settings-trigger__icon h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="hidden xl:inline">{es ? 'Ajustes' : 'Settings'}</span>
              </button>

              <span ref={resumeMagnetRef} className="magnetic">
                <a
                  href={PROFILE.cvPath}
                  download="Junior_Cantor_CV.pdf"
                  className="inline-flex items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition studio-cta"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{es ? 'Hoja de vida' : 'Resume PDF'}</span>
                  <span className="sm:hidden">CV</span>
                </a>
              </span>
            </div>
          </div>

          {/* Flight progress: fills over exactly the camera flight duration */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden">
            {isTransitioning && (
              <div
                key={`${transitionRequestId}-${flightDurationMs}`}
                className="flight-progress h-full w-full bg-[var(--accent-primary)]"
                style={{ animationDuration: `${flightDurationMs}ms` }}
              />
            )}
          </div>
        </div>

        <SettingsPanel ref={settingsPanelRef} id="hud-settings-panel" open={settingsOpen} />
      </div>
    </header>
  );
}

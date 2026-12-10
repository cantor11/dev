import { Globe, Moon, Orbit, Sun } from 'lucide-react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { usePortfolioStore } from '@/stores/usePortfolioStore';
import { portfolioLocalePath } from '@/utils/preferences';

const CONTROL =
  'icon-tilt studio-control studio-press inline-flex items-center justify-center gap-1.5 rounded-[6px] h-9 px-2.5 text-xs font-medium';

/** Light/dark switch shared by the cover and the classic view. */
export function ThemeToggle() {
  const theme = usePortfolioStore((s) => s.theme);
  const locale = usePortfolioStore((s) => s.locale);
  const toggleTheme = usePortfolioStore((s) => s.toggleTheme);
  const es = locale === 'es';
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === 'dark'
          ? es
            ? 'Cambiar a tema claro'
            : 'Switch to light theme'
          : es
            ? 'Cambiar a tema oscuro'
            : 'Switch to dark theme'
      }
      title={
        theme === 'dark' ? (es ? 'Tema claro' : 'Light theme') : es ? 'Tema oscuro' : 'Dark theme'
      }
      className="icon-tilt studio-control studio-press inline-flex h-9 w-9 items-center justify-center rounded-[6px]"
    >
      {theme === 'dark' ? (
        <Sun className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
      )}
    </button>
  );
}

/** ES/EN switch shared by the cover and the classic view. */
export function LocaleToggle() {
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  const next = locale === 'es' ? 'en' : 'es';
  return (
    <a
      href={portfolioLocalePath(next)}
      hrefLang={next}
      onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        toggleLocale();
      }}
      // The visible code (ES or EN) starts the accessible name (WCAG 2.5.3)
      aria-label={locale === 'es' ? 'ES · Cambiar idioma a inglés' : 'EN · Switch language to Spanish'}
      className={`${CONTROL} font-mono`}
    >
      <Globe className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      <span>{locale.toUpperCase()}</span>
    </a>
  );
}

/**
 * Motion switch for the 2D views: lets visitors with OS animations disabled in
 * Windows opt into scrollytelling and reveals (or pause motion at any time).
 * Action label flips between Enable/Pause, so aria-pressed is omitted on purpose.
 */
export function MotionToggle() {
  const reduced = usePrefersReducedMotion();
  const locale = usePortfolioStore((s) => s.locale);
  const setAmbientMotion = usePortfolioStore((s) => s.setAmbientMotion);
  const es = locale === 'es';
  const label = reduced
    ? es
      ? 'Activar animaciones'
      : 'Enable animations'
    : es
      ? 'Pausar animaciones'
      : 'Pause animations';

  return (
    <button
      type="button"
      onClick={() => setAmbientMotion(reduced)}
      aria-label={label}
      title={label}
      className="icon-tilt studio-control studio-press inline-flex h-9 w-9 items-center justify-center rounded-[6px]"
    >
      <Orbit
        className={`h-4 w-4 ${reduced ? 'text-[var(--text-secondary)] opacity-60' : 'text-[var(--accent-primary)]'}`}
        aria-hidden="true"
      />
    </button>
  );
}

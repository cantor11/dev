import { Globe, Moon, Sun } from 'lucide-react';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

const CONTROL =
  'icon-tilt studio-control studio-press inline-flex items-center justify-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium';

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
      className={CONTROL}
    >
      {theme === 'dark' ? (
        <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {theme === 'dark' ? (es ? 'Claro' : 'Light') : es ? 'Oscuro' : 'Dark'}
      </span>
    </button>
  );
}

/** ES/EN switch shared by the cover and the classic view. */
export function LocaleToggle() {
  const locale = usePortfolioStore((s) => s.locale);
  const toggleLocale = usePortfolioStore((s) => s.toggleLocale);
  return (
    <button
      type="button"
      onClick={toggleLocale}
      // The visible code (ES or EN) starts the accessible name (WCAG 2.5.3)
      aria-label={locale === 'es' ? 'ES · Cambiar idioma a inglés' : 'EN · Switch language to Spanish'}
      className={`${CONTROL} font-mono`}
    >
      <Globe className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      <span>{locale.toUpperCase()}</span>
    </button>
  );
}

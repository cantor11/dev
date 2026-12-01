import type { Locale } from '@/data/portfolioData';

/** Screen reader hint for links that leave the page in a new tab (WCAG 3.2.5 advice). */
export function NewTabHint({ locale }: { locale: Locale }) {
  return (
    <span className="sr-only">{locale === 'es' ? ' (abre en una pestaña nueva)' : ' (opens in a new tab)'}</span>
  );
}

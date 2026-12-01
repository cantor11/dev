// Fonts are declared in notfound.css (latin only), so this page shares no chunk with the cover
import '@/pages/notfound/notfound.css';

/**
 * 404 page: same language and theme the visitor chose on the site (saved in
 * localStorage), or the browser language and system scheme on a first visit.
 */
function readSaved(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

const savedLocale = readSaved('jc-portfolio-locale');
const locale =
  savedLocale === 'es' || savedLocale === 'en'
    ? savedLocale
    : (navigator.language ?? 'es').toLowerCase().startsWith('es')
      ? 'es'
      : 'en';

const savedTheme = readSaved('jc-portfolio-theme');
const theme =
  savedTheme === 'dark' || savedTheme === 'light'
    ? savedTheme
    : window.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';

document.documentElement.lang = locale;
document.documentElement.dataset.theme = theme;
document.title = locale === 'es' ? 'Página no encontrada · Junior Cantor' : 'Page not found · Junior Cantor';
document.querySelectorAll<HTMLElement>('[data-es][data-en]').forEach((element) => {
  element.textContent = element.dataset[locale] ?? element.textContent;
});

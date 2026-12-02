export const LOCALE_STORAGE_KEY = 'jc-portfolio-locale';
export const THEME_STORAGE_KEY = 'jc-portfolio-theme';

export function readSavedPreference(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readInitialLocale(): 'es' | 'en' {
  const saved = readSavedPreference(LOCALE_STORAGE_KEY);
  if (saved === 'es' || saved === 'en') return saved;
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
  }
  return 'es';
}

export function readInitialTheme(): 'dark' | 'light' {
  const saved = readSavedPreference(THEME_STORAGE_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

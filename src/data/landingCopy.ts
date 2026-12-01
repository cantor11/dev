import type { LocalizedText } from '@/data/portfolioData';

/** Copy for the 2D cover. Every fact comes from the CV (public/cv/Junior_Cantor_CV.pdf). */
export const LANDING_COPY = {
  eyebrow: { es: 'Portafolio interactivo en 3D', en: 'Interactive 3D portfolio' },
  role: {
    es: 'Ingeniería de Sistemas · Software, datos e IA aplicada',
    en: 'Systems Engineering · Software, data and applied AI',
  },
  cta: { es: 'Ver portafolio', en: 'View portfolio' },
  ctaHint: {
    es: 'Recorrido por cinco estaciones en WebGL2',
    en: 'A walk through five WebGL2 stations',
  },
  resume: { es: 'Descargar hoja de vida', en: 'Download resume' },
  classic: { es: 'Ver sin 3D', en: 'View without 3D' },
  plateCaption: {
    es: 'Estación 01 · el mismo modelo que recorres en 3D',
    en: 'Station 01 · the same model you walk through in 3D',
  },
  plateAlt: {
    es: 'Escritorio del portafolio 3D: monitor con código Python, pantalla de telemetría, torre de trabajo, libros y una lámpara de arquitecto iluminando el teclado.',
    en: 'Desk from the 3D portfolio: monitor with Python code, telemetry display, tower, books and an architect lamp lighting the keyboard.',
  },
  contents: { es: 'Contenido', en: 'Contents' },
  contentsHint: {
    es: 'Dentro del portafolio: teclas 1 a 5 y flechas',
    en: 'Inside the portfolio: keys 1 to 5 and arrows',
  },
  enterStation: { es: 'Entrar en', en: 'Enter at' },
  facts: [
    {
      label: { es: 'Base', en: 'Based in' },
      value: { es: 'Cali, Colombia', en: 'Cali, Colombia' },
    },
    {
      label: { es: 'Formación', en: 'Education' },
      value: { es: 'Universidad del Valle', en: 'Universidad del Valle' },
    },
    {
      label: { es: 'Actualidad', en: 'Currently' },
      value: { es: 'Trabajo de grado por sustentar', en: 'Thesis defense pending' },
    },
  ] satisfies { label: LocalizedText; value: LocalizedText }[],
} as const;

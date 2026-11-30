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
  plateCaption: {
    es: 'Lámina 01 · Estación de trabajo, render en tiempo real',
    en: 'Plate 01 · Workstation, real-time render',
  },
  plateAlt: {
    es: 'Escritorio de la estación Sobre Mí del portafolio 3D: monitor con código, lámpara de arquitecto y torre de trabajo sobre una plataforma octogonal.',
    en: 'Workstation from the About station of the 3D portfolio: monitor with code, architect lamp and tower on an octagonal platform.',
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
      value: { es: 'Uplanner, Ingeniería de Software', en: 'Uplanner, Software Engineering' },
    },
  ] satisfies { label: LocalizedText; value: LocalizedText }[],
} as const;

import type { Locale } from '@/data/portfolioData';
import type { ClassicNotice } from '@/stores/usePortfolioStore';

export type ClassicSectionId =
  | 'sobre-mi'
  | 'experiencia'
  | 'proyectos'
  | 'habilidades'
  | 'formacion'
  | 'contacto';

export const CLASSIC_SECTIONS: { id: ClassicSectionId; label: Record<Locale, string> }[] = [
  { id: 'sobre-mi', label: { es: 'Sobre mí', en: 'About' } },
  { id: 'experiencia', label: { es: 'Experiencia', en: 'Experience' } },
  { id: 'proyectos', label: { es: 'Proyectos', en: 'Projects' } },
  { id: 'habilidades', label: { es: 'Habilidades', en: 'Skills' } },
  { id: 'formacion', label: { es: 'Formación', en: 'Education' } },
  { id: 'contacto', label: { es: 'Contacto', en: 'Contact' } },
];

export const CLASSIC_COPY = {
  es: {
    skip: 'Saltar al contenido',
    nav: 'Secciones',
    home: 'Portada',
    open3d: 'Ver en 3D',
    resume: 'Hoja de vida',
    status: 'Noveno semestre aprobado · Software, datos y agentes de IA',
    hello: 'Hola, soy',
    viewProjects: 'Ver proyectos',
    downloadCv: 'Descargar hoja de vida',
    stats: {
      experience: 'experiencias profesionales',
      projects: 'proyectos con código público',
      education: 'formaciones entre 2021 y 2026',
      english: 'nivel de inglés',
    },
    aboutTitle: 'Sobre mí',
    aboutLead: 'Ingeniería de Sistemas con foco en software, datos e inteligencia artificial.',
    linesTitle: 'Líneas de trabajo',
    expTitle: 'Experiencia',
    expLead: 'Prácticas y servicios profesionales, del pipeline de datos a la app móvil.',
    projectsTitle: 'Proyectos',
    projectsLead: 'Casos con código abierto: problema, rol, qué construí y resultado.',
    filterLabel: 'Filtrar proyectos por dominio',
    filters: {
      all: 'Todos',
      data: 'Datos e IA',
      software: 'Software e IoT',
      optimization: 'Optimización',
    },
    backToTop: 'Volver arriba',
    featured: 'Proyecto destacado',
    thisSite: 'Este portafolio',
    role: 'Rol',
    built: 'Qué construí',
    result: 'Resultado',
    repo: 'Código',
    demo: 'Demo',
    moreRepos: 'Más repositorios en GitHub',
    skillsTitle: 'Habilidades',
    skillsLead: 'Las herramientas que nombra la hoja de vida, agrupadas por dominio.',
    eduTitle: 'Formación',
    eduLead: 'Universidad, bootcamps y certificaciones, del más reciente al más antiguo.',
    subject: 'Contacto desde tu portafolio',
    info: 'Información',
    email: 'Correo',
    location: 'Ubicación',
    modalityValue: 'remoto o híbrido',
    references: 'Referencias profesionales',
    referencesNote: 'Sus teléfonos están en la hoja de vida en PDF.',
    footer: 'Versión sin 3D del portafolio; la misma información vive en el recorrido 3D.',
    code: 'Código del sitio',
    technologies: 'Tecnologías',
  },
  en: {
    skip: 'Skip to content',
    nav: 'Sections',
    home: 'Cover',
    open3d: 'View in 3D',
    resume: 'Resume',
    status: '9th semester completed · Software, data and AI agents',
    hello: "Hi, I'm",
    viewProjects: 'View projects',
    downloadCv: 'Download resume',
    stats: {
      experience: 'professional roles',
      projects: 'projects with public code',
      education: 'programs from 2021 to 2026',
      english: 'English level',
    },
    aboutTitle: 'About',
    aboutLead: 'Systems Engineering focused on software, data and artificial intelligence.',
    linesTitle: 'Lines of work',
    expTitle: 'Experience',
    expLead: 'Internship and professional services, from data pipelines to a mobile app.',
    projectsTitle: 'Projects',
    projectsLead: 'Open-source cases: problem, role, what I built and the result.',
    filterLabel: 'Filter projects by domain',
    filters: {
      all: 'All',
      data: 'Data & AI',
      software: 'Software & IoT',
      optimization: 'Optimization',
    },
    backToTop: 'Back to top',
    featured: 'Featured project',
    thisSite: 'This portfolio',
    role: 'Role',
    built: 'What I built',
    result: 'Result',
    repo: 'Code',
    demo: 'Demo',
    moreRepos: 'More repositories on GitHub',
    skillsTitle: 'Skills',
    skillsLead: 'The tools named in the resume, grouped by domain.',
    eduTitle: 'Education',
    eduLead: 'University, bootcamps and certifications, newest first.',
    subject: 'Contact from your portfolio',
    info: 'Information',
    email: 'Email',
    location: 'Location',
    modalityValue: 'remote or hybrid',
    references: 'Professional references',
    referencesNote: 'Their phone numbers are in the PDF resume.',
    footer: 'Version without 3D of the portfolio; the same information lives in the 3D tour.',
    code: 'Site source code',
    technologies: 'Technologies',
  },
} as const;

export const CLASSIC_NOTICES: Record<
  Exclude<ClassicNotice, 'none'>,
  { text: Record<Locale, string>; action?: Record<Locale, string> }
> = {
  'no-webgl': {
    text: {
      es: 'Este navegador no ofrece WebGL2, por eso se abrió la versión sin 3D. El contenido es el mismo.',
      en: 'This browser does not offer WebGL2, so the version without 3D opened instead. The content is the same.',
    },
  },
  software: {
    text: {
      es: 'Este equipo dibujaría la escena 3D sin aceleración gráfica y se sentiría lenta, por eso se abrió la versión sin 3D.',
      en: 'This device would draw the 3D scene without graphics acceleration and it would feel slow, so the version without 3D opened instead.',
    },
    action: { es: 'Abrir el 3D de todos modos', en: 'Open the 3D view anyway' },
  },
  'scene-error': {
    text: {
      es: 'La escena 3D no pudo cargar. Aquí está todo el contenido.',
      en: 'The 3D scene could not load. All the content is here.',
    },
    action: { es: 'Intentar el 3D de nuevo', en: 'Try the 3D view again' },
  },
};

export const sectionDomId = (id: ClassicSectionId) => `clasica-${id}`;

/** Splits "lead · rest." entries (education years and references) cleanly. */
export function splitDotEntry(entry: string): { lead: string; rest: string } {
  const [lead, ...parts] = entry.split(' · ');
  return { lead, rest: parts.join(' · ').replace(/\.$/, '') };
}

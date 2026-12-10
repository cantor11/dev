export type Locale = 'es' | 'en';

export type StationId =
  | 'sobre-mi'
  | 'experiencia'
  | 'habilidades'
  | 'proyectos'
  | 'contacto';

export type InteractiveNodeId =
  | 'workstation-hero'
  | 'uplanner-rack'
  | 'gss-mobile'
  | 'skills-core'
  | 'certifications-totem'
  | 'projects-web3d'
  | 'projects-data'
  | 'contact-terminal';

export interface LocalizedText {
  es: string;
  en: string;
}

export interface StationConfig {
  id: StationId;
  index: number;
  hash: string;
  label: LocalizedText;
  shortLabel: LocalizedText;
  subtitle: LocalizedText;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  defaultNodeId: InteractiveNodeId;
}

export interface NodeLink {
  label: LocalizedText;
  href: string;
  external?: boolean;
  primary?: boolean;
  action?: 'compose-email' | 'open-tsl-lab' | 'open-assistant' | 'open-resume';
}

/** A stack chip: tool names stay as written, descriptive chips are translated. */
export type StackItem = string | LocalizedText;

export function stackLabel(item: StackItem, locale: Locale): string {
  return typeof item === 'string' ? item : item[locale];
}

export interface DetailFact {
  label: LocalizedText;
  value: LocalizedText;
  /** Turns the value into a link (mailto: or https). */
  href?: string;
  /** Adds a copy button next to the value. */
  copyable?: boolean;
}

export interface NodeDetail {
  id: InteractiveNodeId;
  stationId: StationId;
  category: LocalizedText;
  actionLabel: LocalizedText;
  title: LocalizedText;
  organization: LocalizedText;
  period: LocalizedText;
  summary: LocalizedText;
  highlightsTitle?: LocalizedText;
  highlights: { es: string[]; en: string[] };
  highlightsFooterNote?: LocalizedText;
  stack: StackItem[];
  sceneContext: LocalizedText;
  facts: DetailFact[];
  focusCameraPosition: [number, number, number];
  focusCameraTarget: [number, number, number];
  links?: NodeLink[];
}

/** Splits the leading name or year from the rest of a catalog entry. */
export function splitDotEntry(entry: string): { lead: string; rest: string } {
  const [lead, ...parts] = entry.split(' · ');
  return { lead, rest: parts.join(' · ').replace(/\.$/, '') };
}

export const STATIONS: StationConfig[] = [
  {
    id: 'sobre-mi',
    index: 1,
    hash: '#sobre-mi',
    label: { es: 'Sobre Mí', en: 'About' },
    shortLabel: { es: 'Sobre Mí', en: 'About' },
    subtitle: {
      es: 'Ingeniería de Sistemas: software, datos e inteligencia artificial.',
      en: 'Systems Engineering: software, data pipelines, and applied AI.',
    },
    position: [0, 0, 0],
    cameraPosition: [0, 2.85, 7.4],
    cameraTarget: [0, 1.3, 0],
    defaultNodeId: 'workstation-hero',
  },
  {
    id: 'experiencia',
    index: 2,
    hash: '#experiencia',
    label: { es: 'Experiencia', en: 'Experience' },
    shortLabel: { es: 'Experiencia', en: 'Experience' },
    subtitle: {
      es: 'Uplanner (Airflow y Polars) y Global System Solutions (móvil y APIs REST).',
      en: 'Uplanner (Airflow and Polars) and Global System Solutions (mobile and REST APIs).',
    },
    position: [14, 0, -2],
    cameraPosition: [14.2, 3.05, 6.1],
    cameraTarget: [14.2, 1.4, -1.85],
    defaultNodeId: 'uplanner-rack',
  },
  {
    id: 'habilidades',
    index: 3,
    hash: '#habilidades',
    label: { es: 'Habilidades', en: 'Skills' },
    shortLabel: { es: 'Habilidades', en: 'Skills' },
    subtitle: {
      es: 'Dominios técnicos de ingeniería y formación verificada (2021 a 2026).',
      en: 'Core engineering stack and academic background (2021 to 2026).',
    },
    position: [-14, 0, -2],
    cameraPosition: [-14, 2.95, 5.9],
    cameraTarget: [-14, 1.35, -2],
    defaultNodeId: 'skills-core',
  },
  {
    id: 'proyectos',
    index: 4,
    hash: '#proyectos',
    label: { es: 'Proyectos', en: 'Projects' },
    shortLabel: { es: 'Proyectos', en: 'Projects' },
    subtitle: {
      es: 'Este portafolio Web 3D y siete casos de datos, IA y software.',
      en: 'This Web 3D portfolio and seven data, AI and software case studies.',
    },
    position: [10.5, 0, -14.5],
    cameraPosition: [10.5, 2.95, -6.8],
    cameraTarget: [10.5, 1.3, -14.5],
    defaultNodeId: 'projects-web3d',
  },
  {
    id: 'contacto',
    index: 5,
    hash: '#contacto',
    label: { es: 'Contacto', en: 'Contact' },
    shortLabel: { es: 'Contacto', en: 'Contact' },
    subtitle: {
      es: 'Canales directos, LinkedIn, referencias profesionales y hoja de vida.',
      en: 'Direct channels, LinkedIn, professional references and PDF resume.',
    },
    position: [-10.5, 0, -14.5],
    cameraPosition: [-10.5, 2.85, -7.0],
    cameraTarget: [-10.5, 1.3, -14.5],
    defaultNodeId: 'contact-terminal',
  },
];

export const PROFILE = {
  fullName: 'Junior Orlando Cantor Arévalo',
  shortName: 'Junior Cantor',
  role: {
    es: 'Ing. de Sistemas · Software, datos e IA',
    en: 'Systems Eng. · Software, data and AI',
  },
  university: 'Universidad del Valle, Cali',
  email: 'jcantor.dev@gmail.com',
  location: 'Cali, Colombia',
  languages: {
    es: 'Español nativo, inglés B2',
    en: 'Spanish native, English B2',
  },
  githubUrl: 'https://github.com/cantor11',
  repoUrl: 'https://github.com/cantor11/dev',
  portfolioUrl: 'https://cantor11.github.io/dev/',
  linkedinUrl: 'https://www.linkedin.com/in/jr-cantor/',
  cvUrls: {
    es: 'https://drive.google.com/file/d/1xbumK_A7wqwKgiIdwSgWw9e-ICj71aN2/view?usp=sharing',
    en: 'https://drive.google.com/file/d/1qwXJQRNaBYUEKvIf6gfeUgGkk5M3-5L2/view?usp=sharing',
  },
  atsResumeUrl: 'https://resume-ats-jcantor.vercel.app/',
  summary: {
    es: 'Estudiante de último semestre de Ingeniería de Sistemas en la Universidad del Valle, enfocado en el desarrollo de software, la ingeniería de datos y la integración de agentes de IA. Experiencia en soluciones full-stack, optimización de pipelines de datos y automatización de procesos bajo metodologías ágiles y estándares de calidad.',
    en: 'Final-semester Systems Engineering student at Universidad del Valle focused on software development, data engineering, and AI agent integration. Experienced in full-stack solutions, data pipeline optimization, and process automation under agile methodologies and quality standards.',
  },
};

/** Arcade monitor (world position of the screen plane, metres). */
export const ARCADE_SCREEN = {
  center: [-0.1, 1.4, -0.2565] as [number, number, number],
  width: 1.24,
  height: 0.63,
  frameWidth: 1.3,
  frameHeight: 0.7,
} as const;

export function getStationById(id: StationId): StationConfig {
  return STATIONS.find((s) => s.id === id) ?? STATIONS[0];
}

export function getPlazaLayout(stationId: StationId): { x: number; z: number; radius: number } {
  const station = getStationById(stationId);
  const isExperience = station.id === 'experiencia';
  return {
    x: isExperience ? 14.2 : station.position[0],
    z: station.position[2],
    radius: isExperience ? 4.4 : 3.25,
  };
}

export function getStationFromHash(hash: string): StationId | null {
  const clean = hash.replace(/^#/, '').toLowerCase();
  const found = STATIONS.find((s) => s.id === clean);
  return found ? found.id : null;
}

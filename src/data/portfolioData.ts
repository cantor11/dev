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
  action?: 'compose-email' | 'open-tsl-lab' | 'play-arcade' | 'open-assistant' | 'open-resume';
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

/** A project told as a short case study: context, role, what was built and the result. */
export interface CaseStudy {
  id: string;
  title: LocalizedText;
  kind: LocalizedText;
  year: string;
  context: LocalizedText;
  role: LocalizedText;
  approach: LocalizedText;
  outcome: LocalizedText;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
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
  /** Case studies listed in the card (projects station). */
  cases?: CaseStudy[];
  focusCameraPosition: [number, number, number];
  focusCameraTarget: [number, number, number];
  links?: NodeLink[];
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

/** Desk monitor that runs Packet Runner (world position of the screen plane, metres). */
export const ARCADE_SCREEN = {
  center: [-0.1, 1.4, -0.2565] as [number, number, number],
  width: 1.24,
  height: 0.63,
} as const;

export const NODE_DETAILS: Record<InteractiveNodeId, NodeDetail> = {
  'workstation-hero': {
    id: 'workstation-hero',
    stationId: 'sobre-mi',
    category: { es: 'Perfil profesional', en: 'Professional profile' },
    actionLabel: { es: 'Inspeccionar perfil', en: 'Inspect profile' },
    title: {
      es: 'Junior Orlando Cantor Arévalo',
      en: 'Junior Orlando Cantor Arévalo',
    },
    organization: {
      es: 'Universidad del Valle (último semestre en proceso)',
      en: 'Universidad del Valle (Final semester in progress)',
    },
    period: { es: 'Cali, Colombia', en: 'Cali, Colombia' },
    summary: PROFILE.summary,
    highlights: {
      es: [
        'Desarrollo full-stack y de algoritmos e integración de agentes de IA con Python (FastAPI, Django) y JavaScript/TypeScript (React, Angular).',
        'Ingeniería de datos y optimización de pipelines ETL/ELT en Apache Airflow, dbt, Polars, Pandas y Databricks.',
        'Infraestructura Cloud y DevOps en AWS y GCP con Docker, Kubernetes y CI/CD en GitHub Actions y Jenkins.',
        'Desarrollo Web 3D con Three.js y React Three Fiber, fundamentos UX/UI, SCRUM y Spec-Driven Development.',
      ],
      en: [
        'Full-stack development, algorithms, and AI agent integration using Python (FastAPI, Django) and JavaScript/TypeScript (React, Angular).',
        'Data engineering and ETL/ELT pipeline optimization with Apache Airflow, dbt, Polars, Pandas, and Databricks.',
        'Cloud and DevOps on AWS and GCP using Docker, Kubernetes, and CI/CD with GitHub Actions and Jenkins.',
        'Web 3D development with Three.js and React Three Fiber, UX/UI fundamentals, SCRUM, and Spec-Driven Development.',
      ],
    },
    highlightsTitle: { es: 'Líneas de trabajo', en: 'Lines of work' },
    stack: ['Python', 'TypeScript', 'React', 'Three.js', 'Apache Airflow', 'Polars', 'AI Agents', 'AWS', 'GCP'],
    sceneContext: {
      es: 'Escritorio de ingeniería con monitor de código, pantalla de telemetría sobre su propio poste, torre ventilada, teclado por filas, lámpara de arquitecto y una pila de libros de estudio.',
      en: 'Engineering desk with a code monitor, a telemetry display on its own post, a vented tower, row-by-row keyboard, architect lamp and a stack of study books.',
    },
    facts: [
      {
        label: { es: 'Nivel académico', en: 'Academic status' },
        value: { es: 'Último semestre en proceso', en: 'Final semester in progress' },
      },
      {
        label: { es: 'Idiomas', en: 'Languages' },
        value: { es: 'Español nativo · Inglés B2', en: 'Spanish native · English B2' },
      },
      {
        label: { es: 'Áreas de trabajo', en: 'Focus areas' },
        value: { es: 'Software, Datos y Agentes de IA', en: 'Software, Data & AI Agents' },
      },
    ],
    focusCameraPosition: [0, 2.55, 5.2],
    focusCameraTarget: [0, 1.15, 0],
    links: [
      {
        label: { es: 'Hoja de vida (ES / EN)', en: 'Resume (EN / ES)' },
        href: '#hoja-de-vida',
        primary: true,
        action: 'open-resume',
      },
      {
        label: { es: 'LinkedIn', en: 'LinkedIn' },
        href: 'https://www.linkedin.com/in/jr-cantor/',
        external: true,
      },
      {
        label: { es: 'GitHub', en: 'GitHub' },
        href: 'https://github.com/cantor11',
        external: true,
      },
      {
        label: { es: 'Jugar en el PC', en: 'Play on the PC' },
        href: '#sobre-mi',
        action: 'play-arcade',
      },
    ],
  },
  'uplanner-rack': {
    id: 'uplanner-rack',
    stationId: 'experiencia',
    category: { es: 'Experiencia laboral · I+D y Datos', en: 'Work experience · R&D & Data' },
    actionLabel: { es: 'Ficha Uplanner', en: 'Uplanner dossier' },
    title: {
      es: 'Practicante de Investigación y Desarrollo',
      en: 'Research & Development Intern',
    },
    organization: { es: 'Uplanner', en: 'Uplanner' },
    period: { es: 'May 2026 a Nov 2026', en: 'May 2026 to Nov 2026' },
    summary: {
      es: 'Prácticas de Investigación y Desarrollo en algoritmos, agentes de IA, soluciones full-stack y pipelines ETL en Apache Airflow con Polars para validación, modelado y aplicaciones en Streamlit.',
      en: 'Research and Development internship building algorithms, AI agents, full-stack solutions, and Apache Airflow ETL pipelines with Polars for data validation, modeling, and Streamlit apps.',
    },
    highlights: {
      es: [
        'Desarrollo de algoritmos, agentes de IA y soluciones full-stack.',
        'Migración y optimización de pipelines ETL a Airflow con Polars.',
        'Implementación de flujos para validación y auditoría de datos.',
        'Modelado de datos, migración de esquemas y gestión de reglas.',
        'Construcción de aplicaciones web e interfaces en Streamlit.',
      ],
      en: [
        'Development of algorithms, AI agents, and full-stack solutions.',
        'Migration and optimization of ETL pipelines to Apache Airflow with Polars.',
        'Implementation of workflows for data validation and auditing.',
        'Data modeling, schema migrations, and business rules governance.',
        'Construction of web applications and interactive interfaces in Streamlit.',
      ],
    },
    stack: [{ es: 'Agentes de IA', en: 'AI Agents' }, 'Apache Airflow', 'Polars', 'Python', 'SQL / NoSQL', 'Streamlit', 'ETL/ELT'],
    sceneContext: {
      es: 'Rack con una cuchilla por tarea del pipeline, consola de Streamlit sostenida por su poste y una unidad de paridad con columnas idénticas de origen y destino, unidas por ductos GLSL.',
      en: 'Rack with one blade per pipeline task, a Streamlit console on its post and a parity unit with identical source and target columns, linked by GLSL conduits.',
    },
    facts: [
      {
        label: { es: 'Orquestación', en: 'Orchestration' },
        value: { es: 'DAGs en Apache Airflow', en: 'Apache Airflow DAGs' },
      },
      {
        label: { es: 'Motor de datos', en: 'Data engine' },
        value: { es: 'Polars y SQL / NoSQL', en: 'Polars & SQL / NoSQL' },
      },
      {
        label: { es: 'Visualización', en: 'Reporting UI' },
        value: { es: 'Tableros en Streamlit', en: 'Streamlit dashboards' },
      },
    ],
    focusCameraPosition: [12.45, 2.6, 3.7],
    focusCameraTarget: [12.45, 1.2, -2.1],
  },
  'gss-mobile': {
    id: 'gss-mobile',
    stationId: 'experiencia',
    category: { es: 'Experiencia laboral · Móvil', en: 'Work experience · Mobile' },
    actionLabel: { es: 'Ficha Global System', en: 'GSS dossier' },
    title: {
      es: 'Desarrollador (servicios profesionales)',
      en: 'Software Developer (Professional Services)',
    },
    organization: { es: 'Global System Solutions', en: 'Global System Solutions' },
    period: { es: 'Ene 2024 a Jun 2024', en: 'Jan 2024 to Jun 2024' },
    summary: {
      es: 'Desarrollo de aplicación móvil para el ciclo completo de pedidos comerciales, conectada a servicios backend preexistentes mediante endpoints REST autenticados.',
      en: 'Delivered a mobile order-management client connected to existing backend services through authenticated REST endpoints.',
    },
    highlights: {
      es: [
        'Arquitectura y desarrollo de app móvil para gestión de pedidos.',
        'Integración de servicios y sincronización mediante APIs REST.',
        'Diseño de interfaz UX/UI y flujos de autenticación segura.',
        'Aseguramiento de calidad (QA) y despliegue a producción.',
      ],
      en: [
        'Architecture and development of a mobile app for order management.',
        'Service integration and synchronization through REST APIs.',
        'UX/UI interface design and secure authentication flows.',
        'Quality assurance (QA) and production deployment.',
      ],
    },
    stack: [
      { es: 'Desarrollo móvil', en: 'Mobile development' },
      { es: 'APIs REST', en: 'REST APIs' },
      { es: 'Autenticación', en: 'Authentication' },
      { es: 'UI responsiva', en: 'Responsive UI' },
      { es: 'QA y despliegue', en: 'QA and release' },
    ],
    sceneContext: {
      es: 'Teléfono con la app de pedidos sujeto por una placa trasera y su vástago, conectado por barras de cobre a tres módulos: autenticación, API REST y pedidos registrados.',
      en: 'Phone running the orders app, held by a rear plate and stem, wired with copper bars to three modules: authentication, REST API and registered orders.',
    },
    facts: [
      {
        label: { es: 'Integración', en: 'Integration' },
        value: { es: 'Servicios REST autenticados', en: 'Authenticated REST APIs' },
      },
      {
        label: { es: 'Alcance funcional', en: 'Functional scope' },
        value: { es: 'Registro y trazabilidad de pedidos', en: 'Order intake & tracking' },
      },
      {
        label: { es: 'Entrega', en: 'Delivery' },
        value: { es: 'Pruebas QA y despliegue', en: 'QA testing & release' },
      },
    ],
    focusCameraPosition: [16.15, 2.55, 3.8],
    focusCameraTarget: [16.15, 1.18, -1.65],
  },
  'skills-core': {
    id: 'skills-core',
    stationId: 'habilidades',
    category: { es: 'Competencias técnicas', en: 'Technical capabilities' },
    actionLabel: { es: 'Ver stack técnico', en: 'Inspect tech stack' },
    title: {
      es: 'Ingeniería de software, datos y nube',
      en: 'Software, Data Engineering & Cloud',
    },
    organization: {
      es: 'Cuatro dominios de aplicación práctica',
      en: 'Four applied engineering domains',
    },
    period: { es: 'Stack principal', en: 'Core stack' },
    summary: {
      es: 'Herramientas utilizadas en proyectos académicos y laborales para cubrir desde el diseño de esquemas e ingesta de datos hasta interfaces web e infraestructura automatizada.',
      en: 'Tools applied across industry internships and university engineering projects, spanning schema design, data pipelines, web interfaces, and CI/CD infrastructure.',
    },
    highlightsTitle: {
      es: 'Dominios de ingeniería',
      en: 'Engineering domains',
    },
    highlights: {
      es: [
        'Lenguajes y frameworks: Python (FastAPI, Django), JavaScript y TypeScript (React, Angular).',
        'Ingeniería de datos: Apache Airflow, dbt, Polars, Pandas, Databricks y diseño ETL/ELT.',
        'Almacenamiento y BI: SQL, NoSQL, Redis, Power BI, Tableau y Looker.',
        'Infraestructura e IA: AWS, GCP, Docker, Kubernetes, GitHub Actions, Jenkins, aprendizaje automático y PLN.',
      ],
      en: [
        'Languages and frameworks: Python (FastAPI, Django), JavaScript and TypeScript (React, Angular).',
        'Data engineering: Apache Airflow, dbt, Polars, Pandas, Databricks, and ETL/ELT architecture.',
        'Databases and BI: SQL, NoSQL, Redis, Power BI, Tableau, and Looker.',
        'Cloud, DevOps and AI: AWS, GCP, Docker, Kubernetes, GitHub Actions, Jenkins, ML, and NLP.',
      ],
    },
    stack: ['FastAPI', 'Django', 'React', 'Airflow', 'dbt', 'Polars', 'Docker', 'Kubernetes', { es: 'ML / PLN', en: 'ML / NLP' }],
    sceneContext: {
      es: 'Cuatro columnas, una por dominio de la lista; cada módulo apilado es una herramienta citada en la hoja de vida (7, 6, 6 y 8).',
      en: 'Four columns, one per domain in the list; each stacked module is a tool named in the resume (7, 6, 6 and 8).',
    },
    facts: [
      {
        label: { es: 'Metodologías', en: 'Methodologies' },
        value: { es: 'SCRUM y Spec-Driven Dev', en: 'SCRUM & Spec-Driven Dev' },
      },
      {
        label: { es: 'Plataformas nube', en: 'Cloud platforms' },
        value: { es: 'AWS y Google Cloud', en: 'AWS & Google Cloud' },
      },
      {
        label: { es: 'Automatización', en: 'Automation' },
        value: { es: 'GitHub Actions y Jenkins', en: 'GitHub Actions & Jenkins' },
      },
    ],
    focusCameraPosition: [-14, 2.7, 4.2],
    focusCameraTarget: [-14, 1.18, -2],
  },
  'certifications-totem': {
    id: 'certifications-totem',
    stationId: 'habilidades',
    category: { es: 'Formación y certificaciones', en: 'Education & certifications' },
    actionLabel: { es: 'Formación (10)', en: 'Education (10)' },
    title: {
      es: 'Historial académico y certificaciones (2021 a 2026)',
      en: 'Academic record and certifications (2021 to 2026)',
    },
    organization: {
      es: 'Univalle, U. del Rosario, AWS Academy, MinTIC, DataCamp',
      en: 'Univalle, U. del Rosario, AWS Academy, MinTIC, DataCamp',
    },
    period: { es: '2021 a 2026', en: '2021 to 2026' },
    summary: {
      es: 'Registro cronológico de formación universitaria, bootcamps y programas técnicos cursados entre 2021 y 2026.',
      en: 'Chronological record of university coursework, bootcamps, and technical certifications completed from 2021 through 2026.',
    },
    highlightsTitle: {
      es: 'Certificaciones y estudios (2021 a 2026)',
      en: 'Certifications & education (2021 to 2026)',
    },
    highlights: {
      es: [
        '2026 · Ingeniería de Sistemas (Último semestre en proceso) en Universidad del Valle.',
        '2026 · Inteligencia Artificial - Samsung Innovation Campus en Universidad del Rosario.',
        '2026 · Bootcamp en Análisis de Datos en MinTIC (TalentoTech).',
        '2026 · Track Qversity: 20+ Cursos en DataCamp.',
        '2025 · Cloud Foundations & Data Engineering en AWS Academy.',
        '2024 · Fundamentos de Computación en la Nube GCP en Universidad del Valle.',
        '2023 · Lenguaje de Programación JavaScript en Universidad Distrital Francisco José de Caldas.',
        '2023 · Fund. de Programación para Aplicaciones Móviles en Alcaldía de Santiago de Cali.',
        '2022 · Fundamentos en Analítica de Datos en Correlation One.',
        '2021 · Fundamentos de Programación en Universidad Tecnológica de Pereira.',
      ],
      en: [
        '2026 · Systems Engineering (Final semester in progress) at Universidad del Valle.',
        '2026 · Artificial Intelligence - Samsung Innovation Campus at Universidad del Rosario.',
        '2026 · Data Analytics Bootcamp at MinTIC (TalentoTech).',
        '2026 · Track Qversity: 20+ Courses on DataCamp.',
        '2025 · Cloud Foundations & Data Engineering at AWS Academy.',
        '2024 · GCP Cloud Computing Foundations at Universidad del Valle.',
        '2023 · JavaScript Programming Language at Universidad Distrital Francisco José de Caldas.',
        '2023 · Mobile Application Programming Foundations at Alcaldía de Santiago de Cali.',
        '2022 · Data Analytics Foundations at Correlation One.',
        '2021 · Programming Foundations at Universidad Tecnológica de Pereira.',
      ],
    },
    stack: ['Univalle', 'AWS Academy', 'GCP', 'Samsung AI', 'MinTIC', 'DataCamp', 'Correlation One', 'UTP'],
    sceneContext: {
      es: 'Columna con una placa por año de 2021 a 2026; los remaches de cada placa cuentan las formaciones de ese año (diez en total).',
      en: 'Column with one plate per year from 2021 to 2026; the studs on each plate count the courses of that year (ten in total).',
    },
    facts: [
      {
        label: { es: 'Registros', en: 'Records' },
        value: { es: '10 formaciones, 2021 a 2026', en: '10 programs, 2021 to 2026' },
      },
      {
        label: { es: 'Especialización', en: 'Specialization' },
        value: { es: 'Datos, Nube e IA', en: 'Data, Cloud & AI' },
      },
      {
        label: { es: 'DataCamp Qversity', en: 'DataCamp Qversity' },
        value: { es: 'Más de 20 cursos', en: '20+ courses' },
      },
    ],
    focusCameraPosition: [-14, 2.6, 3.6],
    focusCameraTarget: [-14, 1.35, -2.05],
  },
  'projects-web3d': {
    id: 'projects-web3d',
    stationId: 'proyectos',
    category: { es: 'Proyecto Web 3D', en: 'Web 3D project' },
    actionLabel: { es: 'Arquitectura Web 3D', en: 'Web 3D architecture' },
    title: {
      es: 'Portafolio espacial WebGL2 y pipeline GLB/DRACO',
      en: 'WebGL2 spatial portfolio and GLB/DRACO pipeline',
    },
    organization: {
      es: 'React, Three.js y TypeScript estricto',
      en: 'React, Three.js & Strict TypeScript',
    },
    period: { es: 'Sprints 1 a 4 · 2026', en: 'Sprints 1 to 4 · 2026' },
    summary: {
      es: 'Aplicación 3D interactiva ejecutada sobre WebGL2 con gestión cromática ACESFilmic, cámara orbital restringida, transiciones GSAP, raycasting por capas y optimización de geometría y texturas en build.',
      en: 'Interactive 3D application running on WebGL2 with ACESFilmic tone mapping, constrained orbital camera, GSAP waypoint flights, layer-filtered raycasting, and automated build-time asset compression.',
    },
    highlights: {
      es: [
        'Cámara orbital restringida entre 15 y 85 grados con damping 0.05 y vuelos cinemáticos adaptativos.',
        'Raycasting aislado en la capa interactiva (Layer 1) para minimizar intersecciones por cuadro.',
        'Shaders GLSL propios (.vert y .frag), cubemap de estudio de 6 caras y texturas PBR de piedra y metal.',
        'Compresión automatizada con @gltf-transform (malla DRACO y texturas WebP) más perfiles de calidad gráfica.',
        'Topología achaflanada low-poly, desplegado UV2 propio y oclusión ambiental horneada por modelo en el pipeline de build.',
        'Extensión GLSL de los materiales PBR: revelado de construcción, escaneo al pasar el cursor y LEDs con ritmo propio.',
        'Laboratorio WebGPU con los shaders portados a TSL, con respaldo automático a WebGL2.',
        'Física con Rapier cargada bajo demanda, un juego propio en canvas sobre el monitor y un asistente con respuestas predefinidas.',
      ],
      en: [
        'Orbital controls constrained between 15 and 85 degrees (damping 0.05) paired with adaptive GSAP camera flights.',
        'Layer-isolated raycasting (Layer 1) to keep per-frame intersections to a minimum.',
        'Custom GLSL shaders (.vert and .frag), 6-face studio cubemap, and stone/metal PBR textures.',
        'Automated @gltf-transform optimization applying DRACO mesh compression, WebP textures, and GPU quality tiers.',
        'Chamfered low-poly topology, custom UV2 unwrapping and per-model baked ambient occlusion in the build pipeline.',
        'GLSL extension of the PBR materials: construction reveal, hover scan band and LEDs with their own rhythm.',
        'WebGPU lab with the shaders ported to TSL and an automatic WebGL2 fallback.',
        'Rapier physics loaded on demand, an original canvas game on the monitor and an assistant with predefined answers.',
      ],
    },
    highlightsTitle: { es: 'Decisiones técnicas', en: 'Technical decisions' },
    stack: ['React 18', 'TypeScript', 'R3F', 'Three.js', 'GSAP', 'GLSL', 'TSL', 'WebGPU', 'Rapier', 'gltf-transform', 'DRACO'],
    sceneContext: {
      es: 'Escultura poliédrica sobre un soporte cardán cuyos anillos giran en tiempo real, más rápido al pasar el cursor.',
      en: 'Faceted polyhedral piece on a gimbal cradle whose rings turn in real time, faster on hover.',
    },
    facts: [
      {
        label: { es: 'Presupuesto de malla', en: 'Polygon budget' },
        value: { es: '2.0k a 4.3k tris por modelo', en: '2.0k to 4.3k tris per model' },
      },
      {
        label: { es: 'Compresión GLB', en: 'GLB compression' },
        value: { es: 'DRACO + WebP (más de 90% menos)', en: 'DRACO + WebP (over 90% smaller)' },
      },
      {
        label: { es: 'AO horneado', en: 'Baked AO' },
        value: { es: 'Atlas UV2 de 512 px por modelo', en: '512 px UV2 atlas per model' },
      },
    ],
    focusCameraPosition: [10.5, 2.55, -8.8],
    focusCameraTarget: [10.5, 1.15, -14.5],
    links: [
      {
        label: { es: 'Ver repositorio en GitHub', en: 'View repository on GitHub' },
        href: 'https://github.com/cantor11/dev',
        external: true,
        primary: true,
      },
      {
        label: { es: 'Abrir laboratorio WebGPU y TSL', en: 'Open WebGPU & TSL lab' },
        href: '#proyectos',
        action: 'open-tsl-lab',
      },
    ],
  },
  'projects-data': {
    id: 'projects-data',
    stationId: 'proyectos',
    category: { es: 'Casos de estudio', en: 'Case studies' },
    actionLabel: { es: 'Proyectos seleccionados (7)', en: 'Selected projects (7)' },
    title: {
      es: 'Proyectos de datos, IA y software',
      en: 'Data, AI and software projects',
    },
    organization: {
      es: 'Repositorios públicos en GitHub',
      en: 'Public repositories on GitHub',
    },
    period: { es: '2024 a 2026', en: '2024 to 2026' },
    summary: {
      es: 'Dos casos de datos e IA y cinco demos web: gestión de salones, un CV bilingüe, dos sitios de viajes y una experiencia educativa en 3D.',
      en: 'Two data and AI case studies and five web demos: salon management, a bilingual resume, two travel sites and a 3D learning experience.',
    },
    highlightsTitle: { es: 'Casos de estudio', en: 'Case studies' },
    highlights: { es: [], en: [] },
    stack: ['Python', 'SQL', 'PostgreSQL', 'Keras', 'XGBoost', 'FastAPI', 'React', 'TypeScript', 'Three.js', 'Firebase'],
    sceneContext: {
      es: 'Ensamblaje modular de tres etapas unidas por tuberías de cobre: ingesta, transformación y entrega, el recorrido que comparten estos proyectos.',
      en: 'Three-stage modular assembly joined by copper pipes: ingestion, transformation and delivery, the path these projects share.',
    },
    facts: [
      {
        label: { es: 'Datos e IA', en: 'Data and AI' },
        value: { es: 'ETL, modelado y ML', en: 'ETL, modeling and ML' },
      },
      {
        label: { es: 'Producto', en: 'Product' },
        value: { es: 'Aplicaciones y sitios web', en: 'Web apps and sites' },
      },
      {
        label: { es: 'Código', en: 'Code' },
        value: { es: 'Público en GitHub', en: 'Public on GitHub' },
      },
    ],
    cases: [
      {
        id: 'adventure-works-etl',
        title: {
          es: 'Data mart de ventas con ETL incremental',
          en: 'Sales data mart with incremental ETL',
        },
        kind: { es: 'Ingeniería de datos', en: 'Data engineering' },
        year: '2025',
        context: {
          es: 'La base transaccional AdventureWorks, en SQL Server, no está pensada para analizar ventas.',
          en: 'The AdventureWorks transactional database, on SQL Server, is not built for sales analysis.',
        },
        role: {
          es: 'Diseñé el modelo dimensional y desarrollé el pipeline en Python.',
          en: 'I designed the dimensional model and built the pipeline in Python.',
        },
        approach: {
          es: 'Extracción desde SQL Server, limpieza de nulos y tipos, carga con COPY a tablas de staging en PostgreSQL, UPSERT de dimensiones y carga de hechos con su granularidad final.',
          en: 'Extraction from SQL Server, null and type cleanup, COPY into PostgreSQL staging tables, dimension UPSERTs and fact loads at their final grain.',
        },
        outcome: {
          es: 'Cargas incrementales controladas por la marca de tiempo de la última ejecución, con cada corrida registrada en un log.',
          en: 'Incremental loads driven by the last run timestamp, with every run recorded in a log.',
        },
        stack: ['Python', 'SQL Server', 'PostgreSQL', 'pyodbc', 'psycopg2', 'SQL'],
        repoUrl: 'https://github.com/cantor11/adventure_works_etl_datamart',
      },
      {
        id: 'predictive-player',
        title: {
          es: 'PredictivePlayer: churn y engagement de jugadores',
          en: 'PredictivePlayer: player churn and engagement',
        },
        kind: { es: 'Inteligencia artificial · Samsung Innovation Campus', en: 'Artificial intelligence · Samsung Innovation Campus' },
        year: '2026',
        context: {
          es: 'Colombia Games SAS necesitaba anticipar qué jugadores abandonan su plataforma y cuáles tienen perfil de compra.',
          en: 'Colombia Games SAS needed to anticipate which players leave its platform and which ones are likely to buy.',
        },
        role: {
          es: 'Lideré un equipo de cinco personas en el proyecto final del curso de IA.',
          en: 'I led a five-person team in the AI course capstone.',
        },
        approach: {
          es: 'Análisis exploratorio, clasificación de engagement con una red neuronal en Keras, churn con XGBoost y SMOTE, segmentación con K-Means, y modelos servidos por una API en FastAPI con un tablero en Streamlit.',
          en: 'Exploratory analysis, engagement classification with a Keras neural network, churn with XGBoost and SMOTE, K-Means segmentation, and models served through a FastAPI API with a Streamlit dashboard.',
        },
        outcome: {
          es: 'Prototipo validado en un entorno relevante (TRL 6), con ROC-AUC de 0,95 en churn y pruebas automatizadas de la API, los modelos y la interfaz.',
          en: 'Prototype validated in a relevant environment (TRL 6), with a 0.95 ROC-AUC on churn and automated tests for the API, models and interface.',
        },
        stack: ['Python', 'Keras', 'XGBoost', 'K-Means', 'FastAPI', 'Streamlit'],
        repoUrl: 'https://github.com/cantor11/colombiaGames-SIC-project',
      },
      {
        id: 'nail-studio',
        title: {
          es: 'Nail Studio: gestión para salones de uñas',
          en: 'Nail Studio: management app for nail salons',
        },
        kind: { es: 'Gestión de salones · PWA', en: 'Salon management · PWA' },
        year: '2026',
        context: {
          es: 'Salones y manicuristas independientes llevan clientes, citas, insumos y finanzas en herramientas separadas.',
          en: 'Nail salons and independent technicians keep clients, bookings, supplies and finances in separate tools.',
        },
        role: {
          es: 'Diseñé y desarrollé la aplicación.',
          en: 'I designed and built the app.',
        },
        approach: {
          es: 'PWA en React y TypeScript con calendario de citas, historial de clientes, catálogo de servicios, inventario y reportes financieros con gráficos.',
          en: 'React and TypeScript PWA with a booking calendar, client history, service catalog, inventory and financial reports with charts.',
        },
        outcome: {
          es: 'Aplicación responsiva con modo claro y oscuro, publicada en Vercel.',
          en: 'Responsive app with light and dark modes, live on Vercel.',
        },
        stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Recharts', 'Framer Motion'],
        repoUrl: 'https://github.com/cantor11/nailsoft',
        demoUrl: 'https://nailsoft.vercel.app',
      },
      {
        id: 'resume-ats',
        title: { es: 'CV bilingüe con exportación ATS', en: 'Bilingual resume with ATS exports' },
        kind: { es: 'Aplicación web', en: 'Web application' },
        year: '2026',
        context: {
          es: 'Una misma hoja de vida debe poder leerse en español e inglés y conservar el orden de lectura al exportarla.',
          en: 'The same resume needs to read well in Spanish and English and retain its reading order when exported.',
        },
        role: {
          es: 'Desarrollé la aplicación para publicar mi hoja de vida.',
          en: 'I built the application to publish my resume.',
        },
        approach: {
          es: 'El navegador imprime un PDF con texto seleccionable. La biblioteca docx genera el documento de Word en una columna.',
          en: 'The browser prints a PDF with selectable text. The docx library generates a single-column Word document.',
        },
        outcome: {
          es: 'El lector elige idioma y formato. Las pruebas comprueban el texto del PDF y el orden de las secciones en el DOCX.',
          en: 'Readers choose a language and format. Tests check PDF text and the section order in the DOCX file.',
        },
        stack: ['TypeScript', 'docx', 'Playwright'],
        repoUrl: 'https://github.com/cantor11/resume-ats',
        demoUrl: PROFILE.atsResumeUrl,
      },
      {
        id: 'mf_travel_landing_page',
        title: { es: 'MF Travel: servicios de la agencia', en: 'MF Travel: agency services' },
        kind: { es: 'Desarrollo web para turismo', en: 'Travel website' },
        year: '2025',
        context: {
          es: 'MF Travel necesitaba presentar sus servicios y dar a los viajeros una vía de contacto.',
          en: 'MF Travel needed a place to introduce its services and give travelers a way to get in touch.',
        },
        role: {
          es: 'Diseñé e implementé el sitio para la agencia.',
          en: 'I designed and implemented the site for the agency.',
        },
        approach: {
          es: 'Organicé las categorías de viaje, los testimonios y el contacto en una página adaptable a móvil y escritorio.',
          en: 'I organized travel categories, testimonials and contact information on a responsive page.',
        },
        outcome: {
          es: 'Los viajeros pueden consultar los servicios y encontrar cómo contactar con MF Travel desde la misma página.',
          en: 'Travelers can browse services and find how to contact MF Travel on the same page.',
        },
        stack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
        repoUrl: 'https://github.com/cantor11/mf_travel_landing_page',
        demoUrl: 'https://mf-travel-landing-page.vercel.app',
      },
      {
        id: 'viajes_viajaja_landing_page',
        title: { es: 'Viajes Viajaja: viajes y trámites', en: 'Viajes Viajaja: trips and travel paperwork' },
        kind: { es: 'Desarrollo web para turismo', en: 'Travel website' },
        year: '2025',
        context: {
          es: 'La agencia ofrece viajes y asesoría en trámites especiales y necesitaba explicar ambos servicios.',
          en: 'The agency offers trips and help with travel paperwork and needed to explain both services.',
        },
        role: {
          es: 'Diseñé y desarrollé la página para Viajes Viajaja.',
          en: 'I designed and built the page for Viajes Viajaja.',
        },
        approach: {
          es: 'Dediqué una sección a los trámites especiales junto al catálogo de viajes y los canales de contacto.',
          en: 'I gave travel paperwork its own section alongside trip categories and contact details.',
        },
        outcome: {
          es: 'Quien prepara un viaje puede consultar las opciones y pedir información a la agencia desde el móvil.',
          en: 'Travelers can review their options and find how to reach the agency on their phones.',
        },
        stack: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
        repoUrl: 'https://github.com/cantor11/viajes_viajaja_landing_page',
        demoUrl: 'https://viajes-viajaja.vercel.app',
      },
      {
        id: 'skyshield-project',
        title: { es: 'SkyShield: la atmósfera en 3D', en: 'SkyShield: exploring the atmosphere in 3D' },
        kind: { es: 'Educación ambiental en 3D', en: '3D environmental education' },
        year: '2024',
        context: {
          es: '¿Cómo explicar el esmog, el efecto invernadero y el deterioro de la capa de ozono mediante escenas interactivas?',
          en: 'How can interactive scenes explain smog, the greenhouse effect and ozone depletion?',
        },
        role: {
          es: 'Participé en el equipo de tres autores del proyecto.',
          en: 'I worked on the project as part of a three-person team.',
        },
        approach: {
          es: 'El equipo combinó escenas en React Three Fiber con preguntas sobre los fenómenos y retroalimentación inmediata.',
          en: 'The team paired React Three Fiber scenes with questions about each phenomenon and immediate feedback.',
        },
        outcome: {
          es: 'El recorrido permite explorar causas y soluciones y poner a prueba lo aprendido en un cuestionario 3D.',
          en: 'Visitors explore causes and solutions and check what they learned in a 3D quiz.',
        },
        stack: ['React Three Fiber', 'Three.js', 'Firebase'],
        repoUrl: 'https://github.com/cantor11/skyshield-project',
        demoUrl: 'https://skyshield-project-jec11.vercel.app',
      },
    ],
    focusCameraPosition: [10.5, 2.55, -8.8],
    focusCameraTarget: [10.5, 1.15, -14.5],
    links: [
      {
        label: { es: 'Ver todos los repositorios', en: 'See all repositories' },
        href: 'https://github.com/cantor11?tab=repositories',
        external: true,
        primary: true,
      },
    ],
  },
  'contact-terminal': {
    id: 'contact-terminal',
    stationId: 'contacto',
    category: { es: 'Contacto y referencias', en: 'Contact & references' },
    actionLabel: { es: 'Canales y correo', en: 'Contact & email' },
    title: {
      es: 'Contacto directo, LinkedIn y referencias',
      en: 'Direct contact, LinkedIn and references',
    },
    organization: {
      es: 'Disponible para roles de Software, Datos e IA',
      en: 'Available for Software, Data & AI Engineering',
    },
    period: { es: 'Cali, Colombia · Remoto / Híbrido', en: 'Cali, Colombia · Remote / Hybrid' },
    summary: {
      es: 'Canales directos de contacto, acceso a LinkedIn y GitHub, redacción de correo desde el navegador, referencias profesionales y descarga de hoja de vida en PDF.',
      en: 'Direct contact channels, LinkedIn and GitHub profiles, in-app email composer, professional references, and PDF resume download.',
    },
    highlightsTitle: {
      es: 'Referencias profesionales',
      en: 'Professional references',
    },
    highlights: {
      es: [
        'Eric Blandon · Staff Research Scientist en Uplanner.',
        'Anderson Alban · Software Analyst en Global System Solutions.',
        'Christian Hoyos · Front-End Developer en Red Colsa.',
      ],
      en: [
        'Eric Blandon · Staff Research Scientist at Uplanner.',
        'Anderson Alban · Software Analyst at Global System Solutions.',
        'Christian Hoyos · Front-End Developer at Red Colsa.',
      ],
    },
    highlightsFooterNote: {
      es: 'Los números telefónicos de contacto directo y verificación de referencias se encuentran en la hoja de vida descargable en PDF.',
      en: 'Direct phone contact and reference phone numbers are included in the downloadable PDF resume.',
    },
    stack: ['LinkedIn', { es: 'Correo directo', en: 'Direct email' }, 'GitHub', { es: 'CV en PDF', en: 'PDF resume' }],
    sceneContext: {
      es: 'Atril con la hoja de vida sobre su caballete, un tarjetero con las tres referencias profesionales y una baliza con halo giratorio.',
      en: 'Lectern with the resume on its easel, a card holder with the three professional references and a beacon with a spinning halo.',
    },
    facts: [
      {
        label: { es: 'Ubicación', en: 'Location' },
        value: { es: 'Cali, Colombia', en: 'Cali, Colombia' },
      },
      {
        label: { es: 'Correo', en: 'Email' },
        value: { es: 'jcantor.dev@gmail.com', en: 'jcantor.dev@gmail.com' },
        href: 'mailto:jcantor.dev@gmail.com',
        copyable: true,
      },
      {
        label: { es: 'LinkedIn', en: 'LinkedIn' },
        value: { es: '/in/jr-cantor', en: '/in/jr-cantor' },
        href: 'https://www.linkedin.com/in/jr-cantor/',
      },
    ],
    focusCameraPosition: [-10.5, 2.55, -8.9],
    focusCameraTarget: [-10.5, 1.18, -14.5],
    links: [
      {
        label: { es: 'Escribir correo', en: 'Write email' },
        href: '#redactar-correo',
        external: false,
        primary: true,
        action: 'compose-email',
      },
      {
        label: { es: 'LinkedIn', en: 'LinkedIn' },
        href: 'https://www.linkedin.com/in/jr-cantor/',
        external: true,
      },
      {
        label: { es: 'Hoja de vida (ES / EN)', en: 'Resume (EN / ES)' },
        href: '#hoja-de-vida',
        action: 'open-resume',
      },
      {
        label: { es: 'GitHub', en: 'GitHub' },
        href: 'https://github.com/cantor11',
        external: true,
      },
      {
        label: { es: 'Preguntar al asistente', en: 'Ask the assistant' },
        href: '#contacto',
        action: 'open-assistant',
      },
    ],
  },
};

/** Skills grouped as in the resume (one entry per tool it names), for the classic view. */
export const SKILL_GROUPS: { id: string; title: LocalizedText; items: string[] }[] = [
  {
    id: 'languages',
    title: { es: 'Lenguajes y frameworks', en: 'Languages and frameworks' },
    items: ['Python', 'FastAPI', 'Django', 'JavaScript', 'TypeScript', 'React', 'Angular'],
  },
  {
    id: 'data',
    title: { es: 'Ingeniería de datos', en: 'Data engineering' },
    items: ['Apache Airflow', 'dbt', 'Polars', 'Pandas', 'Databricks', 'ETL / ELT'],
  },
  {
    id: 'storage',
    title: { es: 'Bases de datos y BI', en: 'Databases and BI' },
    items: ['SQL', 'NoSQL', 'Redis', 'Power BI', 'Tableau', 'Looker'],
  },
  {
    id: 'cloud',
    title: { es: 'Nube, DevOps e IA', en: 'Cloud, DevOps and AI' },
    items: ['AWS', 'GCP', 'Docker', 'Kubernetes', 'GitHub Actions', 'Jenkins', 'Machine Learning', 'NLP', 'AI Agents'],
  },
  {
    id: 'web3d',
    title: { es: 'Web 3D y UX/UI', en: 'Web 3D and UX/UI' },
    items: ['Three.js', 'React Three Fiber', 'GLSL', 'WebGPU / TSL', 'UX/UI'],
  },
  {
    id: 'methods',
    title: { es: 'Metodologías', en: 'Methodologies' },
    items: ['SCRUM', 'Spec-Driven Development'],
  },
];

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

export function getNodesByStation(stationId: StationId): NodeDetail[] {
  return (Object.keys(NODE_DETAILS) as InteractiveNodeId[])
    .map((id) => NODE_DETAILS[id])
    .filter((detail) => detail.stationId === stationId);
}

export function getStationFromHash(hash: string): StationId | null {
  const clean = hash.replace(/^#/, '').toLowerCase();
  const found = STATIONS.find((s) => s.id === clean);
  return found ? found.id : null;
}

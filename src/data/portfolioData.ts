import { withBase } from '@/utils/assetUrl';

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
  action?: 'compose-email' | 'open-tsl-lab' | 'play-arcade' | 'open-assistant';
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
      es: 'Este portafolio Web 3D y cinco casos de datos, IA y software.',
      en: 'This Web 3D portfolio and five data, AI and software case studies.',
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
  email: 'junior.cantor11@gmail.com',
  location: 'Cali, Colombia',
  languages: {
    es: 'Español nativo, inglés B2',
    en: 'Spanish native, English B2',
  },
  githubUrl: 'https://github.com/cantor11',
  linkedinUrl: 'https://www.linkedin.com/in/junior-cantor-arevalo/',
  cvPath: withBase('cv/Junior_Cantor_CV.pdf'),
  summary: {
    es: 'Estudiante de Ingeniería de Sistemas en la Universidad del Valle, a la espera de sustentar mi trabajo de grado tras terminar mis prácticas en Uplanner. Desarrollo software full-stack, pipelines de datos con Apache Airflow y Polars, y aplicaciones de inteligencia artificial.',
    en: 'Systems Engineering student at Universidad del Valle, awaiting my thesis defense after completing my internship at Uplanner. I build full-stack software, data pipelines with Apache Airflow and Polars, and applied AI.',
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
      es: 'Universidad del Valle (trabajo de grado por sustentar)',
      en: 'Universidad del Valle (thesis defense pending)',
    },
    period: { es: 'Cali, Colombia', en: 'Cali, Colombia' },
    summary: PROFILE.summary,
    highlights: {
      es: [
        'Desarrollo de servicios backend y aplicaciones web con Python (FastAPI, Django) y TypeScript (React, Angular).',
        'Migración y optimización de flujos ETL en Apache Airflow con procesamiento columnar en Polars y Pandas.',
        'Contenerización y despliegue en AWS y GCP usando Docker, Kubernetes, GitHub Actions y Jenkins.',
        'Modelado espacial e interfaces interactivas WebGL2 con Three.js y React Three Fiber.',
      ],
      en: [
        'Backend services and web interfaces in Python (FastAPI, Django) and TypeScript (React, Angular).',
        'ETL pipeline migration and tuning on Apache Airflow using Polars and Pandas.',
        'Containerized deployments on AWS and GCP with Docker, Kubernetes, GitHub Actions, and Jenkins.',
        'Interactive WebGL2 scenes built with Three.js and React Three Fiber.',
      ],
    },
    highlightsTitle: { es: 'Líneas de trabajo', en: 'Lines of work' },
    stack: ['Python', 'TypeScript', 'React', 'Three.js', 'Apache Airflow', 'Polars', 'AWS', 'GCP'],
    sceneContext: {
      es: 'Escritorio de ingeniería con monitor de código, pantalla de telemetría sobre su propio poste, torre ventilada, teclado por filas, lámpara de arquitecto y una pila de libros de estudio.',
      en: 'Engineering desk with a code monitor, a telemetry display on its own post, a vented tower, row-by-row keyboard, architect lamp and a stack of study books.',
    },
    facts: [
      {
        label: { es: 'Nivel académico', en: 'Academic status' },
        value: { es: 'Trabajo de grado por sustentar', en: 'Thesis defense pending' },
      },
      {
        label: { es: 'Idiomas', en: 'Languages' },
        value: { es: 'Español nativo · Inglés B2', en: 'Spanish native · English B2' },
      },
      {
        label: { es: 'Áreas de trabajo', en: 'Focus areas' },
        value: { es: 'Datos, Full-Stack y Web 3D', en: 'Data, Full-Stack & Web 3D' },
      },
    ],
    focusCameraPosition: [0, 2.55, 5.2],
    focusCameraTarget: [0, 1.15, 0],
    links: [
      {
        label: { es: 'Descargar hoja de vida (PDF)', en: 'Download resume (PDF)' },
        href: withBase('cv/Junior_Cantor_CV.pdf'),
        external: true,
        primary: true,
      },
      {
        label: { es: 'LinkedIn', en: 'LinkedIn' },
        href: 'https://www.linkedin.com/in/junior-cantor-arevalo/',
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
    category: { es: 'Experiencia laboral · Datos', en: 'Work experience · Data' },
    actionLabel: { es: 'Ficha Uplanner', en: 'Uplanner dossier' },
    title: {
      es: 'Practicante de Ingeniería de Software',
      en: 'Software Engineering Intern',
    },
    organization: { es: 'Uplanner', en: 'Uplanner' },
    period: { es: 'May 2026 a Dic 2026 · Prácticas finalizadas', en: 'May 2026 to Dec 2026 · Internship completed' },
    summary: {
      es: 'Prácticas en infraestructura de datos y aplicaciones internas: migré procesos ETL heredados a DAGs orquestados en Apache Airflow con ejecución sobre Polars y validación automática de paridad.',
      en: 'Internship on internal data infrastructure and corporate web tools: I migrated legacy ETL jobs into orchestrated Apache Airflow DAGs powered by Polars with automated data parity checks.',
    },
    highlights: {
      es: [
        'Migración y optimización de pipelines ETL a Apache Airflow utilizando Polars.',
        'Desarrollo de flujos automatizados para validación y auditoría de paridad de datos.',
        'Modelado de datos, migración de esquemas y gestión de reglas de negocio.',
        'Implementación y auditoría técnica de aplicaciones web en entorno corporativo.',
        'Construcción de interfaces analíticas en Streamlit a partir de mockups funcionales.',
      ],
      en: [
        'Migration and optimization of ETL pipelines into Apache Airflow using Polars.',
        'Automated data parity validation and auditing workflows across sources.',
        'Data modeling, schema migrations, and governance rule maintenance.',
        'Implementation and technical auditing of internal web applications.',
        'Analytical Streamlit interfaces translated from functional UI mockups.',
      ],
    },
    stack: ['Apache Airflow', 'Polars', 'Python', 'SQL / NoSQL', 'Streamlit', 'ETL/ELT'],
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
        'Desarrollo de aplicación móvil para registro, seguimiento y gestión de pedidos.',
        'Integración con backend existente mediante consumo y sincronización de APIs REST.',
        'Diseño de interfaz de usuario responsiva y flujo de autenticación segura.',
        'Pruebas funcionales en equipo y acompañamiento hasta el despliegue en producción.',
      ],
      en: [
        'Built mobile application for order registration, tracking, and lifecycle management.',
        'Integrated with existing backend services through RESTful API synchronization.',
        'Implemented responsive UI flows alongside authenticated access control.',
        'Participated in functional QA cycles through production release.',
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
        '2026 · Ingeniería de Sistemas (trabajo de grado por sustentar) en Universidad del Valle.',
        '2026 · Inteligencia Artificial (Samsung Innovation Campus) en Universidad del Rosario.',
        '2026 · Bootcamp en Análisis de Datos en MinTIC (TalentoTech).',
        '2026 · Track Qversity (más de 20 cursos) en DataCamp.',
        '2025 · Cloud Foundations y Data Engineering en AWS Academy.',
        '2024 · Fundamentos de Computación en la Nube GCP en Universidad del Valle.',
        '2023 · Lenguaje de Programación JavaScript en Universidad Distrital Francisco José de Caldas.',
        '2023 · Fundamentos de Programación para Aplicaciones Móviles en Alcaldía de Santiago de Cali.',
        '2022 · Fundamentos en Analítica de Datos en Correlation One.',
        '2021 · Fundamentos de Programación en Universidad Tecnológica de Pereira.',
      ],
      en: [
        '2026 · Systems Engineering (thesis defense pending) at Universidad del Valle.',
        '2026 · Artificial Intelligence (Samsung Innovation Campus) at Universidad del Rosario.',
        '2026 · Data Analytics Bootcamp at MinTIC (TalentoTech).',
        '2026 · Qversity Track (20+ courses) on DataCamp.',
        '2025 · Cloud Foundations and Data Engineering at AWS Academy.',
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
        href: 'https://github.com/cantor11/web3D-project',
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
    actionLabel: { es: 'Proyectos seleccionados (5)', en: 'Selected projects (5)' },
    title: {
      es: 'Proyectos de datos, IA y software',
      en: 'Data, AI and software projects',
    },
    organization: {
      es: 'Repositorios públicos en GitHub',
      en: 'Public repositories on GitHub',
    },
    period: { es: '2025 a 2026', en: '2025 to 2026' },
    summary: {
      es: 'Cinco proyectos con código abierto: un ETL hacia un data mart, una plataforma de IA para una empresa real, un producto full-stack, un sistema IoT por voz y un modelo de optimización. Cada uno cuenta el problema, mi rol, lo que construí y el resultado.',
      en: 'Five open-source projects: an ETL into a data mart, an AI platform for a real company, a full-stack product, a voice IoT system and an optimization model. Each one covers the problem, my role, what I built and the result.',
    },
    highlightsTitle: { es: 'Casos de estudio', en: 'Case studies' },
    highlights: { es: [], en: [] },
    stack: ['Python', 'SQL', 'PostgreSQL', 'Keras', 'XGBoost', 'FastAPI', 'React', 'TypeScript', 'Kotlin', 'MQTT', 'MiniZinc'],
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
        value: { es: 'Full-stack e IoT', en: 'Full-stack and IoT' },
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
        kind: { es: 'Producto full-stack · PWA', en: 'Full-stack product · PWA' },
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
        id: 'alexa-tv-remote',
        title: {
          es: 'Control por voz para Google TV con Alexa y MQTT',
          en: 'Voice remote for Google TV with Alexa and MQTT',
        },
        kind: { es: 'IoT y sistemas distribuidos', en: 'IoT and distributed systems' },
        year: '2026',
        context: {
          es: 'Manejar un televisor Google TV desde Alexa sin servidor local y sin costo de infraestructura.',
          en: 'Control a Google TV from Alexa with no local server and no infrastructure cost.',
        },
        role: {
          es: 'Diseñé la arquitectura y desarrollé la skill y la app del televisor.',
          en: 'I designed the architecture and built both the skill and the TV app.',
        },
        approach: {
          es: 'Skill de Alexa en Python que publica comandos por MQTT sobre TLS en un broker EMQX serverless, y una app nativa en Kotlin para Android TV que los ejecuta.',
          en: 'A Python Alexa skill that publishes commands over MQTT with TLS to a serverless EMQX broker, and a native Kotlin Android TV app that runs them.',
        },
        outcome: {
          es: '19 comandos bilingües con protección anti-replay, deduplicación y reconexión exponencial, más pruebas con pytest.',
          en: '19 bilingual commands with anti-replay protection, deduplication and exponential reconnection, plus pytest tests.',
        },
        stack: ['Python', 'Kotlin', 'MQTT', 'EMQX', 'Alexa Skills Kit', 'Android TV'],
        repoUrl: 'https://github.com/cantor11/alexa-googletv-remote',
      },
      {
        id: 'telenovela-cop',
        title: {
          es: 'Planificación de ensayos con programación por restricciones',
          en: 'Rehearsal scheduling with constraint programming',
        },
        kind: { es: 'Optimización · Universidad del Valle', en: 'Optimization · Universidad del Valle' },
        year: '2026',
        context: {
          es: 'Ordenar los ensayos de una telenovela para pagar lo menos posible por el tiempo que los actores esperan en el estudio.',
          en: 'Order the rehearsals of a soap opera so the least is paid for the time actors wait in the studio.',
        },
        role: {
          es: 'Integrante de un equipo de tres en el curso de Programación por Restricciones.',
          en: 'Member of a three-person team in the Constraint Programming course.',
        },
        approach: {
          es: 'Modelos en MiniZinc con ruptura de simetrías y restricciones redundantes, resueltos con Gecode y Chuffed, más una interfaz en Python que valida soluciones y dibuja el diagrama de Gantt.',
          en: 'MiniZinc models with symmetry breaking and redundant constraints, solved with Gecode and Chuffed, plus a Python interface that checks solutions and draws the Gantt chart.',
        },
        outcome: {
          es: 'Soluciones verificadas contra un oráculo exacto independiente (Held-Karp y Branch-and-Bound) en 13 instancias.',
          en: 'Solutions checked against an independent exact oracle (Held-Karp and Branch-and-Bound) on 13 instances.',
        },
        stack: ['MiniZinc', 'Gecode', 'Chuffed', 'Python', 'Tkinter', 'LaTeX'],
        repoUrl: 'https://github.com/cantor11/proyecto-novelas',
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
        'Anderson Alban Angulo · Software Analyst en Global System Solutions.',
        'Jhonny Esteban Cantor · Implementation Analyst en Double V Partners.',
        'Christian Hoyos Salazar · Front-End Developer en Smarthink Consulting Group.',
      ],
      en: [
        'Anderson Alban Angulo · Software Analyst at Global System Solutions.',
        'Jhonny Esteban Cantor · Implementation Analyst at Double V Partners.',
        'Christian Hoyos Salazar · Front-End Developer at Smarthink Consulting Group.',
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
        value: { es: 'junior.cantor11@gmail.com', en: 'junior.cantor11@gmail.com' },
        href: 'mailto:junior.cantor11@gmail.com',
        copyable: true,
      },
      {
        label: { es: 'LinkedIn', en: 'LinkedIn' },
        value: { es: '/in/junior-cantor-arevalo', en: '/in/junior-cantor-arevalo' },
        href: 'https://www.linkedin.com/in/junior-cantor-arevalo/',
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
        href: 'https://www.linkedin.com/in/junior-cantor-arevalo/',
        external: true,
      },
      {
        label: { es: 'Descargar CV (PDF)', en: 'Download resume (PDF)' },
        href: withBase('cv/Junior_Cantor_CV.pdf'),
        external: true,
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
    items: ['AWS', 'GCP', 'Docker', 'Kubernetes', 'GitHub Actions', 'Jenkins', 'Machine Learning', 'NLP'],
  },
  {
    id: 'web3d',
    title: { es: 'Web 3D y UX/UI', en: 'Web 3D and UX/UI' },
    items: ['Three.js', 'React Three Fiber', 'GLSL', 'WebGPU / TSL', 'Fundamentos UX/UI'],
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

export function getStationFromHash(hash: string): StationId | null {
  const clean = hash.replace(/^#/, '').toLowerCase();
  const found = STATIONS.find((s) => s.id === clean);
  return found ? found.id : null;
}

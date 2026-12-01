import type { Locale, StationId } from '@/data/portfolioData';

/**
 * Simulated assistant for the Contact station. Every answer is written from
 * the resume (public/cv) and portfolioData; there is no model behind it and
 * the panel says so. Phone numbers never appear here: they live in the PDF.
 */

type Localized = Record<Locale, string>;

export type AssistantAction =
  | { kind: 'station'; station: StationId }
  | { kind: 'cv' }
  | { kind: 'linkedin' }
  | { kind: 'github' }
  | { kind: 'compose' };

export interface AssistantEntry {
  id: string;
  question: Localized;
  answer: Localized;
  actions: AssistantAction[];
}

export const ASSISTANT_INTRO: Localized = {
  es: 'Hola. Respondo con información de la hoja de vida de Junior; las respuestas están escritas de antemano, no hay un modelo de lenguaje detrás. Elige una pregunta.',
  en: "Hi. I answer from Junior's resume; the replies are written in advance, there is no language model behind them. Pick a question.",
};

export const ASSISTANT_ENTRIES: AssistantEntry[] = [
  {
    id: 'current-role',
    question: { es: '¿En qué está ahora?', en: 'What is he doing now?' },
    answer: {
      es: 'Es estudiante de noveno semestre aprobado de Ingeniería de Sistemas en la Universidad del Valle y practicante de Investigación y Desarrollo en Uplanner (mayo a noviembre de 2026). Se enfoca en desarrollo de software, ingeniería de datos e integración de agentes de IA.',
      en: 'He is a ninth-semester Systems Engineering student at Universidad del Valle and a Research & Development intern at Uplanner (May to November 2026). He focuses on software development, data engineering, and AI agent integration.',
    },
    actions: [{ kind: 'compose' }, { kind: 'cv' }],
  },
  {
    id: 'uplanner',
    question: { es: '¿Qué hizo en Uplanner?', en: 'What did he do at Uplanner?' },
    answer: {
      es: 'En Uplanner (mayo a noviembre de 2026) se desempeñó como practicante de Investigación y Desarrollo: desarrolló algoritmos, agentes de IA y soluciones full-stack, migró y optimizó pipelines ETL a Airflow con Polars, implementó validación y auditoría de datos, modelado y migración de esquemas, y construyó aplicaciones web e interfaces en Streamlit.',
      en: 'At Uplanner (May to November 2026) he worked as a Research & Development intern: building algorithms, AI agents, and full-stack solutions, migrating and optimizing ETL pipelines to Airflow with Polars, implementing data validation and auditing workflows, data modeling and schema migrations, and building web apps and interfaces in Streamlit.',
    },
    actions: [{ kind: 'station', station: 'experiencia' }],
  },
  {
    id: 'gss',
    question: { es: '¿Qué hizo en Global System Solutions?', en: 'What did he do at Global System Solutions?' },
    answer: {
      es: 'Entre enero y junio de 2024 prestó servicios profesionales en arquitectura y desarrollo de una app móvil para gestión de pedidos, integración de servicios mediante APIs REST, diseño UX/UI con flujos de autenticación segura, QA y despliegue a producción.',
      en: 'From January to June 2024 he delivered professional services covering mobile app architecture and development for order management, REST API service integration, UX/UI design with secure authentication flows, QA, and production deployment.',
    },
    actions: [{ kind: 'station', station: 'experiencia' }],
  },
  {
    id: 'stack',
    question: { es: '¿Cuál es su stack principal?', en: 'What is his main stack?' },
    answer: {
      es: 'Python (FastAPI, Django), JavaScript y TypeScript (React, Angular), ingeniería de datos con Airflow, dbt, Polars, Pandas, ETL/ELT y Databricks sobre SQL, NoSQL y Redis, BI (Power BI, Tableau, Looker), Cloud & DevOps (AWS, GCP, Docker, Kubernetes, GitHub Actions, Jenkins), IA (ML, PLN, agentes), Web 3D, UX/UI, SCRUM y Spec-Driven Development.',
      en: 'Python (FastAPI, Django), JavaScript and TypeScript (React, Angular), data engineering with Airflow, dbt, Polars, Pandas, ETL/ELT, and Databricks over SQL, NoSQL, and Redis, BI (Power BI, Tableau, Looker), Cloud & DevOps (AWS, GCP, Docker, Kubernetes, GitHub Actions, Jenkins), AI (ML, NLP, agents), Web 3D, UX/UI, SCRUM, and Spec-Driven Development.',
    },
    actions: [{ kind: 'station', station: 'habilidades' }],
  },
  {
    id: 'education',
    question: { es: '¿Qué estudia?', en: 'What is he studying?' },
    answer: {
      es: 'Ingeniería de Sistemas en la Universidad del Valle, en Cali, con noveno semestre aprobado (2026).',
      en: 'Systems Engineering at Universidad del Valle in Cali, with the ninth semester completed (2026).',
    },
    actions: [{ kind: 'cv' }],
  },
  {
    id: 'certifications',
    question: { es: '¿Qué formación complementaria tiene?', en: 'What other training does he have?' },
    answer: {
      es: 'Diez formaciones entre 2021 y 2026. Entre ellas: Inteligencia Artificial del Samsung Innovation Campus con la Universidad del Rosario, Cloud Foundations y Data Engineering en AWS Academy, fundamentos de nube GCP, el bootcamp de Análisis de Datos de MinTIC (TalentoTech) y el track Qversity de DataCamp.',
      en: 'Ten programs between 2021 and 2026. Among them: Artificial Intelligence at Samsung Innovation Campus with Universidad del Rosario, Cloud Foundations and Data Engineering at AWS Academy, GCP cloud foundations, the MinTIC (TalentoTech) Data Analytics bootcamp and the DataCamp Qversity track.',
    },
    actions: [{ kind: 'station', station: 'habilidades' }, { kind: 'cv' }],
  },
  {
    id: 'languages',
    question: { es: '¿Qué idiomas habla?', en: 'Which languages does he speak?' },
    answer: {
      es: 'Español nativo e inglés B2.',
      en: 'Native Spanish and B2 English.',
    },
    actions: [],
  },
  {
    id: 'projects',
    question: { es: '¿Qué proyectos ha construido?', en: 'What projects has he built?' },
    answer: {
      es: 'Además de este portafolio, cinco proyectos con código público: un ETL incremental de SQL Server a un data mart en PostgreSQL, PredictivePlayer (modelos de churn y engagement servidos con FastAPI para Colombia Games, como líder del equipo), Nail Studio (una PWA de gestión en React), un control por voz para Google TV con Alexa y MQTT, y un modelo de optimización en MiniZinc.',
      en: 'Besides this portfolio, five projects with public code: an incremental ETL from SQL Server into a PostgreSQL data mart, PredictivePlayer (churn and engagement models served with FastAPI for Colombia Games, as team lead), Nail Studio (a React management PWA), a Google TV voice remote with Alexa and MQTT, and a MiniZinc optimization model.',
    },
    actions: [{ kind: 'station', station: 'proyectos' }, { kind: 'github' }],
  },
  {
    id: 'this-site',
    question: { es: '¿Cómo se construyó este portafolio?', en: 'How was this portfolio built?' },
    answer: {
      es: 'Con React 18, TypeScript, React Three Fiber y Three.js. Los modelos low-poly se generan por script y salen comprimidos con DRACO y texturas WebP, con oclusión ambiental horneada. Los materiales llevan shaders GLSL propios, hay un laboratorio WebGPU en TSL y la música lofi se sintetiza en el navegador.',
      en: 'With React 18, TypeScript, React Three Fiber and Three.js. The low-poly models are generated by script and shipped with DRACO meshes and WebP textures, with baked ambient occlusion. Materials carry custom GLSL shaders, there is a WebGPU lab in TSL and the lofi music is synthesized in the browser.',
    },
    actions: [{ kind: 'station', station: 'proyectos' }, { kind: 'github' }],
  },
  {
    id: 'references',
    question: { es: '¿Tiene referencias?', en: 'Does he have references?' },
    answer: {
      es: 'Tres referencias profesionales: Eric Blandon (Staff Research Scientist, Uplanner), Anderson Alban (Software Analyst, Global System Solutions) y Christian Hoyos (Front-End Developer, Red Colsa). Sus teléfonos están en la hoja de vida.',
      en: 'Three professional references: Eric Blandon (Staff Research Scientist, Uplanner), Anderson Alban (Software Analyst, Global System Solutions) and Christian Hoyos (Front-End Developer, Red Colsa). Their phone numbers are in the resume.',
    },
    actions: [{ kind: 'cv' }],
  },
  {
    id: 'availability',
    question: { es: '¿Dónde está y cómo trabaja?', en: 'Where is he based and how does he work?' },
    answer: {
      es: 'Vive en Cali, Colombia, y trabaja en remoto o en modalidad híbrida. Busca roles de software, datos e inteligencia artificial.',
      en: 'He lives in Cali, Colombia, and works remotely or hybrid. He is looking for software, data and AI roles.',
    },
    actions: [{ kind: 'linkedin' }],
  },
  {
    id: 'contact',
    question: { es: '¿Cómo lo contacto?', en: 'How can I reach him?' },
    answer: {
      es: 'Por correo a jcantor.dev@gmail.com o por LinkedIn. Desde aquí puedes redactar el correo sin salir del portafolio.',
      en: 'By email at jcantor.dev@gmail.com or on LinkedIn. You can draft the email right here without leaving the portfolio.',
    },
    actions: [{ kind: 'compose' }, { kind: 'linkedin' }],
  },
];

export function findAssistantEntry(id: string): AssistantEntry | undefined {
  return ASSISTANT_ENTRIES.find((entry) => entry.id === id);
}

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
      es: 'Terminó sus prácticas de Ingeniería de Software en Uplanner y está a la espera de sustentar su trabajo de grado, el último paso para graduarse de Ingeniería de Sistemas en la Universidad del Valle. Busca roles de software, datos e inteligencia artificial.',
      en: 'He has completed his Software Engineering internship at Uplanner and is waiting to defend his thesis, the last step to graduate in Systems Engineering from Universidad del Valle. He is looking for software, data and AI roles.',
    },
    actions: [{ kind: 'compose' }, { kind: 'cv' }],
  },
  {
    id: 'uplanner',
    question: { es: '¿Qué hizo en Uplanner?', en: 'What did he do at Uplanner?' },
    answer: {
      es: 'Hizo sus prácticas de Ingeniería de Software en Uplanner (mayo a diciembre de 2026). Migró pipelines ETL heredados a DAGs de Apache Airflow que corren sobre Polars, automatizó la validación de paridad de datos y construyó interfaces analíticas en Streamlit.',
      en: 'He did his Software Engineering internship at Uplanner (May to December 2026). He migrated legacy ETL pipelines into Apache Airflow DAGs running on Polars, automated data parity validation and built analytical interfaces in Streamlit.',
    },
    actions: [{ kind: 'station', station: 'experiencia' }],
  },
  {
    id: 'gss',
    question: { es: '¿Qué hizo en Global System Solutions?', en: 'What did he do at Global System Solutions?' },
    answer: {
      es: 'Entre enero y junio de 2024 desarrolló una aplicación móvil para registrar, seguir y gestionar pedidos comerciales. La conectó al backend existente con APIs REST autenticadas y acompañó las pruebas funcionales hasta el despliegue en producción.',
      en: 'From January to June 2024 he built a mobile app to register, track and manage commercial orders. He connected it to the existing backend through authenticated REST APIs and followed the functional testing through to the production release.',
    },
    actions: [{ kind: 'station', station: 'experiencia' }],
  },
  {
    id: 'stack',
    question: { es: '¿Cuál es su stack principal?', en: 'What is his main stack?' },
    answer: {
      es: 'Python con FastAPI y Django, TypeScript con React y Angular. En datos usa Apache Airflow, dbt, Polars, Pandas y Databricks sobre SQL, NoSQL y Redis. Despliega con Docker y Kubernetes en AWS y GCP, con integración continua en GitHub Actions y Jenkins.',
      en: 'Python with FastAPI and Django, TypeScript with React and Angular. For data he uses Apache Airflow, dbt, Polars, Pandas and Databricks over SQL, NoSQL and Redis. He ships with Docker and Kubernetes on AWS and GCP, with CI on GitHub Actions and Jenkins.',
    },
    actions: [{ kind: 'station', station: 'habilidades' }],
  },
  {
    id: 'education',
    question: { es: '¿Qué estudia?', en: 'What is he studying?' },
    answer: {
      es: 'Ingeniería de Sistemas en la Universidad del Valle, en Cali. Solo le falta sustentar el trabajo de grado para graduarse.',
      en: 'Systems Engineering at Universidad del Valle in Cali. Only the thesis defense remains before he graduates.',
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
      es: 'Tres referencias profesionales: Anderson Alban Angulo (Software Analyst, Global System Solutions), Jhonny Esteban Cantor (Implementation Analyst, Double V Partners) y Christian Hoyos Salazar (Front-End Developer, Smarthink Consulting Group). Sus teléfonos están en la hoja de vida en PDF.',
      en: 'Three professional references: Anderson Alban Angulo (Software Analyst, Global System Solutions), Jhonny Esteban Cantor (Implementation Analyst, Double V Partners) and Christian Hoyos Salazar (Front-End Developer, Smarthink Consulting Group). Their phone numbers are in the PDF resume.',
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
      es: 'Por correo a junior.cantor11@gmail.com o por LinkedIn. Desde aquí puedes redactar el correo sin salir del portafolio.',
      en: 'By email at junior.cantor11@gmail.com or on LinkedIn. You can draft the email right here without leaving the portfolio.',
    },
    actions: [{ kind: 'compose' }, { kind: 'linkedin' }],
  },
];

export function findAssistantEntry(id: string): AssistantEntry | undefined {
  return ASSISTANT_ENTRIES.find((entry) => entry.id === id);
}

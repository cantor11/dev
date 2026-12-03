import { type LocalizedText, PROFILE } from '@/data/portfolioData';

/** A project told as a short case study: context, role, what was built and the result. */
export interface CaseStudy {
  id: string;
  domain: 'data' | 'software';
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

// Imported by the two tour views, so the cover does not load the catalog.
export const PROJECT_CASES: CaseStudy[] = [
  {
    id: 'ai-triage',
    domain: 'data',
    title: { es: 'AI-Triage: triaje por voz', en: 'AI-Triage: voice triage' },
    kind: { es: 'IA aplicada a salud', en: 'Applied AI for healthcare' },
    year: '2026',
    context: {
      es: 'Trabajo de grado en equipo para asistir al personal de urgencias durante el triaje hospitalario.',
      en: 'Team capstone project to assist emergency department staff during hospital triage.',
    },
    role: {
      es: 'Desarrollé el agente de IA y el RAG híbrido (pgvector y BM25). Ajusté el modelo de voz, el NER biomédico y un LLM Qwen local.',
      en: 'I built the AI agent and hybrid RAG (pgvector and BM25). I fine-tuned speech recognition, biomedical NER and a local Qwen LLM.',
    },
    approach: {
      es: 'Faster-Whisper transcribe la consulta por tramos y RoBERTa extrae entidades. El equipo clínico revisa la prioridad sugerida.',
      en: 'Faster-Whisper transcribes the consultation in chunks and RoBERTa extracts entities. Clinicians review the suggested priority.',
    },
    outcome: {
      es: 'Transcripción casi en tiempo real. Faster-Whisper registró un 2,39 % de tasa de error de palabras en las pruebas del proyecto.',
      en: 'Near-real-time transcription. Faster-Whisper recorded a 2.39% word error rate in the project evaluation.',
    },
    stack: ['Python', 'Celery', 'Docker', 'pgvector', 'Faster-Whisper', 'RoBERTa'],
    repoUrl: 'https://github.com/kevinJ1910/ai-triage',
  },
  {
    id: 'predictive-player',
    domain: 'data',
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
      es: '91,9 % de exactitud en engagement y 94,8 % de ROC-AUC en churn. La API respondió en 15,6 ms de media en las pruebas del proyecto.',
      en: '91.9% accuracy on engagement and 94.8% ROC-AUC on churn. The API averaged 15.6 ms per response in project benchmarks.',
    },
    stack: ['Python', 'Keras', 'XGBoost', 'K-Means', 'FastAPI', 'Streamlit'],
    repoUrl: 'https://github.com/cantor11/colombiaGames-SIC-project',
  },
  {
    id: 'nail-studio',
    domain: 'software',
    title: {
      es: 'Nailsoft (Nail Studio): gestión para salones de uñas',
      en: 'Nailsoft (Nail Studio): management app for nail salons',
    },
    kind: { es: 'Gestión de salones · PWA y Android', en: 'Salon management · PWA and Android' },
    year: '2026',
    context: {
      es: 'Salones y manicuristas independientes llevan clientes, citas, insumos y finanzas en herramientas separadas.',
      en: 'Nail salons and independent technicians keep clients, bookings, supplies and finances in separate tools.',
    },
    role: {
      es: 'Lideré el desarrollo de la PWA y la app Android. Revisé e integré la reserva por voz y Google Cloud Vision que aportó el equipo.',
      en: 'I led development of the PWA and Android app. I reviewed and merged the team’s voice booking and Google Cloud Vision features.',
    },
    approach: {
      es: 'PWA en React y TypeScript con calendario de citas, historial de clientes, catálogo de servicios, inventario y reportes financieros con gráficos.',
      en: 'React and TypeScript PWA with a booking calendar, client history, service catalog, inventory and financial reports with charts.',
    },
    outcome: {
      es: 'Aplicación responsiva con modo claro y oscuro, publicada en Vercel.',
      en: 'Responsive app with light and dark modes, live on Vercel.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'Capacitor', 'Firebase'],
    repoUrl: 'https://github.com/cantor11/nailsoft',
    demoUrl: 'https://nailsoft.vercel.app',
  },
  {
    id: 'resume-ats',
    domain: 'software',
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
    domain: 'software',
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
    domain: 'software',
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
      es: 'Organicé los trámites especiales, las categorías de viaje y los testimonios con accesos directos a los canales de contacto.',
      en: 'I organized travel paperwork, trip categories and testimonials with direct links to the agency’s contact channels.',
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
    domain: 'software',
    title: { es: 'SKYSHIELD: la atmósfera en 3D', en: 'SKYSHIELD: exploring the atmosphere in 3D' },
    kind: { es: 'Educación ambiental en 3D', en: '3D environmental education' },
    year: '2024',
    context: {
      es: 'Experiencia web 3D de la Universidad del Valle sobre el efecto invernadero, el agotamiento de la capa de ozono y el esmog.',
      en: 'Universidad del Valle 3D web experience about the greenhouse effect, ozone depletion and smog.',
    },
    role: {
      es: 'Coautor del proyecto y parte del equipo de tres personas que desarrolló la experiencia.',
      en: 'I co-authored the project and built the experience with a three-person team.',
    },
    approach: {
      es: 'El equipo combinó escenas en React Three Fiber con preguntas sobre los fenómenos y retroalimentación inmediata.',
      en: 'The team paired React Three Fiber scenes with questions about each phenomenon and immediate feedback.',
    },
    outcome: {
      es: 'El recorrido publicado en Vercel permite explorar causas y soluciones y poner a prueba lo aprendido en un cuestionario 3D.',
      en: 'The tour is live on Vercel. Visitors explore causes and solutions and check what they learned in a 3D quiz.',
    },
    stack: ['JavaScript', 'React Three Fiber', 'Three.js', 'Firebase'],
    repoUrl: 'https://github.com/cantor11/skyshield-project',
    demoUrl: 'https://skyshield-project-jec11.vercel.app',
  },
  {
    id: 'adventure-works-etl',
    domain: 'data',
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
];

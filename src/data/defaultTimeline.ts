import { TimelineDocument } from '../types/timeline';

export const DEFAULT_TIMELINE_DOCUMENT: TimelineDocument = {
  schema_version: '2.0',
  locale: 'es',
  profile: {
    name: 'Juan Javier Santos Ochoa',
    headline: 'Economista · Científico de Datos · Profesor',
    summary:
      'Economista y científico de datos con más de 7 años de experiencia aplicando métodos cuantitativos, modelado estadístico, análisis geoespacial, IA aplicada y desarrollo web a políticas públicas y toma de decisiones.',
    location: 'Ciudad de México, México',
    links: {
      website: 'https://www.jjsantoso.com/',
      linkedin: 'https://www.linkedin.com/in/jsantosochoa',
    },
    languages: [
      { name: 'Español', level: 'Nativo' },
      { name: 'Inglés', level: 'Profesional' },
    ],
  },
  categories: [
    { id: 'experience', label: 'Experiencia', color: '#2B4C7E', visible: true, order: 0 },
    { id: 'education', label: 'Educación', color: '#9B3D2B', visible: true, order: 1 },
    { id: 'fellowship', label: 'Becas y Programas', color: '#2E6B56', visible: true, order: 2 },
  ],
  events: [
    {
      id: 'exp-lexisnexis',
      category: 'experience',
      title: 'Senior Data Scientist',
      organization: 'LexisNexis',
      location: 'Ciudad de México, México',
      start: '2025-09',
      end: 'present',
      description:
        'Ciencia de datos aplicada, soluciones con IA y sistemas basados en RAG.',
      tags: ['Data AI', 'RAG', 'Machine Learning', 'Back-End'],
    },
    {
      id: 'exp-tripleten',
      category: 'experience',
      title: 'Data Science Tutor',
      organization: 'TripleTen LatAm',
      location: 'Remoto',
      start: '2024-11',
      end: '2025-12',
      description:
        'Webinars con programación en vivo conectando teoría estadística y casos reales de industria.',
      highlights: [
        'Dinámicas interactivas enfocadas en pensamiento crítico aplicado a datos.',
        'Acompañamiento de proyectos, resolución de dudas y evaluación de aprendizaje.',
      ],
      tags: ['Data Science', 'Live Coding', 'Docencia'],
    },
    {
      id: 'exp-consultor',
      category: 'experience',
      title: 'Consultor Independiente en Ciencia de Datos & Desarrollo Web',
      organization: 'jjsantoso.com',
      location: 'Ciudad de México',
      start: '2023-02',
      end: '2025-08',
      description:
        'Consultoría especializada en análisis de datos, aplicaciones web interactivas e integración de IA y chatbots.',
      highlights: [
        'Proyectos de modelado estadístico y visualización interactiva a medida.',
        'Pipelines de web scraping e integración de tecnologías de IA y LLMs.',
      ],
      tags: ['LLMs', 'Python', 'Web Development', 'Data Viz'],
    },
    {
      id: 'exp-lewagon',
      category: 'experience',
      title: 'Data Science Teacher',
      organization: 'Le Wagon',
      location: 'Ciudad de México / Remoto',
      start: '2023-01',
      end: '2025-05',
      description:
        'Docencia intensiva en manipulación de datos, estadística aplicada y machine learning.',
      tags: ['Python', 'Estadística', 'Machine Learning', 'Docencia'],
    },
    {
      id: 'fel-fintual',
      category: 'fellowship',
      title: 'Becario — FIN',
      organization: 'Fintual Intensivo Natales',
      location: 'Puerto Natales, Chile',
      start: '2022-08',
      end: '2022-11',
      description:
        'Programa intensivo de desarrollo de software e ingeniería de producto en la Patagonia patrocinado por Fintual.',
      tags: ['Software Development', 'Programación'],
      url: 'https://fin.fintual.cl/',
    },
    {
      id: 'exp-lnpp-ds',
      category: 'experience',
      title: 'Científico de Datos',
      organization: 'Laboratorio Nacional de Políticas Públicas (CIDE)',
      location: 'Ciudad de México',
      start: '2017-07',
      end: '2022-07',
      description:
        'Recolección, procesamiento, visualización y modelado estadístico para diagnóstico y evaluación de políticas públicas.',
      highlights: [
        'Programación de un sistema interno para actualización de indicadores económicos y sociales.',
        'Docencia por 3 años en cursos de Python, visualización y machine learning en la escuela de métodos del LNPP.',
      ],
      tags: ['Python', 'Modelado Estadístico', 'Políticas Públicas', 'Data Viz'],
    },
    {
      id: 'exp-clear-jr',
      category: 'experience',
      title: 'Consultor Técnico Junior',
      organization: 'CLEAR-LAC',
      location: 'Ciudad de México',
      start: '2017-03',
      end: '2017-06',
      description:
        'Evaluación de calidad técnica de reportes de evaluación de impacto entregados por consultores externos al BID.',
      tags: ['Evaluación de Impacto', 'Políticas Públicas'],
    },
    {
      id: 'exp-edn-ds',
      category: 'experience',
      title: 'Científico de Datos',
      organization: 'Estrategia Digital Nacional',
      location: 'Ciudad de México',
      start: '2016-10',
      end: '2017-02',
      description:
        'Investigación sobre agresiones a personas defensoras de derechos humanos y periodistas mediante web scraping y modelado estadístico.',
      highlights: [
        'Construcción de base de datos de agresiones a partir de noticias con web scraping.',
        'Sistematización, limpieza y modelado estadístico para el reporte final.',
      ],
      tags: ['Web Scraping', 'Modelado Estadístico', 'Limpieza de Datos'],
    },
    {
      id: 'fel-clear',
      category: 'fellowship',
      title: 'Becario',
      organization: 'Center for Learning in Evaluation and Results (CLEAR)',
      location: 'Ciudad de México',
      start: '2015-07',
      end: '2015-08',
      description: 'Estancia de formación en evaluación y análisis empírico.',
    },
    {
      id: 'edu-diploma-dl',
      category: 'education',
      title: 'Diplomado en Deep Learning',
      organization: 'CIMAT Aguascalientes',
      start: '2019-03',
      end: '2019-07',
      description:
        'Especialización en redes neuronales profundas, visión computacional y aprendizaje profundo.',
      tags: ['Deep Learning'],
    },
    {
      id: 'edu-master-cide',
      category: 'education',
      title: 'Maestría en Economía',
      organization: 'Centro de Investigación y Docencia Económicas (CIDE)',
      location: 'Ciudad de México',
      start: '2014-08',
      end: '2016-06',
      description:
        'Formación cuantitativa avanzada en econometría, microeconomía y análisis empírico.',
    },
    {
      id: 'exp-udec-jr',
      category: 'experience',
      title: 'Investigador Junior',
      organization: 'Universidad de Cartagena',
      location: 'Cartagena, Colombia',
      start: '2013-03',
      end: '2014-03',
      description:
        'Investigación sobre estado de salud percibido en Colombia con microdatos de encuestas demográficas y apoyo docente.',
      highlights: [
        'Revisión de literatura, desarrollo metodológico y procesamiento de microdatos.',
        'Profesor asistente en Metodología de la Investigación y Economía de la Salud.',
      ],
      tags: ['Economía de la Salud', 'Microdatos', 'Investigación', 'Docencia'],
    },
    {
      id: 'exp-iecs',
      category: 'experience',
      title: 'Asistente de Investigación',
      organization: 'Instituto de Efectividad Clínica y Sanitaria (IECS)',
      location: 'Buenos Aires, Argentina',
      start: '2013-09',
      end: '2013-11',
      description: 'Estancia de investigación en economía de la salud y evaluación sanitaria.',
    },
    {
      id: 'exp-banrep',
      category: 'experience',
      title: 'Asistente de Investigación',
      organization: 'Banco de la República',
      location: 'Cartagena, Colombia',
      start: '2012-01',
      end: '2012-12',
      description:
        'Búsqueda de información, gestión de datos, revisión de estudios y apoyo en investigación económica.',
      tags: ['Gestión de Datos', 'Investigación Económica'],
    },
    {
      id: 'edu-bs-udec',
      category: 'education',
      title: 'Economista',
      organization: 'Universidad de Cartagena',
      location: 'Cartagena, Colombia',
      start: '2008-01',
      end: '2013-12',
      description: 'Licenciatura en Economía con énfasis en métodos cuantitativos.',
    },
  ],
  translations: {
    en: {
      profile: {
        headline: 'Economist · Data Scientist · Educator',
        summary:
          'Economist and data scientist with 7+ years of experience applying quantitative methods, statistical modeling, geospatial analysis, applied AI, and web development to public policy and decision-making.',
        location: 'Mexico City, Mexico',
        languages: [
          { name: 'Spanish', level: 'Native' },
          { name: 'English', level: 'Professional' },
        ],
      },
      categories: {
        experience: 'Experience',
        education: 'Education',
        fellowship: 'Fellowships & Programs',
      },
      events: {
        'exp-lexisnexis': {
          location: 'Mexico City, Mexico',
          description: 'Applied data science, AI solutions, and RAG-based systems.',
        },
        'exp-tripleten': {
          location: 'Remote',
          description:
            'Live-coding webinars bridging statistical theory with real-world industry cases.',
          highlights: [
            'Interactive sessions focused on critical thinking applied to data.',
            'Project mentoring, Q&A guidance, and student assessment.',
          ],
          tags: ['Data Science', 'Live Coding', 'Teaching'],
        },
        'exp-consultor': {
          title: 'Independent Data Science & Web Development Consultant',
          location: 'Mexico City',
          description:
            'Specialized consulting in data analytics, interactive web apps, and AI/chatbot integration.',
          highlights: [
            'Bespoke statistical modeling and interactive data visualization projects.',
            'Web scraping pipelines and LLM / AI workflow integration.',
          ],
          tags: ['LLMs', 'Python', 'Web Development', 'Data Viz'],
        },
        'exp-lewagon': {
          location: 'Mexico City / Remote',
          description:
            'Intensive instruction in data wrangling, applied statistics, and machine learning.',
          tags: ['Python', 'Statistics', 'Machine Learning', 'Teaching'],
        },
        'fel-fintual': {
          title: 'Fellow — FIN',
          description:
            'Intensive software engineering and product development residency in Patagonia sponsored by Fintual.',
          tags: ['Software Development', 'Programming'],
        },
        'exp-lnpp-ds': {
          title: 'Data Scientist',
          organization: 'National Laboratory of Public Policies (CIDE)',
          location: 'Mexico City',
          description:
            'Data collection, processing, visualization, and statistical modeling for public policy diagnostics and evaluation.',
          highlights: [
            'Built an internal pipeline to continuously update economic and social indicators.',
            'Taught Python, visualization, and machine learning for 3 years at the LNPP methods school.',
          ],
          tags: ['Python', 'Statistical Modeling', 'Public Policy', 'Data Viz'],
        },
        'exp-clear-jr': {
          title: 'Junior Technical Consultant',
          location: 'Mexico City',
          description:
            'Technical quality review of impact evaluation reports delivered by external consultants to the IDB.',
          tags: ['Impact Evaluation', 'Public Policy'],
        },
        'exp-edn-ds': {
          title: 'Data Scientist',
          organization: 'Office of the National Digital Strategy',
          location: 'Mexico City',
          description:
            'Research on attacks against human rights defenders and journalists using web scraping and statistical modeling.',
          highlights: [
            'Built an incidents database from news sources via automated web scraping.',
            'Data cleaning, structuring, and statistical modeling for the final policy report.',
          ],
          tags: ['Web Scraping', 'Statistical Modeling', 'Data Cleaning'],
        },
        'fel-clear': {
          title: 'Fellow',
          location: 'Mexico City',
          description: 'Training fellowship in impact evaluation and empirical analysis.',
        },
        'edu-diploma-dl': {
          title: 'Diploma in Deep Learning',
          description:
            'Specialization in deep neural networks, computer vision, and deep learning methods.',
          tags: ['Deep Learning'],
        },
        'edu-master-cide': {
          title: 'M.A. in Economics',
          organization: 'Center for Research and Teaching in Economics (CIDE)',
          location: 'Mexico City',
          description:
            'Advanced quantitative training in econometrics, microeconomics, and empirical analysis.',
        },
        'exp-udec-jr': {
          title: 'Junior Researcher',
          description:
            'Research on self-reported health status in Colombia using demographic survey microdata and teaching support.',
          highlights: [
            'Literature review, methodological design, and survey microdata processing.',
            'Teaching assistant for Research Methodology and Health Economics.',
          ],
          tags: ['Health Economics', 'Microdata', 'Research', 'Teaching'],
        },
        'exp-iecs': {
          title: 'Research Assistant',
          organization: 'Institute for Clinical Effectiveness and Health Policy (IECS)',
          description: 'Research stay in health economics and health technology assessment.',
        },
        'exp-banrep': {
          title: 'Research Assistant',
          organization: 'Central Bank of Colombia (Banco de la República)',
          description:
            'Information retrieval, data management, literature reviews, and economic research support.',
          tags: ['Data Management', 'Economic Research'],
        },
        'edu-bs-udec': {
          title: 'B.A. in Economics',
          description: 'Undergraduate degree in Economics with emphasis on quantitative methods.',
        },
      },
    },
  },
};

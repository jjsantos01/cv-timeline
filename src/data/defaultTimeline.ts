import { TimelineDocument } from '../types/timeline';

export const DEFAULT_TIMELINE_DOCUMENT: TimelineDocument = {
  schema_version: '2.0',
  locale: 'es',
  profile: {
    name: 'Juan Javier Santos Ochoa',
    headline: 'Economista · Científico de Datos · Profesor',
    summary:
      'Economista y científico de datos enfocado en aprendizaje automático, análisis geoespacial, visualización de datos y enseñanza técnica. Más de 7 años conectando investigación aplicada, políticas públicas, consultoría y formación de talento.',
    location: 'Ciudad de México',
    links: {
      website: 'https://jjsantoso.com',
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
      id: 'exp-tripleten',
      category: 'experience',
      title: 'Data Science Tutor',
      organization: 'TripleTen LatAm',
      location: 'Remoto',
      start: '2024-11',
      end: 'present',
      description:
        'Webinars con programación en vivo conectando teoría estadística y casos reales de industria.',
    },
    {
      id: 'exp-consultor',
      category: 'experience',
      title: 'Consultor Independiente en Ciencia de Datos & Web',
      organization: 'jjsantoso.com',
      location: 'CDMX',
      start: '2023-02',
      end: 'present',
      description:
        'Consultoría especializada en analítica avanzada, aplicaciones web interactivas y agentes con LLMs.',
      highlights: [
        'Desarrollo de productos con LLMs y flujos agénticos.',
        'Visualizaciones interactivas y aplicaciones de datos a medida.',
      ],
      tags: ['LLMs', 'Python', 'React', 'Data Viz'],
    },
    {
      id: 'exp-lewagon',
      category: 'experience',
      title: 'Data Science Teacher',
      organization: 'Le Wagon',
      location: 'CDMX / Remoto',
      start: '2023-01',
      end: 'present',
      description:
        'Docencia intensiva en manipulación de datos, estadística aplicada y machine learning.',
    },
    {
      id: 'fel-fintual',
      category: 'fellowship',
      title: 'Scholarship Holder — FIN',
      organization: 'Fintual Intensivo Natales',
      location: 'Puerto Natales, Chile',
      start: '2022-08',
      end: '2022-11',
      description:
        'Residencia intensiva de desarrollo de software e ingeniería de producto en la Patagonia.',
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
        'Recolección, modelado estadístico y visualización de datos públicos en proyectos nacionales.',
      highlights: [
        'Pipelines de análisis geoespacial y modelado econométrico.',
        'Plataformas de indicadores estatales e infografías interactivas.',
      ],
      tags: ['Python', 'GeoPandas', 'Econometría', 'D3/Web'],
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
        'Evaluación de calidad técnica de reportes de evaluación de impacto entregados al BID.',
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
        'Investigación sobre agresiones a periodistas y defensores de derechos humanos mediante web scraping y modelado estadístico.',
      tags: ['Web Scraping', 'Modelado Estadístico'],
    },
    {
      id: 'edu-diploma-dl',
      category: 'education',
      title: 'Diplomado en Deep Learning',
      organization: 'CIMAT Aguascalientes',
      start: '2019-03',
      end: '2019-07',
      description:
        'Especialización en redes neuronales profundas, visión computacional y procesamiento de texto.',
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
        'Investigación en economía de la salud con microdatos de encuestas demográficas y apoyo docente.',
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
        'Apoyo econométrico y sistematización de series históricas regionales.',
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
};

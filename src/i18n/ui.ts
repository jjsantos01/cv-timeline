import { TimelineDensity, UiLocale } from '../types/timeline';

export interface UiStrings {
  toolbar: {
    brand: string;
    vertical: string;
    verticalTitle: string;
    horizontal: string;
    horizontalTitle: string;
    densities: Record<TimelineDensity, string>;
    undoTitle: string;
    redoTitle: string;
    prompt: string;
    import: string;
    categories: string;
    event: string;
    saveJson: string;
    export: string;
    uiLanguageTitle: string;
  };
  statusBar: {
    formatMilestones: (count: number) => string;
    clickHint: string;
    cvLanguageLabel: string;
    addCvLanguageTitle: string;
    verticalDesc: string;
    verticalAsc: string;
    horizontalAsc: string;
    horizontalDesc: string;
    compressGaps: string;
  };
  dragOverlay: {
    title: string;
    subtitle: string;
  };
  toasts: {
    jsonSaved: string;
    timelineLoaded: (count: number) => string;
    jsonReadError: string;
    eventUpdated: string;
    eventAdded: string;
    eventDeleted: string;
    profileUpdated: string;
    exampleRestored: string;
    cvLanguageAdded: (langName: string) => string;
    cvLanguageRemoved: (langName: string) => string;
    htmlDownloaded: string;
    svgDownloaded: string;
    pdfDownloaded: string;
  };
  popover: {
    clickToEdit: string;
  };
  eventDrawer: {
    newTitle: string;
    editTitle: string;
    subtitle: string;
    editingTranslationNote: (langName: string, code: string) => string;
    categoryLabel: string;
    createCategoryOption: string;
    customCategoryPlaceholder: string;
    titleLabel: string;
    titlePlaceholder: string;
    organizationLabel: string;
    organizationPlaceholder: string;
    locationLabel: string;
    locationPlaceholder: string;
    startDateLabel: string;
    endDateLabel: string;
    ongoingLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    highlightsLabel: string;
    highlightsPlaceholder: string;
    tagsLabel: string;
    tagsPlaceholder: string;
    urlLabel: string;
    urlPlaceholder: string;
    months: ReadonlyArray<readonly [string, string]>;
    delete: string;
    confirmDelete: string;
    cancel: string;
    save: string;
    errors: {
      titleRequired: string;
      invalidStartYear: string;
      invalidEndYear: string;
      customCategoryRequired: string;
    };
  };
  profileModal: {
    title: string;
    subtitle: string;
    cvLanguagesSectionLabel: string;
    primaryBadge: string;
    addLanguageButton: string;
    addLanguagePlaceholder: string;
    addLanguageConfirm: string;
    removeLanguageTitle: string;
    editingLanguageHint: (langName: string, isBase: boolean) => string;
    nameLabel: string;
    headlineLabel: string;
    headlinePlaceholder: string;
    locationLabel: string;
    locationPlaceholder: string;
    summaryLabel: string;
    summaryPlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    linkedinLabel: string;
    linkedinPlaceholder: string;
    websiteLabel: string;
    websitePlaceholder: string;
    languagesLabel: string;
    languagesPlaceholder: string;
    baseLocaleLabel: string;
    resetExample: string;
    cancel: string;
    save: string;
  };
  categoryManager: {
    title: string;
    editingLangBadge: (langName: string) => string;
    moveUp: string;
    moveDown: string;
    hideLane: string;
    showLane: string;
    customColor: string;
    newPlaceholder: string;
    add: string;
  };
  importModal: {
    title: string;
    subtitle: string;
    dropzonePrimary: string;
    dropzoneSecondary: string;
    pasteLabel: string;
    readError: string;
    previewStats: (events: number, categories: number) => string;
    detectedLanguages: (langs: string) => string;
    warningsLabel: (count: number) => string;
    cancel: string;
    loadButton: string;
  };
  promptModal: {
    title: string;
    subtitle: string;
    promptLangLabel: string;
    copy: string;
    copied: string;
  };
  exportModal: {
    title: string;
    subtitle: string;
    cvLanguageLabel: string;
    htmlTitle: string;
    htmlDescriptionSingle: string;
    htmlDescriptionMulti: (count: number) => string;
    htmlButton: string;
    pdfTitle: string;
    pdfDescription: string;
    pdfGenerating: string;
    pdfButton: string;
    pdfContinuousTitle: string;
    pdfContinuousSubtitle: string;
    pdfStandardTitle: string;
    pdfStandardSubtitle: string;
    paperFormatLabel: string;
    paperLetter: string;
    paperA4: string;
    paperOrientationLabel: string;
    orientationAuto: string;
    orientationPortrait: string;
    orientationLandscape: string;
    includeDetailsTitle: string;
    includeDetailsContinuousHelp: string;
    includeDetailsStandardHelp: string;
    pdfErrorFallback: string;
    svgTitle: string;
    svgSubtitle: string;
    svgButton: string;
  };
  schemaErrors: {
    emptyJson: string;
    invalidJson: (msg: string) => string;
    rootMustBeObject: string;
    missingProfile: string;
    missingEvents: string;
    invalidStartWarning: (title: string, rawStart: string) => string;
    unrecognizedEndWarning: (title: string, rawEnd: string) => string;
    noValidEventsWarning: string;
    fontLoadError: (url: string, status: number) => string;
  };
}

export const UI_STRINGS: Record<UiLocale, UiStrings> = {
  es: {
    toolbar: {
      brand: 'CV Timeline',
      vertical: 'Vertical',
      verticalTitle: 'Vista Vertical',
      horizontal: 'Horizontal',
      horizontalTitle: 'Vista Horizontal',
      densities: {
        compact: 'Compacto',
        balanced: 'Equilibrado',
        spacious: 'Amplio',
      },
      undoTitle: 'Deshacer (Ctrl+Z)',
      redoTitle: 'Rehacer (Ctrl+Y)',
      prompt: 'Prompt',
      import: 'Importar',
      categories: 'Categorías',
      event: 'Evento',
      saveJson: 'Guardar JSON',
      export: 'Exportar',
      uiLanguageTitle: 'Idioma de la interfaz',
    },
    statusBar: {
      formatMilestones: (n) => (n === 1 ? 'hito' : 'hitos'),
      clickHint: 'Clic en el encabezado o en cualquier tarjeta para editar',
      cvLanguageLabel: 'CV:',
      addCvLanguageTitle: 'Gestionar o añadir idiomas del CV',
      verticalDesc: '↕ Reciente arriba',
      verticalAsc: '↕ Antiguo arriba',
      horizontalAsc: '↔ Cronológico',
      horizontalDesc: '↔ Reciente primero',
      compressGaps: 'Comprimir huecos',
    },
    dragOverlay: {
      title: 'Suelta tu archivo JSON aquí',
      subtitle: 'Esquema JSON v2 de CV Timeline',
    },
    toasts: {
      jsonSaved: 'JSON guardado.',
      timelineLoaded: (count) => `Timeline cargado (${count} ${count === 1 ? 'hito' : 'hitos'}).`,
      jsonReadError: 'No se pudo leer el JSON.',
      eventUpdated: 'Hito actualizado.',
      eventAdded: 'Hito añadido.',
      eventDeleted: 'Hito eliminado.',
      profileUpdated: 'Encabezado actualizado.',
      exampleRestored: 'Ejemplo restaurado.',
      cvLanguageAdded: (langName) => `Idioma añadido al CV: ${langName}.`,
      cvLanguageRemoved: (langName) => `Idioma eliminado del CV: ${langName}.`,
      htmlDownloaded: 'HTML interactivo descargado.',
      svgDownloaded: 'SVG vectorial descargado.',
      pdfDownloaded: 'PDF vectorizado descargado.',
    },
    popover: {
      clickToEdit: 'Clic para editar',
    },
    eventDrawer: {
      newTitle: 'Nuevo hito',
      editTitle: 'Editar hito',
      subtitle: 'Ajusta fechas, categoría o detalles del pop-up',
      editingTranslationNote: (langName, code) =>
        `Editando textos en ${langName} (${code.toUpperCase()}). Fechas, categoría y enlace se comparten en todos los idiomas.`,
      categoryLabel: 'Categoría',
      createCategoryOption: '+ Crear nueva categoría...',
      customCategoryPlaceholder: 'Ej. Premios, Docencia, Proyectos',
      titleLabel: 'Título / Puesto / Grado *',
      titlePlaceholder: 'Ej. Director of AI Innovation',
      organizationLabel: 'Organización',
      organizationPlaceholder: 'Empresa o universidad',
      locationLabel: 'Ubicación',
      locationPlaceholder: 'CDMX, Remoto...',
      startDateLabel: 'Fecha de inicio',
      endDateLabel: 'Fecha de fin',
      ongoingLabel: 'En curso / Presente',
      descriptionLabel: 'Descripción (visible en el pop-up)',
      descriptionPlaceholder: 'Resumen conciso de responsabilidades o impacto...',
      highlightsLabel: 'Logros clave (uno por línea, opcional)',
      highlightsPlaceholder: 'Lanzamiento de plataforma de analítica...',
      tagsLabel: 'Etiquetas / Tecnologías (separadas por coma, opcional)',
      tagsPlaceholder: 'Python, LLMs, SQL',
      urlLabel: 'Enlace (opcional)',
      urlPlaceholder: 'https://...',
      months: [
        ['01', 'Enero'],
        ['02', 'Febrero'],
        ['03', 'Marzo'],
        ['04', 'Abril'],
        ['05', 'Mayo'],
        ['06', 'Junio'],
        ['07', 'Julio'],
        ['08', 'Agosto'],
        ['09', 'Septiembre'],
        ['10', 'Octubre'],
        ['11', 'Noviembre'],
        ['12', 'Diciembre'],
      ],
      delete: 'Eliminar',
      confirmDelete: 'Confirmar borrado',
      cancel: 'Cancelar',
      save: 'Guardar',
      errors: {
        titleRequired: 'El título es obligatorio.',
        invalidStartYear: 'Ingresa un año de inicio válido (4 dígitos).',
        invalidEndYear: 'Ingresa un año de fin válido (4 dígitos).',
        customCategoryRequired: 'Escribe el nombre de la nueva categoría.',
      },
    },
    profileModal: {
      title: 'Encabezado e idiomas del CV',
      subtitle: 'Edita el perfil, enlaces de contacto y versiones por idioma del contenido',
      cvLanguagesSectionLabel: 'Idiomas del contenido del CV',
      primaryBadge: 'Base',
      addLanguageButton: 'Añadir idioma',
      addLanguagePlaceholder: 'Código ISO (ej. fr, de, pt)',
      addLanguageConfirm: 'Añadir',
      removeLanguageTitle: 'Eliminar esta traducción del CV',
      editingLanguageHint: (langName, isBase) =>
        isBase
          ? `Editando versión base (${langName}). Los enlaces se comparten en todos los idiomas.`
          : `Editando traducción en ${langName}. Los enlaces se comparten en todos los idiomas.`,
      nameLabel: 'Nombre / Título del Timeline',
      headlineLabel: 'Titular breve (opcional)',
      headlinePlaceholder: 'Ej. Científico de Datos · Profesor',
      locationLabel: 'Ubicación (opcional)',
      locationPlaceholder: 'Ciudad de México',
      summaryLabel: 'Descripción del perfil',
      summaryPlaceholder: 'Breve resumen profesional...',
      emailLabel: 'Email (opcional)',
      emailPlaceholder: 'nombre@correo.com',
      linkedinLabel: 'LinkedIn (opcional)',
      linkedinPlaceholder: 'linkedin.com/in/...',
      websiteLabel: 'Sitio web (opcional)',
      websitePlaceholder: 'https://...',
      languagesLabel: 'Idiomas del candidato (separados por coma, opcional)',
      languagesPlaceholder: 'Español (Nativo), Inglés (Profesional)',
      baseLocaleLabel: 'Idioma base del CV',
      resetExample: 'Restaurar ejemplo',
      cancel: 'Cancelar',
      save: 'Guardar',
    },
    categoryManager: {
      title: 'Categorías y carriles',
      editingLangBadge: (langName) => `Nombres en ${langName}`,
      moveUp: 'Mover arriba',
      moveDown: 'Mover abajo',
      hideLane: 'Ocultar carril',
      showLane: 'Mostrar carril',
      customColor: 'Color personalizado',
      newPlaceholder: 'Nueva categoría (ej. Publicaciones)',
      add: 'Añadir',
    },
    importModal: {
      title: 'Importar JSON del Timeline',
      subtitle: 'Sube o pega un JSON generado con el Prompt LLM (esquema v2, uno o varios idiomas)',
      dropzonePrimary: 'Arrastra un archivo .json aquí o haz clic para seleccionarlo',
      dropzoneSecondary:
        'Se cargará automáticamente si no tiene errores · o pega la respuesta del LLM abajo',
      pasteLabel: 'O pega el JSON aquí',
      readError: 'Error al leer el JSON.',
      previewStats: (events, categories) =>
        `${events} ${events === 1 ? 'hito' : 'hitos'} · ${categories} ${categories === 1 ? 'categoría' : 'categorías'}`,
      detectedLanguages: (langs) => `Idiomas del CV: ${langs}`,
      warningsLabel: (count) => `${count} ${count === 1 ? 'aviso' : 'avisos'}:`,
      cancel: 'Cancelar',
      loadButton: 'Cargar Timeline',
    },
    promptModal: {
      title: 'Prompt para generar el JSON desde tu CV',
      subtitle:
        '1. Copia este prompt → 2. Pégalo junto a tu CV / PDF de LinkedIn en cualquier LLM (te preguntará en qué idiomas generarlo) → 3. Importa el resultado aquí',
      promptLangLabel: 'Idioma del prompt:',
      copy: 'Copiar prompt',
      copied: 'Copiado',
    },
    exportModal: {
      title: 'Exportar Timeline',
      subtitle: 'Gráficos vectoriales nítidos generados directamente desde tus datos',
      cvLanguageLabel: 'Idioma del CV para exportar:',
      htmlTitle: 'HTML Autocontenido Interactivo',
      htmlDescriptionSingle:
        'Un solo archivo .html sin dependencias. Al pasar el cursor o hacer clic sobre cualquier tarjeta abre un pop-up estructurado con categoría, duración, fechas y descripción, además de filtros por categoría.',
      htmlDescriptionMulti: (count) =>
        `Un solo archivo .html sin dependencias que incluye los ${count} idiomas del CV con selector integrado, pop-ups interactivos y filtros por categoría.`,
      htmlButton: 'HTML',
      pdfTitle: 'PDF 100% Vectorizado',
      pdfDescription:
        'Texto seleccionable, tipografía editorial embebida y líneas nítidas a cualquier zoom.',
      pdfGenerating: 'Generando...',
      pdfButton: 'PDF',
      pdfContinuousTitle: 'Página única continua',
      pdfContinuousSubtitle: 'Sin cortes; tamaño exacto del lienzo',
      pdfStandardTitle: 'Carta / A4 (impresión)',
      pdfStandardSubtitle: 'Escalado limpio a hoja estándar',
      paperFormatLabel: 'Formato:',
      paperLetter: 'Carta (Letter)',
      paperA4: 'A4',
      paperOrientationLabel: 'Orientación:',
      orientationAuto: 'Automática',
      orientationPortrait: 'Vertical',
      orientationLandscape: 'Horizontal',
      includeDetailsTitle: 'Incluir secciones de detalle por categoría',
      includeDetailsContinuousHelp:
        'Fichas en una sola columna (ATS-friendly) debajo del timeline, con enlaces desde cada bloque',
      includeDetailsStandardHelp:
        'Páginas en una sola columna (ATS-friendly) con enlaces clicables desde cada bloque del timeline',
      pdfErrorFallback: 'Error al generar PDF.',
      svgTitle: 'SVG Vectorial',
      svgSubtitle: 'Para editar en Figma, Illustrator o Inkscape',
      svgButton: 'Descargar SVG',
    },
    schemaErrors: {
      emptyJson: 'El texto JSON está vacío.',
      invalidJson: (msg) => `JSON inválido: ${msg}`,
      rootMustBeObject: 'El JSON debe ser un objeto en la raíz.',
      missingProfile: 'Falta el objeto "profile" del esquema v2.',
      missingEvents: 'Falta el arreglo "events" del esquema v2.',
      invalidStartWarning: (title, rawStart) =>
        `Evento "${title}" omitido: fecha de inicio inválida (${rawStart}).`,
      unrecognizedEndWarning: (title, rawEnd) =>
        `Fecha de fin no reconocida en "${title}": "${rawEnd}".`,
      noValidEventsWarning: 'El documento no contiene eventos válidos.',
      fontLoadError: (url, status) => `No se pudo cargar la fuente tipográfica (${url}): ${status}`,
    },
  },
  en: {
    toolbar: {
      brand: 'CV Timeline',
      vertical: 'Vertical',
      verticalTitle: 'Vertical View',
      horizontal: 'Horizontal',
      horizontalTitle: 'Horizontal View',
      densities: {
        compact: 'Compact',
        balanced: 'Balanced',
        spacious: 'Spacious',
      },
      undoTitle: 'Undo (Ctrl+Z)',
      redoTitle: 'Redo (Ctrl+Y)',
      prompt: 'Prompt',
      import: 'Import',
      categories: 'Categories',
      event: 'Event',
      saveJson: 'Save JSON',
      export: 'Export',
      uiLanguageTitle: 'Interface language',
    },
    statusBar: {
      formatMilestones: (n) => (n === 1 ? 'item' : 'items'),
      clickHint: 'Click the header or any card to edit',
      cvLanguageLabel: 'CV:',
      addCvLanguageTitle: 'Manage or add CV languages',
      verticalDesc: '↕ Newest on top',
      verticalAsc: '↕ Oldest on top',
      horizontalAsc: '↔ Chronological',
      horizontalDesc: '↔ Newest first',
      compressGaps: 'Compress gaps',
    },
    dragOverlay: {
      title: 'Drop your JSON file here',
      subtitle: 'CV Timeline v2 JSON schema',
    },
    toasts: {
      jsonSaved: 'JSON saved.',
      timelineLoaded: (count) => `Timeline loaded (${count} ${count === 1 ? 'item' : 'items'}).`,
      jsonReadError: 'Could not read the JSON file.',
      eventUpdated: 'Item updated.',
      eventAdded: 'Item added.',
      eventDeleted: 'Item deleted.',
      profileUpdated: 'Header updated.',
      exampleRestored: 'Example restored.',
      cvLanguageAdded: (langName) => `Added CV language: ${langName}.`,
      cvLanguageRemoved: (langName) => `Removed CV language: ${langName}.`,
      htmlDownloaded: 'Interactive HTML downloaded.',
      svgDownloaded: 'Vector SVG downloaded.',
      pdfDownloaded: 'Vector PDF downloaded.',
    },
    popover: {
      clickToEdit: 'Click to edit',
    },
    eventDrawer: {
      newTitle: 'New item',
      editTitle: 'Edit item',
      subtitle: 'Adjust dates, category, or popover details',
      editingTranslationNote: (langName, code) =>
        `Editing text in ${langName} (${code.toUpperCase()}). Dates, category, and link apply across all languages.`,
      categoryLabel: 'Category',
      createCategoryOption: '+ Create new category...',
      customCategoryPlaceholder: 'e.g. Awards, Teaching, Projects',
      titleLabel: 'Title / Role / Degree *',
      titlePlaceholder: 'e.g. Director of AI Innovation',
      organizationLabel: 'Organization',
      organizationPlaceholder: 'Company or university',
      locationLabel: 'Location',
      locationPlaceholder: 'New York, Remote...',
      startDateLabel: 'Start date',
      endDateLabel: 'End date',
      ongoingLabel: 'Ongoing / Present',
      descriptionLabel: 'Description (shown in popover)',
      descriptionPlaceholder: 'Concise summary of focus or impact...',
      highlightsLabel: 'Key highlights (one per line, optional)',
      highlightsPlaceholder: 'Launched analytics platform...',
      tagsLabel: 'Tags / Technologies (comma-separated, optional)',
      tagsPlaceholder: 'Python, LLMs, SQL',
      urlLabel: 'Link (optional)',
      urlPlaceholder: 'https://...',
      months: [
        ['01', 'January'],
        ['02', 'February'],
        ['03', 'March'],
        ['04', 'April'],
        ['05', 'May'],
        ['06', 'June'],
        ['07', 'July'],
        ['08', 'August'],
        ['09', 'September'],
        ['10', 'October'],
        ['11', 'November'],
        ['12', 'December'],
      ],
      delete: 'Delete',
      confirmDelete: 'Confirm delete',
      cancel: 'Cancel',
      save: 'Save',
      errors: {
        titleRequired: 'Title is required.',
        invalidStartYear: 'Enter a valid 4-digit start year.',
        invalidEndYear: 'Enter a valid 4-digit end year.',
        customCategoryRequired: 'Enter a name for the new category.',
      },
    },
    profileModal: {
      title: 'Timeline Header & CV Languages',
      subtitle: 'Edit profile details, contact links, and localized versions of your CV',
      cvLanguagesSectionLabel: 'CV content languages',
      primaryBadge: 'Base',
      addLanguageButton: 'Add language',
      addLanguagePlaceholder: 'ISO code (e.g. fr, de, pt)',
      addLanguageConfirm: 'Add',
      removeLanguageTitle: 'Remove this CV translation',
      editingLanguageHint: (langName, isBase) =>
        isBase
          ? `Editing base version (${langName}). Contact links are shared across all languages.`
          : `Editing ${langName} translation. Contact links are shared across all languages.`,
      nameLabel: 'Name / Timeline Title',
      headlineLabel: 'Short headline (optional)',
      headlinePlaceholder: 'e.g. Data Scientist · Educator',
      locationLabel: 'Location (optional)',
      locationPlaceholder: 'Mexico City, Mexico',
      summaryLabel: 'Profile summary',
      summaryPlaceholder: 'Brief professional summary...',
      emailLabel: 'Email (optional)',
      emailPlaceholder: 'name@example.com',
      linkedinLabel: 'LinkedIn (optional)',
      linkedinPlaceholder: 'linkedin.com/in/...',
      websiteLabel: 'Website (optional)',
      websitePlaceholder: 'https://...',
      languagesLabel: 'Spoken languages (comma-separated, optional)',
      languagesPlaceholder: 'Spanish (Native), English (Professional)',
      baseLocaleLabel: 'Base CV language',
      resetExample: 'Restore example',
      cancel: 'Cancel',
      save: 'Save',
    },
    categoryManager: {
      title: 'Categories & Lanes',
      editingLangBadge: (langName) => `Labels in ${langName}`,
      moveUp: 'Move up',
      moveDown: 'Move down',
      hideLane: 'Hide lane',
      showLane: 'Show lane',
      customColor: 'Custom color',
      newPlaceholder: 'New category (e.g. Publications)',
      add: 'Add',
    },
    importModal: {
      title: 'Import Timeline JSON',
      subtitle: 'Upload or paste JSON generated with the LLM Prompt (v2 schema, single or multi-language)',
      dropzonePrimary: 'Drop a .json file here or click to browse',
      dropzoneSecondary: 'Auto-loads immediately when valid · or paste the LLM output below',
      pasteLabel: 'Or paste JSON here',
      readError: 'Error parsing JSON.',
      previewStats: (events, categories) =>
        `${events} ${events === 1 ? 'item' : 'items'} · ${categories} ${categories === 1 ? 'category' : 'categories'}`,
      detectedLanguages: (langs) => `CV languages: ${langs}`,
      warningsLabel: (count) => `${count} ${count === 1 ? 'warning' : 'warnings'}:`,
      cancel: 'Cancel',
      loadButton: 'Load Timeline',
    },
    promptModal: {
      title: 'Prompt to Generate JSON from Your CV',
      subtitle:
        '1. Copy this prompt → 2. Paste it with your CV / LinkedIn PDF into any LLM (it will ask which languages you want) → 3. Import the result here',
      promptLangLabel: 'Prompt language:',
      copy: 'Copy prompt',
      copied: 'Copied',
    },
    exportModal: {
      title: 'Export Timeline',
      subtitle: 'Crisp vector graphics generated directly from your structured data',
      cvLanguageLabel: 'CV language to export:',
      htmlTitle: 'Self-Contained Interactive HTML',
      htmlDescriptionSingle:
        'A single zero-dependency .html file. Hover or click any card for a structured popover with category, duration, dates, and description, plus category filters.',
      htmlDescriptionMulti: (count) =>
        `A single zero-dependency .html file bundling all ${count} CV languages with a built-in language switcher, interactive popovers, and category filters.`,
      htmlButton: 'HTML',
      pdfTitle: '100% Vectorized PDF',
      pdfDescription: 'Selectable text, embedded editorial typography, and sharp vectors at any zoom.',
      pdfGenerating: 'Generating...',
      pdfButton: 'PDF',
      pdfContinuousTitle: 'Continuous single page',
      pdfContinuousSubtitle: 'No page breaks; exact canvas dimensions',
      pdfStandardTitle: 'Letter / A4 (print)',
      pdfStandardSubtitle: 'Cleanly scaled to standard paper',
      paperFormatLabel: 'Paper size:',
      paperLetter: 'Letter',
      paperA4: 'A4',
      paperOrientationLabel: 'Orientation:',
      orientationAuto: 'Automatic',
      orientationPortrait: 'Portrait',
      orientationLandscape: 'Landscape',
      includeDetailsTitle: 'Include detailed sections by category',
      includeDetailsContinuousHelp:
        'Single-column ATS-friendly cards below the timeline, with jump links from every block',
      includeDetailsStandardHelp:
        'Single-column ATS-friendly detail pages with clickable jump links from every timeline block',
      pdfErrorFallback: 'Failed to generate PDF.',
      svgTitle: 'Vector SVG',
      svgSubtitle: 'Editable in Figma, Illustrator, or Inkscape',
      svgButton: 'Download SVG',
    },
    schemaErrors: {
      emptyJson: 'JSON input is empty.',
      invalidJson: (msg) => `Invalid JSON: ${msg}`,
      rootMustBeObject: 'JSON root must be an object.',
      missingProfile: 'Missing required "profile" object from schema v2.',
      missingEvents: 'Missing required "events" array from schema v2.',
      invalidStartWarning: (title, rawStart) =>
        `Skipped "${title}": invalid start date (${rawStart}).`,
      unrecognizedEndWarning: (title, rawEnd) =>
        `Unrecognized end date on "${title}": "${rawEnd}".`,
      noValidEventsWarning: 'Document contains no valid events.',
      fontLoadError: (url, status) => `Failed to load font (${url}): ${status}`,
    },
  },
};

export function getUiStrings(locale: UiLocale): UiStrings {
  return UI_STRINGS[locale] ?? UI_STRINGS.es;
}

export function detectDefaultUiLocale(): UiLocale {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('es')) return 'es';
    if (lang.startsWith('en')) return 'en';
  }
  return 'es';
}

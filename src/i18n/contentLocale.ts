import {
  CategoryConfig,
  ContentLocale,
  TimelineDocument,
  TimelineEvent,
  TimelineProfile,
} from '../types/timeline';

export interface ContentStrings {
  monthsShort: readonly string[];
  present: string;
  ongoing: string;
  languagesPrefix: string;
  careerDetails: string;
  continued: string;
  defaultTimelineTitle: string;
  defaultEventTitle: string;
  htmlHint: string;
  htmlCloseAria: string;
  htmlLanguageLabel: string;
  formatItemCount: (count: number) => string;
  formatCategoryCount: (count: number) => string;
  formatDuration: (years: number, months: number) => string;
}

export const COMMON_CV_LANGUAGES: ReadonlyArray<{ code: ContentLocale; nativeName: string }> = [
  { code: 'es', nativeName: 'Español' },
  { code: 'en', nativeName: 'English' },
  { code: 'fr', nativeName: 'Français' },
  { code: 'de', nativeName: 'Deutsch' },
  { code: 'pt', nativeName: 'Português' },
  { code: 'it', nativeName: 'Italiano' },
  { code: 'nl', nativeName: 'Nederlands' },
  { code: 'ca', nativeName: 'Català' },
];

const NATIVE_LANGUAGE_NAMES: Record<string, string> = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português',
  it: 'Italiano',
  nl: 'Nederlands',
  ca: 'Català',
  sv: 'Svenska',
  no: 'Norsk',
  da: 'Dansk',
  fi: 'Suomi',
  pl: 'Polski',
  cs: 'Čeština',
  tr: 'Türkçe',
  ro: 'Română',
  hu: 'Magyar',
  el: 'Ελληνικά',
  ru: 'Русский',
  uk: 'Українська',
  ja: '日本語',
  zh: '中文',
  ko: '한국어',
  ar: 'العربية',
};

const CONTENT_STRINGS_TABLE: Record<string, ContentStrings> = {
  es: {
    monthsShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    present: 'Presente',
    ongoing: 'En curso',
    languagesPrefix: 'Idiomas: ',
    careerDetails: 'Detalle de trayectoria',
    continued: '(continuación)',
    defaultTimelineTitle: 'Trayectoria Profesional',
    defaultEventTitle: 'Evento',
    htmlHint: 'Pasa el cursor sobre cualquier tarjeta para ver el detalle completo · Clic para fijar',
    htmlCloseAria: 'Cerrar',
    htmlLanguageLabel: 'Idioma',
    formatItemCount: (n) => `${n} ${n === 1 ? 'hito' : 'hitos'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'categoría' : 'categorías'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'año' : 'años'}`);
      if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mes' : 'meses'}`);
      return parts.join(' ') || '1 mes';
    },
  },
  en: {
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    present: 'Present',
    ongoing: 'Ongoing',
    languagesPrefix: 'Languages: ',
    careerDetails: 'Career Details',
    continued: '(continued)',
    defaultTimelineTitle: 'Professional Timeline',
    defaultEventTitle: 'Event',
    htmlHint: 'Hover any card for full details · Click to pin',
    htmlCloseAria: 'Close',
    htmlLanguageLabel: 'Language',
    formatItemCount: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'category' : 'categories'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'yr' : 'yrs'}`);
      if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mo' : 'mos'}`);
      return parts.join(' ') || '1 mo';
    },
  },
  fr: {
    monthsShort: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
    present: 'Présent',
    ongoing: 'En cours',
    languagesPrefix: 'Langues : ',
    careerDetails: 'Détails du parcours',
    continued: '(suite)',
    defaultTimelineTitle: 'Parcours Professionnel',
    defaultEventTitle: 'Étape',
    htmlHint: 'Survolez une carte pour les détails · Cliquez pour épingler',
    htmlCloseAria: 'Fermer',
    htmlLanguageLabel: 'Langue',
    formatItemCount: (n) => `${n} ${n === 1 ? 'élément' : 'éléments'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'catégorie' : 'catégories'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'an' : 'ans'}`);
      if (mos > 0) parts.push(`${mos} mois`);
      return parts.join(' ') || '1 mois';
    },
  },
  de: {
    monthsShort: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    present: 'Heute',
    ongoing: 'Laufend',
    languagesPrefix: 'Sprachen: ',
    careerDetails: 'Karrieredetails',
    continued: '(Fortsetzung)',
    defaultTimelineTitle: 'Beruflicher Werdegang',
    defaultEventTitle: 'Station',
    htmlHint: 'Über eine Karte fahren für Details · Klicken zum Fixieren',
    htmlCloseAria: 'Schließen',
    htmlLanguageLabel: 'Sprache',
    formatItemCount: (n) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'Kategorie' : 'Kategorien'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'J.' : 'J.'}`);
      if (mos > 0) parts.push(`${mos} Mon.`);
      return parts.join(' ') || '1 Mon.';
    },
  },
  pt: {
    monthsShort: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    present: 'Presente',
    ongoing: 'Em andamento',
    languagesPrefix: 'Idiomas: ',
    careerDetails: 'Detalhes da trajetória',
    continued: '(continuação)',
    defaultTimelineTitle: 'Trajetória Profissional',
    defaultEventTitle: 'Marco',
    htmlHint: 'Passe o cursor sobre um cartão para detalhes · Clique para fixar',
    htmlCloseAria: 'Fechar',
    htmlLanguageLabel: 'Idioma',
    formatItemCount: (n) => `${n} ${n === 1 ? 'marco' : 'marcos'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'categoria' : 'categorias'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'ano' : 'anos'}`);
      if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mês' : 'meses'}`);
      return parts.join(' ') || '1 mês';
    },
  },
  it: {
    monthsShort: ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'],
    present: 'Presente',
    ongoing: 'In corso',
    languagesPrefix: 'Lingue: ',
    careerDetails: 'Dettagli del percorso',
    continued: '(continua)',
    defaultTimelineTitle: 'Percorso Professionale',
    defaultEventTitle: 'Tappa',
    htmlHint: 'Passa il cursore su una scheda per i dettagli · Clicca per fissare',
    htmlCloseAria: 'Chiudi',
    htmlLanguageLabel: 'Lingua',
    formatItemCount: (n) => `${n} ${n === 1 ? 'voce' : 'voci'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'categoria' : 'categorie'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'anno' : 'anni'}`);
      if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mese' : 'mesi'}`);
      return parts.join(' ') || '1 mese';
    },
  },
  nl: {
    monthsShort: ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'],
    present: 'Heden',
    ongoing: 'Lopend',
    languagesPrefix: 'Talen: ',
    careerDetails: 'Loopbaandetails',
    continued: '(vervolg)',
    defaultTimelineTitle: 'Professioneel Overzicht',
    defaultEventTitle: 'Item',
    htmlHint: 'Beweeg over een kaart voor details · Klik om vast te zetten',
    htmlCloseAria: 'Sluiten',
    htmlLanguageLabel: 'Taal',
    formatItemCount: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'categorie' : 'categorieën'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} jr`);
      if (mos > 0) parts.push(`${mos} mnd`);
      return parts.join(' ') || '1 mnd';
    },
  },
  ca: {
    monthsShort: ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'],
    present: 'Actualitat',
    ongoing: 'En curs',
    languagesPrefix: 'Idiomes: ',
    careerDetails: 'Detall de la trajectòria',
    continued: '(continuació)',
    defaultTimelineTitle: 'Trajectòria Professional',
    defaultEventTitle: 'Fita',
    htmlHint: 'Passa el cursor sobre una targeta per als detalls · Clic per fixar',
    htmlCloseAria: 'Tancar',
    htmlLanguageLabel: 'Idioma',
    formatItemCount: (n) => `${n} ${n === 1 ? 'fita' : 'fites'}`,
    formatCategoryCount: (n) => `${n} ${n === 1 ? 'categoria' : 'categories'}`,
    formatDuration: (yrs, mos) => {
      const parts: string[] = [];
      if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'any' : 'anys'}`);
      if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mes' : 'mesos'}`);
      return parts.join(' ') || '1 mes';
    },
  },
};

const DEFAULT_CATEGORY_LABELS_BY_LOCALE: Record<string, Record<string, string>> = {
  experience: {
    es: 'Experiencia',
    en: 'Experience',
    fr: 'Expérience',
    de: 'Berufserfahrung',
    pt: 'Experiência',
    it: 'Esperienza',
    nl: 'Werkervaring',
    ca: 'Experiència',
  },
  education: {
    es: 'Educación',
    en: 'Education',
    fr: 'Formation',
    de: 'Ausbildung',
    pt: 'Educação',
    it: 'Istruzione',
    nl: 'Opleiding',
    ca: 'Educació',
  },
  fellowship: {
    es: 'Becas y Estancias',
    en: 'Fellowships',
    fr: 'Bourses et séjours',
    de: 'Stipendien',
    pt: 'Bolsas e Programas',
    it: 'Borse di studio',
    nl: 'Beurzen',
    ca: 'Beques i Estades',
  },
  fellowships: {
    es: 'Becas y Estancias',
    en: 'Fellowships',
    fr: 'Bourses et séjours',
    de: 'Stipendien',
    pt: 'Bolsas e Programas',
    it: 'Borse di studio',
    nl: 'Beurzen',
    ca: 'Beques i Estades',
  },
  scholarship: {
    es: 'Becas',
    en: 'Scholarships',
    fr: 'Bourses',
    de: 'Stipendien',
    pt: 'Bolsas',
    it: 'Borse di studio',
    nl: 'Studiebeurzen',
    ca: 'Beques',
  },
  scholarships: {
    es: 'Becas',
    en: 'Scholarships',
    fr: 'Bourses',
    de: 'Stipendien',
    pt: 'Bolsas',
    it: 'Borse di studio',
    nl: 'Studiebeurzen',
    ca: 'Beques',
  },
  research: {
    es: 'Investigación',
    en: 'Research',
    fr: 'Recherche',
    de: 'Forschung',
    pt: 'Pesquisa',
    it: 'Ricerca',
    nl: 'Onderzoek',
    ca: 'Recerca',
  },
  projects: {
    es: 'Proyectos',
    en: 'Projects',
    fr: 'Projets',
    de: 'Projekte',
    pt: 'Projetos',
    it: 'Progetti',
    nl: 'Projecten',
    ca: 'Projectes',
  },
  awards: {
    es: 'Premios',
    en: 'Awards',
    fr: 'Distinctions',
    de: 'Auszeichnungen',
    pt: 'Prêmios',
    it: 'Premi',
    nl: 'Prijzen',
    ca: 'Premis',
  },
  teaching: {
    es: 'Docencia',
    en: 'Teaching',
    fr: 'Enseignement',
    de: 'Lehre',
    pt: 'Docência',
    it: 'Didattica',
    nl: 'Onderwijs',
    ca: 'Docència',
  },
  publications: {
    es: 'Publicaciones',
    en: 'Publications',
    fr: 'Publications',
    de: 'Publikationen',
    pt: 'Publicações',
    it: 'Pubblicazioni',
    nl: 'Publicaties',
    ca: 'Publicacions',
  },
  volunteering: {
    es: 'Voluntariado',
    en: 'Volunteering',
    fr: 'Bénévolat',
    de: 'Ehrenamt',
    pt: 'Voluntariado',
    it: 'Volontariato',
    nl: 'Vrijwilligerswerk',
    ca: 'Voluntariat',
  },
};

/**
 * Normalizes a BCP-47 / ISO 639-1 language tag (e.g., "en-US", "ES", "fr_CA")
 * into a canonical lowercase primary language subtag (e.g., "en", "es", "fr").
 */
export function normalizeLocaleCode(raw: unknown): ContentLocale | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return undefined;
  const primary = trimmed.split(/[-_\s]+/)[0];
  if (!/^[a-z]{2,3}$/.test(primary)) return undefined;
  return primary;
}

export function getLanguageNativeName(code: ContentLocale): string {
  const norm = normalizeLocaleCode(code) ?? code.toLowerCase();
  if (NATIVE_LANGUAGE_NAMES[norm]) return NATIVE_LANGUAGE_NAMES[norm];

  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const display = new Intl.DisplayNames([norm], { type: 'language' }).of(norm);
      if (display && display.toLowerCase() !== norm) {
        return display.charAt(0).toUpperCase() + display.slice(1);
      }
    }
  } catch {
    // Fallback to uppercase code
  }

  return norm.toUpperCase();
}

function buildIntlShortMonths(locale: ContentLocale): string[] {
  try {
    const fmt = new Intl.DateTimeFormat(locale, { month: 'short' });
    return Array.from({ length: 12 }, (_, idx) => {
      const raw = fmt.format(new Date(2024, idx, 15)).replace(/\.$/, '');
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    });
  } catch {
    return [...CONTENT_STRINGS_TABLE.en.monthsShort];
  }
}

const intlContentCache = new Map<string, ContentStrings>();

export function getContentStrings(locale: ContentLocale): ContentStrings {
  const norm = normalizeLocaleCode(locale) ?? 'en';
  if (CONTENT_STRINGS_TABLE[norm]) {
    return CONTENT_STRINGS_TABLE[norm];
  }

  const cached = intlContentCache.get(norm);
  if (cached) return cached;

  const fallback: ContentStrings = {
    ...CONTENT_STRINGS_TABLE.en,
    monthsShort: buildIntlShortMonths(norm),
  };
  intlContentCache.set(norm, fallback);
  return fallback;
}

function toTitleCase(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getDefaultCategoryLabelForLocale(id: string, locale: ContentLocale): string {
  const normLocale = normalizeLocaleCode(locale) ?? 'en';
  const key = id.toLowerCase().trim();
  const known = DEFAULT_CATEGORY_LABELS_BY_LOCALE[key];
  if (known) {
    return known[normLocale] ?? known.en;
  }
  return toTitleCase(id) || (normLocale === 'es' ? 'Otros' : 'Other');
}

/**
 * Returns the ordered, deduplicated list of available content languages in a document,
 * always starting with the document's base `locale`.
 */
export function getAvailableLanguages(doc: TimelineDocument): ContentLocale[] {
  const base = normalizeLocaleCode(doc.locale) ?? 'es';
  const list: ContentLocale[] = [base];
  if (doc.translations) {
    for (const key of Object.keys(doc.translations)) {
      const norm = normalizeLocaleCode(key);
      if (norm && !list.includes(norm)) {
        list.push(norm);
      }
    }
  }
  return list;
}

/**
 * Resolves a canonical TimelineDocument into a single-language TimelineDocument view
 * for `targetLocale` by overlaying `doc.translations[targetLocale]` over the base fields,
 * cleanly falling back field-by-field to the base language for any omitted translation.
 */
export function resolveDocumentForLanguage(
  doc: TimelineDocument,
  targetLocale?: ContentLocale
): TimelineDocument {
  const baseLocale = normalizeLocaleCode(doc.locale) ?? 'es';
  const requested = normalizeLocaleCode(targetLocale) ?? baseLocale;

  if (requested === baseLocale || !doc.translations?.[requested]) {
    return {
      schema_version: '2.0',
      locale: baseLocale,
      profile: doc.profile,
      categories: doc.categories,
      events: doc.events,
    };
  }

  const trans = doc.translations[requested];
  const profileTrans = trans.profile;

  const resolvedProfile: TimelineProfile = {
    ...doc.profile,
    name: profileTrans?.name?.trim() || doc.profile.name,
    headline: profileTrans?.headline !== undefined ? profileTrans.headline : doc.profile.headline,
    summary: profileTrans?.summary !== undefined ? profileTrans.summary : doc.profile.summary,
    location: profileTrans?.location !== undefined ? profileTrans.location : doc.profile.location,
    languages:
      profileTrans?.languages && profileTrans.languages.length > 0
        ? profileTrans.languages
        : doc.profile.languages,
  };

  const catTrans = trans.categories ?? {};
  const resolvedCategories: CategoryConfig[] = doc.categories.map((cat) => ({
    ...cat,
    label: catTrans[cat.id]?.trim() || cat.label,
  }));

  const eventTransMap = trans.events ?? {};
  const resolvedEvents: TimelineEvent[] = doc.events.map((ev) => {
    const et = eventTransMap[ev.id];
    if (!et) return ev;
    return {
      ...ev,
      title: et.title?.trim() || ev.title,
      organization: et.organization !== undefined ? et.organization : ev.organization,
      location: et.location !== undefined ? et.location : ev.location,
      description: et.description !== undefined ? et.description : ev.description,
      highlights: et.highlights !== undefined ? et.highlights : ev.highlights,
      tags: et.tags !== undefined ? et.tags : ev.tags,
    };
  });

  return {
    schema_version: '2.0',
    locale: requested,
    profile: resolvedProfile,
    categories: resolvedCategories,
    events: resolvedEvents,
  };
}

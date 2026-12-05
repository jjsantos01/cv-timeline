import {
  CategoryConfig,
  ContentLocale,
  DocumentTranslation,
  EventTranslation,
  ProfileLanguage,
  ProfileLinks,
  ProfileTranslation,
  TimelineDocument,
  TimelineEvent,
  UiLocale,
} from '../types/timeline';
import { normalizeHex, pickEditorialColor } from '../theme/editorial';
import {
  getContentStrings,
  getDefaultCategoryLabelForLocale,
  normalizeLocaleCode,
} from '../i18n/contentLocale';
import { getUiStrings } from '../i18n/ui';

const CURRENT_DATE_ALIASES = new Set([
  'current',
  'present',
  'presente',
  'actual',
  'actualidad',
  'hoy',
  'now',
  'ongoing',
  'to date',
  'présent',
  'heute',
  'heden',
]);

const DEFAULT_CATEGORY_ORDER: Record<string, number> = {
  experience: 0,
  education: 1,
  fellowship: 2,
  fellowships: 2,
  scholarship: 2,
  scholarships: 2,
  research: 3,
  teaching: 4,
  projects: 5,
  awards: 6,
};

export function getDefaultCategoryLabel(id: string, locale: ContentLocale): string {
  return getDefaultCategoryLabelForLocale(id, locale);
}

export function normalizeCategoryId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'other';
}

export function normalizeDateToken(
  raw: unknown,
  boundary: 'start' | 'end' = 'start'
): string | undefined {
  if (raw === null || raw === undefined) return undefined;
  const s = String(raw).trim();
  if (!s) return undefined;
  if (CURRENT_DATE_ALIASES.has(s.toLowerCase())) return 'present';
  if (/^\d{4}$/.test(s)) {
    return `${s}-${boundary === 'start' ? '01' : '12'}`;
  }
  const ym = s.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (ym) {
    const year = ym[1];
    const month = Math.min(12, Math.max(1, parseInt(ym[2], 10)));
    return `${year}-${String(month).padStart(2, '0')}`;
  }
  return undefined;
}

function normalizeUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

function normalizeProfileLinks(rawLinks: unknown): ProfileLinks | undefined {
  if (!rawLinks || typeof rawLinks !== 'object' || Array.isArray(rawLinks)) return undefined;
  const r = rawLinks as Record<string, unknown>;
  const email = typeof r.email === 'string' && r.email.trim() ? r.email.trim() : undefined;
  const linkedin = normalizeUrl(r.linkedin);
  const website = normalizeUrl(r.website);
  if (!email && !linkedin && !website) return undefined;
  return { email, linkedin, website };
}

function normalizeLanguages(rawLangs: unknown): ProfileLanguage[] | undefined {
  if (!Array.isArray(rawLangs)) return undefined;
  const out: ProfileLanguage[] = [];
  for (const item of rawLangs) {
    if (typeof item === 'string') {
      const m = item.trim().match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
      if (m && m[1].trim()) {
        out.push({ name: m[1].trim(), level: m[2]?.trim() || undefined });
      }
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim() : '';
      const level = typeof obj.level === 'string' && obj.level.trim() ? obj.level.trim() : undefined;
      if (name) out.push({ name, level });
    }
  }
  return out.length > 0 ? out : undefined;
}

function normalizeTags(rawTags: unknown): string[] | undefined {
  if (!Array.isArray(rawTags)) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawTags) {
    const t = String(item ?? '').trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length >= 8) break;
  }
  return out.length > 0 ? out : undefined;
}

function normalizeHighlights(rawHighlights: unknown): string[] | undefined {
  if (!Array.isArray(rawHighlights)) return undefined;
  const list = rawHighlights.map((h) => String(h ?? '').trim()).filter(Boolean);
  return list.length > 0 ? list : undefined;
}

function normalizeTrimmedString(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed || undefined;
}

function detectLocale(
  rawLocale: unknown,
  events: Array<{ description?: string; title?: string }>
): ContentLocale {
  const explicit = normalizeLocaleCode(rawLocale);
  if (explicit) return explicit;

  const sample = events
    .slice(0, 6)
    .map((e) => `${e.title ?? ''} ${e.description ?? ''}`)
    .join(' ')
    .toLowerCase();
  if (/[áéíóúñ]|profesor|escritor|lidero|desarrollo|educación/.test(sample)) {
    return 'es';
  }
  return 'es';
}

function normalizeProfileTranslation(raw: unknown): ProfileTranslation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const p = raw as Record<string, unknown>;
  const out: ProfileTranslation = {};
  const name = normalizeTrimmedString(p.name);
  const headline = normalizeTrimmedString(p.headline);
  const summary = normalizeTrimmedString(p.summary);
  const location = normalizeTrimmedString(p.location);
  const languages = normalizeLanguages(p.languages);

  if (name) out.name = name;
  if (headline) out.headline = headline;
  if (summary) out.summary = summary;
  if (location) out.location = location;
  if (languages) out.languages = languages;

  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeCategoryTranslations(raw: unknown): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const id = normalizeCategoryId(String(obj.id ?? ''));
      const label = normalizeTrimmedString(obj.label);
      if (id && label) out[id] = label;
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const id = normalizeCategoryId(k);
      const label = normalizeTrimmedString(v);
      if (id && label) out[id] = label;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeSingleEventTranslation(raw: unknown): EventTranslation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const ev = raw as Record<string, unknown>;
  const out: EventTranslation = {};

  const title = normalizeTrimmedString(ev.title);
  const organization = normalizeTrimmedString(ev.organization);
  const location = normalizeTrimmedString(ev.location);
  const description = normalizeTrimmedString(ev.description);
  const highlights = normalizeHighlights(ev.highlights);
  const tags = normalizeTags(ev.tags);

  if (title) out.title = title;
  if (organization) out.organization = organization;
  if (location) out.location = location;
  if (description) out.description = description;
  if (highlights) out.highlights = highlights;
  if (tags) out.tags = tags;

  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeEventTranslations(
  raw: unknown,
  validEventIds: Set<string>
): Record<string, EventTranslation> | undefined {
  const out: Record<string, EventTranslation> = {};

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const id = normalizeTrimmedString(obj.id);
      if (!id || !validEventIds.has(id)) continue;
      const normalized = normalizeSingleEventTranslation(obj);
      if (normalized) out[id] = normalized;
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const id = k.trim();
      if (!id || !validEventIds.has(id)) continue;
      const normalized = normalizeSingleEventTranslation(v);
      if (normalized) out[id] = normalized;
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeTranslations(
  rawTranslations: unknown,
  baseLocale: ContentLocale,
  validEventIds: Set<string>
): Record<ContentLocale, DocumentTranslation> | undefined {
  if (!rawTranslations || typeof rawTranslations !== 'object' || Array.isArray(rawTranslations)) {
    return undefined;
  }

  const out: Record<ContentLocale, DocumentTranslation> = {};

  for (const [rawLang, rawBlock] of Object.entries(rawTranslations as Record<string, unknown>)) {
    const lang = normalizeLocaleCode(rawLang);
    if (!lang || lang === baseLocale) continue;
    if (!rawBlock || typeof rawBlock !== 'object' || Array.isArray(rawBlock)) continue;

    const block = rawBlock as Record<string, unknown>;
    const entry: DocumentTranslation = {};

    const profile = normalizeProfileTranslation(block.profile);
    const categories = normalizeCategoryTranslations(block.categories);
    const events = normalizeEventTranslations(block.events, validEventIds);

    if (profile) entry.profile = profile;
    if (categories) entry.categories = categories;
    if (events) entry.events = events;

    out[lang] = entry;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export interface NormalizeResult {
  document: TimelineDocument;
  warnings: string[];
}

export function normalizeDocument(
  rawInput: unknown,
  uiLocale: UiLocale = 'es'
): NormalizeResult {
  const errStrings = getUiStrings(uiLocale).schemaErrors;

  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new Error(errStrings.rootMustBeObject);
  }

  const raw = rawInput as Record<string, unknown>;
  if (!raw.profile || typeof raw.profile !== 'object' || Array.isArray(raw.profile)) {
    throw new Error(errStrings.missingProfile);
  }
  if (!Array.isArray(raw.events)) {
    throw new Error(errStrings.missingEvents);
  }

  const warnings: string[] = [];
  const events: TimelineEvent[] = [];

  const tentativeLocale = normalizeLocaleCode(raw.locale) ?? 'es';
  const tentativeContentStrings = getContentStrings(tentativeLocale);

  raw.events.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const ev = item as Record<string, unknown>;
    const rawCat = String(ev.category ?? 'experience');
    const category = normalizeCategoryId(rawCat);
    const title = String(ev.title ?? '').trim() || `${tentativeContentStrings.defaultEventTitle} ${idx + 1}`;
    const organization = typeof ev.organization === 'string' ? ev.organization.trim() : '';
    const location = typeof ev.location === 'string' ? ev.location.trim() : undefined;

    const start = normalizeDateToken(ev.start, 'start');
    if (!start || start === 'present') {
      warnings.push(errStrings.invalidStartWarning(title, String(ev.start ?? '')));
      return;
    }

    const end = normalizeDateToken(ev.end, 'end');
    if (!end && ev.end !== null && ev.end !== undefined && String(ev.end).trim() !== '') {
      warnings.push(errStrings.unrecognizedEndWarning(title, String(ev.end)));
    }

    const description = normalizeTrimmedString(ev.description);
    const highlights = normalizeHighlights(ev.highlights);
    const tags = normalizeTags(ev.tags);
    const url = normalizeTrimmedString(ev.url);

    events.push({
      id: typeof ev.id === 'string' && ev.id.trim() ? ev.id.trim() : `evt-${idx + 1}`,
      category,
      title,
      organization: organization || undefined,
      location: location || undefined,
      start,
      end: end ?? null,
      description,
      highlights,
      tags,
      url,
    });
  });

  if (events.length === 0) {
    warnings.push(errStrings.noValidEventsWarning);
  }

  const locale: ContentLocale = detectLocale(raw.locale, events);
  const contentStrings = getContentStrings(locale);
  const prof = raw.profile as Record<string, unknown>;

  const profileName =
    normalizeTrimmedString(prof.name) || contentStrings.defaultTimelineTitle;
  const profileHeadline = normalizeTrimmedString(prof.headline);
  const profileSummary = normalizeTrimmedString(prof.summary);
  const profileLocation = normalizeTrimmedString(prof.location);
  const profileLinks = normalizeProfileLinks(prof.links);
  const profileLanguages = normalizeLanguages(prof.languages);

  const categoryMap = new Map<string, CategoryConfig>();
  const usedColors = new Set<string>();

  if (Array.isArray(raw.categories)) {
    raw.categories.forEach((catRaw, idx) => {
      if (!catRaw || typeof catRaw !== 'object') return;
      const c = catRaw as Record<string, unknown>;
      const id = normalizeCategoryId(String(c.id ?? c.label ?? `cat-${idx + 1}`));
      const color =
        typeof c.color === 'string' && /^#?[0-9a-fA-F]{3,6}$/.test(c.color.trim())
          ? normalizeHex(c.color)
          : pickEditorialColor(id, usedColors);
      usedColors.add(color.toUpperCase());
      categoryMap.set(id, {
        id,
        label:
          typeof c.label === 'string' && c.label.trim()
            ? c.label.trim()
            : getDefaultCategoryLabel(id, locale),
        color,
        visible: typeof c.visible === 'boolean' ? c.visible : true,
        order: typeof c.order === 'number' ? c.order : idx,
      });
    });
  }

  for (const ev of events) {
    if (!categoryMap.has(ev.category)) {
      const color = pickEditorialColor(ev.category, usedColors);
      usedColors.add(color.toUpperCase());
      const defaultOrder = DEFAULT_CATEGORY_ORDER[ev.category] ?? 10 + categoryMap.size;
      categoryMap.set(ev.category, {
        id: ev.category,
        label: getDefaultCategoryLabel(ev.category, locale),
        color,
        visible: true,
        order: defaultOrder,
      });
    }
  }

  const categories = Array.from(categoryMap.values())
    .sort((a, b) => a.order - b.order)
    .map((c, idx) => ({ ...c, order: idx }));

  const validEventIds = new Set(events.map((e) => e.id));
  const translations = normalizeTranslations(raw.translations, locale, validEventIds);

  const document: TimelineDocument = {
    schema_version: '2.0',
    locale,
    profile: {
      name: profileName,
      headline: profileHeadline,
      summary: profileSummary,
      location: profileLocation,
      links: profileLinks,
      languages: profileLanguages,
    },
    categories,
    events,
    ...(translations ? { translations } : {}),
  };

  return { document, warnings };
}

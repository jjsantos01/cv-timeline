import {
  CategoryConfig,
  ProfileLanguage,
  ProfileLinks,
  TimelineDocument,
  TimelineEvent,
  TimelineLocale,
} from '../types/timeline';
import { normalizeHex, pickEditorialColor } from '../theme/editorial';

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
]);

const DEFAULT_CATEGORY_LABELS: Record<string, { es: string; en: string }> = {
  experience: { es: 'Experiencia', en: 'Experience' },
  education: { es: 'Educación', en: 'Education' },
  fellowship: { es: 'Becas y Estancias', en: 'Fellowships' },
  fellowships: { es: 'Becas y Estancias', en: 'Fellowships' },
  scholarship: { es: 'Becas', en: 'Scholarships' },
  scholarships: { es: 'Becas', en: 'Scholarships' },
  research: { es: 'Investigación', en: 'Research' },
  projects: { es: 'Proyectos', en: 'Projects' },
  awards: { es: 'Premios', en: 'Awards' },
  teaching: { es: 'Docencia', en: 'Teaching' },
  publications: { es: 'Publicaciones', en: 'Publications' },
  volunteering: { es: 'Voluntariado', en: 'Volunteering' },
};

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

function toTitleCase(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getDefaultCategoryLabel(id: string, locale: TimelineLocale): string {
  const key = id.toLowerCase().trim();
  const known = DEFAULT_CATEGORY_LABELS[key];
  if (known) return known[locale];
  return toTitleCase(id) || (locale === 'es' ? 'Otros' : 'Other');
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

function detectLocale(
  rawLocale: unknown,
  events: Array<{ description?: string; title?: string }>
): TimelineLocale {
  if (typeof rawLocale === 'string') {
    if (rawLocale.toLowerCase().startsWith('es')) return 'es';
    if (rawLocale.toLowerCase().startsWith('en')) return 'en';
  }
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

export interface NormalizeResult {
  document: TimelineDocument;
  warnings: string[];
}

export function normalizeDocument(rawInput: unknown): NormalizeResult {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new Error('El JSON debe ser un objeto en la raíz.');
  }

  const raw = rawInput as Record<string, unknown>;
  if (!raw.profile || typeof raw.profile !== 'object' || Array.isArray(raw.profile)) {
    throw new Error('Falta el objeto "profile" del esquema v2.');
  }
  if (!Array.isArray(raw.events)) {
    throw new Error('Falta el arreglo "events" del esquema v2.');
  }

  const warnings: string[] = [];
  const events: TimelineEvent[] = [];

  raw.events.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const ev = item as Record<string, unknown>;
    const rawCat = String(ev.category ?? 'experience');
    const category = normalizeCategoryId(rawCat);
    const title = String(ev.title ?? '').trim() || `Evento ${idx + 1}`;
    const organization = typeof ev.organization === 'string' ? ev.organization.trim() : '';
    const location = typeof ev.location === 'string' ? ev.location.trim() : undefined;

    const start = normalizeDateToken(ev.start, 'start');
    if (!start || start === 'present') {
      warnings.push(`Evento "${title}" omitido: fecha de inicio inválida (${String(ev.start ?? '')}).`);
      return;
    }

    const end = normalizeDateToken(ev.end, 'end');
    if (!end && ev.end !== null && ev.end !== undefined && String(ev.end).trim() !== '') {
      warnings.push(`Fecha de fin no reconocida en "${title}": "${String(ev.end)}".`);
    }

    const description = typeof ev.description === 'string' ? ev.description.trim() : undefined;
    const highlights = Array.isArray(ev.highlights)
      ? ev.highlights.map((h) => String(h).trim()).filter(Boolean)
      : undefined;
    const tags = normalizeTags(ev.tags);
    const url = typeof ev.url === 'string' && ev.url.trim() ? ev.url.trim() : undefined;

    events.push({
      id: typeof ev.id === 'string' && ev.id.trim() ? ev.id.trim() : `evt-${idx + 1}`,
      category,
      title,
      organization: organization || undefined,
      location: location || undefined,
      start,
      end: end ?? null,
      description: description || undefined,
      highlights: highlights && highlights.length > 0 ? highlights : undefined,
      tags,
      url,
    });
  });

  if (events.length === 0) {
    warnings.push('El documento no contiene eventos válidos.');
  }

  const locale: TimelineLocale = detectLocale(raw.locale, events);
  const prof = raw.profile as Record<string, unknown>;

  const profileName =
    (typeof prof.name === 'string' ? prof.name.trim() : '') ||
    (locale === 'es' ? 'Trayectoria Profesional' : 'Professional Timeline');
  const profileHeadline =
    typeof prof.headline === 'string' && prof.headline.trim() ? prof.headline.trim() : undefined;
  const profileSummary =
    typeof prof.summary === 'string' && prof.summary.trim() ? prof.summary.trim() : undefined;
  const profileLocation =
    typeof prof.location === 'string' && prof.location.trim() ? prof.location.trim() : undefined;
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

  return {
    document: {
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
    },
    warnings,
  };
}

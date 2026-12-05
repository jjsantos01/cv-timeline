import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CategoryConfig,
  ContentLocale,
  DocumentTranslation,
  EventTranslation,
  ProfileTranslation,
  TimelineDocument,
  TimelineEvent,
  TimelineOrientation,
  TimelineProfile,
  TimelineSettings,
  UiLocale,
} from '../types/timeline';
import { DEFAULT_TIMELINE_DOCUMENT } from '../data/defaultTimeline';
import { pickEditorialColor } from '../theme/editorial';
import { normalizeCategoryId } from '../schema/migrate';
import {
  getAvailableLanguages,
  getDefaultCategoryLabelForLocale,
  normalizeLocaleCode,
  resolveDocumentForLanguage,
} from '../i18n/contentLocale';
import { detectDefaultUiLocale } from '../i18n/ui';

const STORAGE_DOC_KEY = 'cv-timeline-v2:document';
const STORAGE_SETTINGS_KEY = 'cv-timeline-v2:settings';
const STORAGE_ACTIVE_LOCALE_KEY = 'cv-timeline-v2:active-locale';
const MAX_HISTORY = 40;

function getDefaultSettings(): TimelineSettings {
  return {
    orientation: 'vertical',
    density: 'balanced',
    sortDirection: 'desc',
    compressGaps: true,
    uiLocale: detectDefaultUiLocale(),
  };
}

function loadInitialDocument(): TimelineDocument {
  try {
    const raw = localStorage.getItem(STORAGE_DOC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TimelineDocument;
      if (parsed && parsed.schema_version === '2.0' && Array.isArray(parsed.events)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return DEFAULT_TIMELINE_DOCUMENT;
}

function loadInitialSettings(): TimelineSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TimelineSettings>;
      return {
        ...defaults,
        ...parsed,
        uiLocale: parsed.uiLocale === 'en' || parsed.uiLocale === 'es' ? parsed.uiLocale : defaults.uiLocale,
      };
    }
  } catch {
    // Ignore
  }
  return defaults;
}

function loadInitialActiveLocale(doc: TimelineDocument, uiLocale: UiLocale): ContentLocale {
  const available = getAvailableLanguages(doc);
  try {
    const saved = localStorage.getItem(STORAGE_ACTIVE_LOCALE_KEY);
    const norm = normalizeLocaleCode(saved);
    if (norm && available.includes(norm)) {
      return norm;
    }
  } catch {
    // Ignore
  }
  if (available.includes(uiLocale)) return uiLocale;
  return available[0];
}

function buildEventTranslationFields(event: TimelineEvent): EventTranslation {
  const et: EventTranslation = {
    title: event.title,
  };
  if (event.organization) et.organization = event.organization;
  if (event.location) et.location = event.location;
  if (event.description) et.description = event.description;
  if (event.highlights && event.highlights.length > 0) et.highlights = event.highlights;
  if (event.tags && event.tags.length > 0) et.tags = event.tags;
  return et;
}

function buildProfileTranslationFields(
  profile: TimelineProfile,
  baseProfile: TimelineProfile
): ProfileTranslation {
  const pt: ProfileTranslation = {};
  if (profile.name && profile.name !== baseProfile.name) {
    pt.name = profile.name;
  }
  if (profile.headline !== undefined) pt.headline = profile.headline;
  if (profile.summary !== undefined) pt.summary = profile.summary;
  if (profile.location !== undefined) pt.location = profile.location;
  if (profile.languages && profile.languages.length > 0) pt.languages = profile.languages;
  return pt;
}

export function useTimelineState() {
  const [settings, setSettings] = useState<TimelineSettings>(loadInitialSettings);
  const [doc, setDoc] = useState<TimelineDocument>(loadInitialDocument);
  const [activeContentLocaleRaw, setActiveContentLocaleRaw] = useState<ContentLocale>(() =>
    loadInitialActiveLocale(doc, settings.uiLocale ?? 'es')
  );
  const [past, setPast] = useState<TimelineDocument[]>([]);
  const [future, setFuture] = useState<TimelineDocument[]>([]);

  const uiLocale: UiLocale = settings.uiLocale ?? 'es';
  const availableLanguages = useMemo(() => getAvailableLanguages(doc), [doc]);
  const activeContentLocale = useMemo(
    () =>
      availableLanguages.includes(activeContentLocaleRaw)
        ? activeContentLocaleRaw
        : availableLanguages[0],
    [availableLanguages, activeContentLocaleRaw]
  );

  const resolvedDoc = useMemo(
    () => resolveDocumentForLanguage(doc, activeContentLocale),
    [doc, activeContentLocale]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOC_KEY, JSON.stringify(doc));
    } catch {
      // Ignore quota errors
    }
  }, [doc]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_LOCALE_KEY, activeContentLocale);
    } catch {
      // Ignore
    }
  }, [activeContentLocale]);

  const commitDoc = useCallback((updater: (prev: TimelineDocument) => TimelineDocument) => {
    setDoc((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setDoc((cur) => {
        setFuture((f) => [cur, ...f]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setDoc((cur) => {
        setPast((p) => [...p, cur]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  const setOrientation = useCallback((orientation: TimelineOrientation) => {
    setSettings((prev) => ({
      ...prev,
      orientation,
      // Natural reading order per orientation
      sortDirection: orientation === 'horizontal' ? 'asc' : 'desc',
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<TimelineSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setUiLocale = useCallback((nextUiLocale: UiLocale) => {
    setSettings((prev) => ({ ...prev, uiLocale: nextUiLocale }));
  }, []);

  const setActiveContentLocale = useCallback(
    (nextLang: ContentLocale) => {
      const norm = normalizeLocaleCode(nextLang);
      if (norm && availableLanguages.includes(norm)) {
        setActiveContentLocaleRaw(norm);
      }
    },
    [availableLanguages]
  );

  const replaceDocument = useCallback(
    (nextDoc: TimelineDocument) => {
      commitDoc(() => nextDoc);
      const nextBase = normalizeLocaleCode(nextDoc.locale) ?? 'es';
      setActiveContentLocaleRaw(nextBase);
    },
    [commitDoc]
  );

  const resetToExample = useCallback(() => {
    commitDoc(() => DEFAULT_TIMELINE_DOCUMENT);
    const nextAvailable = getAvailableLanguages(DEFAULT_TIMELINE_DOCUMENT);
    setActiveContentLocaleRaw(nextAvailable.includes(uiLocale) ? uiLocale : nextAvailable[0]);
  }, [commitDoc, uiLocale]);

  const updateProfile = useCallback(
    (profile: TimelineProfile, targetLocale?: ContentLocale) => {
      const editLang = normalizeLocaleCode(targetLocale) ?? activeContentLocale;
      commitDoc((prev) => {
        const baseLocale = normalizeLocaleCode(prev.locale) ?? 'es';
        if (editLang === baseLocale) {
          return {
            ...prev,
            profile,
          };
        }

        const existingTrans = prev.translations?.[editLang] ?? {};
        const nextProfileTrans = buildProfileTranslationFields(profile, prev.profile);
        return {
          ...prev,
          profile: {
            ...prev.profile,
            links: profile.links,
          },
          translations: {
            ...prev.translations,
            [editLang]: {
              ...existingTrans,
              profile: nextProfileTrans,
            },
          },
        };
      });
    },
    [commitDoc, activeContentLocale]
  );

  const setBaseLocale = useCallback(
    (rawCode: ContentLocale) => {
      const target = normalizeLocaleCode(rawCode);
      if (!target) return;
      commitDoc((prev) => {
        const currentBase = normalizeLocaleCode(prev.locale) ?? 'es';
        if (target === currentBase) return prev;

        if (prev.translations && prev.translations[target]) {
          // Promote `target` to base locale and preserve `currentBase` inside translations
          const promoted = resolveDocumentForLanguage(prev, target);
          const oldBaseTranslation: DocumentTranslation = {
            profile: {
              name: prev.profile.name,
              headline: prev.profile.headline,
              summary: prev.profile.summary,
              location: prev.profile.location,
              languages: prev.profile.languages,
            },
            categories: Object.fromEntries(prev.categories.map((c) => [c.id, c.label])),
            events: Object.fromEntries(
              prev.events.map((ev) => [ev.id, buildEventTranslationFields(ev)])
            ),
          };
          const remainingTranslations: Record<ContentLocale, DocumentTranslation> = {
            ...prev.translations,
          };
          delete remainingTranslations[target];
          remainingTranslations[currentBase] = oldBaseTranslation;

          return {
            ...promoted,
            translations: remainingTranslations,
          };
        }

        return {
          ...prev,
          locale: target,
        };
      });
      setActiveContentLocaleRaw(target);
    },
    [commitDoc]
  );

  const addContentLanguage = useCallback(
    (rawCode: ContentLocale): ContentLocale | null => {
      const norm = normalizeLocaleCode(rawCode);
      if (!norm || availableLanguages.includes(norm)) return null;

      commitDoc((prev) => {
        const seededCategories: Record<string, string> = {};
        for (const cat of prev.categories) {
          seededCategories[cat.id] = getDefaultCategoryLabelForLocale(cat.id, norm);
        }
        return {
          ...prev,
          translations: {
            ...prev.translations,
            [norm]: {
              categories: seededCategories,
            },
          },
        };
      });
      setActiveContentLocaleRaw(norm);
      return norm;
    },
    [commitDoc, availableLanguages]
  );

  const removeContentLanguage = useCallback(
    (rawCode: ContentLocale) => {
      const norm = normalizeLocaleCode(rawCode);
      if (!norm) return;
      commitDoc((prev) => {
        const baseLocale = normalizeLocaleCode(prev.locale) ?? 'es';
        if (norm === baseLocale || !prev.translations?.[norm]) return prev;
        const nextTranslations = { ...prev.translations };
        delete nextTranslations[norm];
        const hasRemaining = Object.keys(nextTranslations).length > 0;
        return {
          ...prev,
          translations: hasRemaining ? nextTranslations : undefined,
        };
      });
      if (activeContentLocale === norm) {
        setActiveContentLocaleRaw(normalizeLocaleCode(doc.locale) ?? 'es');
      }
    },
    [commitDoc, activeContentLocale, doc.locale]
  );

  const upsertEvent = useCallback(
    (event: TimelineEvent, newCategoryLabel?: string, targetLocale?: ContentLocale) => {
      const editLang = normalizeLocaleCode(targetLocale) ?? activeContentLocale;
      commitDoc((prev) => {
        const baseLocale = normalizeLocaleCode(prev.locale) ?? 'es';
        const catId = normalizeCategoryId(event.category);
        const normalizedEvent: TimelineEvent = { ...event, category: catId };

        let nextCategories = prev.categories;
        let nextTranslations = prev.translations ? { ...prev.translations } : undefined;

        if (!prev.categories.some((c) => c.id === catId)) {
          const used = new Set(prev.categories.map((c) => c.color.toUpperCase()));
          const catLabel = newCategoryLabel?.trim() || event.category;
          nextCategories = [
            ...prev.categories,
            {
              id: catId,
              label: catLabel,
              color: pickEditorialColor(catId, used),
              visible: true,
              order: prev.categories.length,
            },
          ];
          if (editLang !== baseLocale) {
            const langBlock = nextTranslations?.[editLang] ?? {};
            nextTranslations = {
              ...nextTranslations,
              [editLang]: {
                ...langBlock,
                categories: {
                  ...langBlock.categories,
                  [catId]: catLabel,
                },
              },
            };
          }
        }

        const exists = prev.events.some((e) => e.id === normalizedEvent.id);

        if (editLang === baseLocale) {
          const nextEvents = exists
            ? prev.events.map((e) => (e.id === normalizedEvent.id ? normalizedEvent : e))
            : [normalizedEvent, ...prev.events];
          return {
            ...prev,
            categories: nextCategories,
            events: nextEvents,
            ...(nextTranslations ? { translations: nextTranslations } : {}),
          };
        }

        // Editing or creating in a secondary CV language
        const nextEvents = exists
          ? prev.events.map((e) =>
              e.id === normalizedEvent.id
                ? {
                    ...e,
                    category: normalizedEvent.category,
                    start: normalizedEvent.start,
                    end: normalizedEvent.end,
                    url: normalizedEvent.url,
                  }
                : e
            )
          : [normalizedEvent, ...prev.events];

        const langBlock = nextTranslations?.[editLang] ?? {};
        nextTranslations = {
          ...nextTranslations,
          [editLang]: {
            ...langBlock,
            events: {
              ...langBlock.events,
              [normalizedEvent.id]: buildEventTranslationFields(normalizedEvent),
            },
          },
        };

        return {
          ...prev,
          categories: nextCategories,
          events: nextEvents,
          translations: nextTranslations,
        };
      });
    },
    [commitDoc, activeContentLocale]
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      commitDoc((prev) => {
        let nextTranslations = prev.translations;
        if (prev.translations) {
          const cleaned: Record<ContentLocale, DocumentTranslation> = {};
          for (const [lang, block] of Object.entries(prev.translations)) {
            if (block.events && eventId in block.events) {
              const remainingEvents = { ...block.events };
              delete remainingEvents[eventId];
              cleaned[lang] = {
                ...block,
                events: Object.keys(remainingEvents).length > 0 ? remainingEvents : undefined,
              };
            } else {
              cleaned[lang] = block;
            }
          }
          nextTranslations = cleaned;
        }
        return {
          ...prev,
          events: prev.events.filter((e) => e.id !== eventId),
          ...(nextTranslations ? { translations: nextTranslations } : {}),
        };
      });
    },
    [commitDoc]
  );

  const toggleCategoryVisibility = useCallback(
    (categoryId: string) => {
      commitDoc((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId ? { ...c, visible: !c.visible } : c
        ),
      }));
    },
    [commitDoc]
  );

  const updateCategory = useCallback(
    (categoryId: string, patch: Partial<CategoryConfig>, targetLocale?: ContentLocale) => {
      const editLang = normalizeLocaleCode(targetLocale) ?? activeContentLocale;
      commitDoc((prev) => {
        const baseLocale = normalizeLocaleCode(prev.locale) ?? 'es';
        const { label, ...sharedPatch } = patch;
        const hasSharedPatch = Object.keys(sharedPatch).length > 0;

        if (editLang === baseLocale) {
          return {
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === categoryId ? { ...c, ...patch } : c
            ),
          };
        }

        const nextCategories = hasSharedPatch
          ? prev.categories.map((c) => (c.id === categoryId ? { ...c, ...sharedPatch } : c))
          : prev.categories;

        if (label === undefined) {
          return { ...prev, categories: nextCategories };
        }

        const existingLang = prev.translations?.[editLang] ?? {};
        return {
          ...prev,
          categories: nextCategories,
          translations: {
            ...prev.translations,
            [editLang]: {
              ...existingLang,
              categories: {
                ...existingLang.categories,
                [categoryId]: label,
              },
            },
          },
        };
      });
    },
    [commitDoc, activeContentLocale]
  );

  const moveCategory = useCallback(
    (categoryId: string, direction: -1 | 1) => {
      commitDoc((prev) => {
        const sorted = [...prev.categories].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((c) => c.id === categoryId);
        const swapIdx = idx + direction;
        if (idx === -1 || swapIdx < 0 || swapIdx >= sorted.length) return prev;
        const copy = [...sorted];
        const tmp = copy[idx];
        copy[idx] = copy[swapIdx];
        copy[swapIdx] = tmp;
        return {
          ...prev,
          categories: copy.map((c, i) => ({ ...c, order: i })),
        };
      });
    },
    [commitDoc]
  );

  const addCategory = useCallback(
    (label: string, targetLocale?: ContentLocale) => {
      const cleanLabel = label.trim();
      if (!cleanLabel) return null;
      const editLang = normalizeLocaleCode(targetLocale) ?? activeContentLocale;
      const baseId = normalizeCategoryId(cleanLabel);
      let finalId = baseId;
      let counter = 2;
      while (doc.categories.some((c) => c.id === finalId)) {
        finalId = `${baseId}-${counter++}`;
      }
      commitDoc((prev) => {
        const baseLocale = normalizeLocaleCode(prev.locale) ?? 'es';
        const used = new Set(prev.categories.map((c) => c.color.toUpperCase()));
        let nextTranslations = prev.translations;
        if (editLang !== baseLocale) {
          const existingLang = prev.translations?.[editLang] ?? {};
          nextTranslations = {
            ...prev.translations,
            [editLang]: {
              ...existingLang,
              categories: {
                ...existingLang.categories,
                [finalId]: cleanLabel,
              },
            },
          };
        }
        return {
          ...prev,
          categories: [
            ...prev.categories,
            {
              id: finalId,
              label: cleanLabel,
              color: pickEditorialColor(finalId, used),
              visible: true,
              order: prev.categories.length,
            },
          ],
          ...(nextTranslations ? { translations: nextTranslations } : {}),
        };
      });
      return finalId;
    },
    [commitDoc, doc.categories, activeContentLocale]
  );

  return {
    doc,
    resolvedDoc,
    settings,
    uiLocale,
    availableLanguages,
    activeContentLocale,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    setOrientation,
    updateSettings,
    setUiLocale,
    setActiveContentLocale,
    setBaseLocale,
    addContentLanguage,
    removeContentLanguage,
    replaceDocument,
    resetToExample,
    updateProfile,
    upsertEvent,
    deleteEvent,
    toggleCategoryVisibility,
    updateCategory,
    moveCategory,
    addCategory,
  };
}

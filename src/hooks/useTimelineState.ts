import { useCallback, useEffect, useState } from 'react';
import {
  CategoryConfig,
  TimelineDocument,
  TimelineEvent,
  TimelineOrientation,
  TimelineProfile,
  TimelineSettings,
} from '../types/timeline';
import { DEFAULT_TIMELINE_DOCUMENT } from '../data/defaultTimeline';
import { pickEditorialColor } from '../theme/editorial';
import { normalizeCategoryId } from '../schema/migrate';

const STORAGE_DOC_KEY = 'cv-timeline-v2:document';
const STORAGE_SETTINGS_KEY = 'cv-timeline-v2:settings';
const MAX_HISTORY = 40;

const DEFAULT_SETTINGS: TimelineSettings = {
  orientation: 'vertical',
  density: 'balanced',
  sortDirection: 'desc',
  compressGaps: true,
};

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
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<TimelineSettings>) };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_SETTINGS;
}

export function useTimelineState() {
  const [doc, setDoc] = useState<TimelineDocument>(loadInitialDocument);
  const [past, setPast] = useState<TimelineDocument[]>([]);
  const [future, setFuture] = useState<TimelineDocument[]>([]);
  const [settings, setSettings] = useState<TimelineSettings>(loadInitialSettings);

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

  const replaceDocument = useCallback(
    (nextDoc: TimelineDocument) => {
      commitDoc(() => nextDoc);
    },
    [commitDoc]
  );

  const resetToExample = useCallback(() => {
    commitDoc(() => DEFAULT_TIMELINE_DOCUMENT);
  }, [commitDoc]);

  const updateProfile = useCallback(
    (profile: TimelineProfile, locale?: 'es' | 'en') => {
      commitDoc((prev) => ({
        ...prev,
        locale: locale ?? prev.locale,
        profile,
      }));
    },
    [commitDoc]
  );

  const upsertEvent = useCallback(
    (event: TimelineEvent, newCategoryLabel?: string) => {
      commitDoc((prev) => {
        const catId = normalizeCategoryId(event.category);
        const normalizedEvent: TimelineEvent = { ...event, category: catId };

        let nextCategories = prev.categories;
        if (!prev.categories.some((c) => c.id === catId)) {
          const used = new Set(prev.categories.map((c) => c.color.toUpperCase()));
          nextCategories = [
            ...prev.categories,
            {
              id: catId,
              label: newCategoryLabel?.trim() || event.category,
              color: pickEditorialColor(catId, used),
              visible: true,
              order: prev.categories.length,
            },
          ];
        }

        const exists = prev.events.some((e) => e.id === normalizedEvent.id);
        const nextEvents = exists
          ? prev.events.map((e) => (e.id === normalizedEvent.id ? normalizedEvent : e))
          : [normalizedEvent, ...prev.events];

        return {
          ...prev,
          categories: nextCategories,
          events: nextEvents,
        };
      });
    },
    [commitDoc]
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      commitDoc((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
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
    (categoryId: string, patch: Partial<CategoryConfig>) => {
      commitDoc((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId ? { ...c, ...patch } : c
        ),
      }));
    },
    [commitDoc]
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
    (label: string) => {
      const cleanLabel = label.trim();
      if (!cleanLabel) return null;
      const baseId = normalizeCategoryId(cleanLabel);
      let finalId = baseId;
      let counter = 2;
      while (doc.categories.some((c) => c.id === finalId)) {
        finalId = `${baseId}-${counter++}`;
      }
      commitDoc((prev) => {
        const used = new Set(prev.categories.map((c) => c.color.toUpperCase()));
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
        };
      });
      return finalId;
    },
    [commitDoc, doc.categories]
  );

  return {
    doc,
    settings,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    setOrientation,
    updateSettings,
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

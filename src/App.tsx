import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Plus } from 'lucide-react';
import { computeTimelineLayout, LayoutCard } from './engine/layout';
import { useTimelineState } from './hooks/useTimelineState';
import { Toolbar } from './components/Toolbar';
import { TimelineCanvas } from './components/TimelineCanvas';
import { EventPopover } from './components/EventPopover';
import { EventDrawer } from './components/EventDrawer';
import { CategoryManagerPopover } from './components/CategoryManagerPopover';
import { ProfileModal } from './components/ProfileModal';
import { ImportModal } from './components/ImportModal';
import { PromptModal } from './components/PromptModal';
import { ExportModal } from './components/ExportModal';
import { parseTimelineJson } from './schema/parser';
import { slugifyFilename, triggerTextDownload } from './export/download';
import { TimelineEvent } from './types/timeline';
import { getUiStrings } from './i18n/ui';
import { getLanguageNativeName, normalizeLocaleCode } from './i18n/contentLocale';

export function App() {
  const {
    doc,
    resolvedDoc,
    settings,
    uiLocale,
    availableLanguages,
    activeContentLocale,
    canUndo,
    canRedo,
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
  } = useTimelineState();

  const ui = getUiStrings(uiLocale);
  const layout = useMemo(() => computeTimelineLayout(resolvedDoc, settings), [resolvedDoc, settings]);

  // Keep <html lang> in sync with selected Studio UI language
  useEffect(() => {
    document.documentElement.lang = uiLocale;
  }, [uiLocale]);

  // Hover Pop-up state
  const [hoveredCard, setHoveredCard] = useState<LayoutCard | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Always resolve the editing event from the active language view
  const editingEvent: TimelineEvent | null = useMemo(
    () => (editingEventId ? resolvedDoc.events.find((e) => e.id === editingEventId) ?? null : null),
    [editingEventId, resolvedDoc.events]
  );

  // Toast & Global Drag-Drop
  const [toast, setToast] = useState<string | null>(null);
  const [globalDrag, setGlobalDrag] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && !inInput) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (
          e.key.toLowerCase() === 'y' ||
          (e.key.toLowerCase() === 'z' && e.shiftKey)
        ) {
          e.preventDefault();
          redo();
        }
      } else if (e.key === 'Escape') {
        setCategoriesOpen(false);
        setHoveredCard(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const handleCardHover = (card: LayoutCard, rect: DOMRect) => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredCard(card);
    setHoverRect(rect);
  };

  const handleCardLeave = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredCard(null);
      setHoverRect(null);
    }, 110);
  };

  const handlePopoverEnter = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleSaveJson = () => {
    const json = JSON.stringify(doc, null, 2);
    triggerTextDownload(
      json,
      'application/json;charset=utf-8',
      `${slugifyFilename(doc.profile.name)}-timeline.json`
    );
    notify(ui.toasts.jsonSaved);
  };

  const handleGlobalDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setGlobalDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.name.toLowerCase().endsWith('.json')) return;
    try {
      const text = await file.text();
      const parsed = parseTimelineJson(text, uiLocale);
      replaceDocument(parsed.document);
      notify(ui.toasts.timelineLoaded(parsed.document.events.length));
    } catch (err) {
      notify(err instanceof Error ? err.message : ui.toasts.jsonReadError);
    }
  };

  const baseLocale = normalizeLocaleCode(doc.locale) ?? 'es';

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F4EFE6]"
      onDragOver={(e) => {
        if (!importModalOpen && e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setGlobalDrag(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setGlobalDrag(false);
      }}
      onDrop={(e) => void handleGlobalDrop(e)}
    >
      <Toolbar
        settings={settings}
        uiLocale={uiLocale}
        canUndo={canUndo}
        canRedo={canRedo}
        onOrientationChange={setOrientation}
        onSettingsChange={updateSettings}
        onUiLocaleChange={setUiLocale}
        onUndo={undo}
        onRedo={redo}
        onOpenImport={() => setImportModalOpen(true)}
        onOpenPrompt={() => setPromptModalOpen(true)}
        onNewEvent={() => {
          setEditingEventId(null);
          setDrawerOpen(true);
        }}
        onToggleCategories={() => setCategoriesOpen((v) => !v)}
        categoriesOpen={categoriesOpen}
        onSaveJson={handleSaveJson}
        onOpenExport={() => setExportModalOpen(true)}
      />

      {/* Subtle status, CV language switcher & axis controls bar */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#57534E]">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <strong className="font-semibold text-[#1C1917]">{resolvedDoc.events.length}</strong>{' '}
            {ui.statusBar.formatMilestones(resolvedDoc.events.length)}
          </span>
          <span className="text-[#D4CDC1]">·</span>
          <span>
            {layout.minYear}–{layout.maxYear}
          </span>
          <span className="text-[#D4CDC1] hidden sm:inline">·</span>
          <span className="text-[#8C857B] hidden sm:inline">{ui.statusBar.clickHint}</span>
        </div>

        {/* CV Content Language Switcher + Axis options */}
        <div className="flex flex-wrap items-center gap-2">
          {/* CV Content Language Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] border border-[#E6E1D8] p-0.5">
            <span className="inline-flex items-center gap-1 pl-2 pr-1 text-[11px] font-medium text-[#8C857B]">
              <Globe className="w-3 h-3" />
              <span>{ui.statusBar.cvLanguageLabel}</span>
            </span>
            {availableLanguages.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  setHoveredCard(null);
                  setActiveContentLocale(lang);
                }}
                aria-pressed={activeContentLocale === lang}
                className={`px-2 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                  activeContentLocale === lang
                    ? 'bg-[#1C1917] text-white shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6]'
                }`}
              >
                {getLanguageNativeName(lang)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title={ui.statusBar.addCvLanguageTitle}
              className="p-1 rounded-md text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              updateSettings({
                sortDirection: settings.sortDirection === 'desc' ? 'asc' : 'desc',
              })
            }
            className="px-2.5 py-1 rounded-md bg-[#FAF8F4] border border-[#E6E1D8] hover:border-[#D4CDC1] text-[11.5px] text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            {settings.orientation === 'vertical'
              ? settings.sortDirection === 'desc'
                ? ui.statusBar.verticalDesc
                : ui.statusBar.verticalAsc
              : settings.sortDirection === 'asc'
                ? ui.statusBar.horizontalAsc
                : ui.statusBar.horizontalDesc}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ compressGaps: !settings.compressGaps })}
            className={`px-2.5 py-1 rounded-md border text-[11.5px] transition-colors cursor-pointer ${
              settings.compressGaps
                ? 'bg-[#1C1917] text-white border-[#1C1917]'
                : 'bg-[#FAF8F4] text-[#57534E] border-[#E6E1D8] hover:border-[#D4CDC1]'
            }`}
          >
            {ui.statusBar.compressGaps}
          </button>
        </div>
      </div>

      {/* Main Vector Timeline */}
      <main className="flex-1">
        <TimelineCanvas
          layout={layout}
          doc={resolvedDoc}
          hoveredEventId={hoveredCard?.event.id ?? null}
          selectedEventId={drawerOpen ? editingEvent?.id ?? null : null}
          onCardHover={handleCardHover}
          onCardLeave={handleCardLeave}
          onCardClick={(card) => {
            setHoveredCard(null);
            setEditingEventId(card.event.id);
            setDrawerOpen(true);
          }}
          onHeaderClick={() => setProfileModalOpen(true)}
          onLegendClick={(catId) => toggleCategoryVisibility(catId)}
        />
      </main>

      {/* Structured Editorial Hover Pop-up */}
      <EventPopover
        card={drawerOpen ? null : hoveredCard}
        anchorRect={hoverRect}
        contentLocale={activeContentLocale}
        uiLocale={uiLocale}
        onMouseEnter={handlePopoverEnter}
        onMouseLeave={handleCardLeave}
      />

      {/* Category Manager */}
      <CategoryManagerPopover
        isOpen={categoriesOpen}
        categories={resolvedDoc.categories}
        uiLocale={uiLocale}
        activeContentLocale={activeContentLocale}
        hasMultipleLanguages={availableLanguages.length > 1}
        onClose={() => setCategoriesOpen(false)}
        onUpdate={(id, patch) => updateCategory(id, patch, activeContentLocale)}
        onMove={moveCategory}
        onAdd={(label) => {
          addCategory(label, activeContentLocale);
        }}
      />

      {/* Event Editor Drawer */}
      <EventDrawer
        isOpen={drawerOpen}
        event={editingEvent}
        categories={resolvedDoc.categories}
        uiLocale={uiLocale}
        activeContentLocale={activeContentLocale}
        baseLocale={baseLocale}
        onClose={() => setDrawerOpen(false)}
        onSave={(ev, newCatLabel) => {
          upsertEvent(ev, newCatLabel, activeContentLocale);
          notify(editingEvent ? ui.toasts.eventUpdated : ui.toasts.eventAdded);
        }}
        onDelete={(id) => {
          deleteEvent(id);
          notify(ui.toasts.eventDeleted);
        }}
      />

      {/* Profile & CV Languages Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        doc={doc}
        uiLocale={uiLocale}
        availableLanguages={availableLanguages}
        activeContentLocale={activeContentLocale}
        onClose={() => setProfileModalOpen(false)}
        onSelectContentLocale={setActiveContentLocale}
        onSaveProfile={(p, targetLoc) => {
          updateProfile(p, targetLoc);
          notify(ui.toasts.profileUpdated);
        }}
        onChangeBaseLocale={(loc) => {
          setBaseLocale(loc);
        }}
        onAddContentLanguage={(code) => {
          const added = addContentLanguage(code);
          if (added) {
            notify(ui.toasts.cvLanguageAdded(getLanguageNativeName(added)));
          }
          return added;
        }}
        onRemoveContentLanguage={(code) => {
          removeContentLanguage(code);
          notify(ui.toasts.cvLanguageRemoved(getLanguageNativeName(code)));
        }}
        onResetExample={() => {
          resetToExample();
          notify(ui.toasts.exampleRestored);
        }}
      />

      {/* JSON Import Modal */}
      <ImportModal
        isOpen={importModalOpen}
        uiLocale={uiLocale}
        onClose={() => setImportModalOpen(false)}
        onImport={(nextDoc) => {
          replaceDocument(nextDoc);
          notify(ui.toasts.timelineLoaded(nextDoc.events.length));
        }}
      />

      {/* LLM Prompt Modal */}
      <PromptModal
        isOpen={promptModalOpen}
        uiLocale={uiLocale}
        onClose={() => setPromptModalOpen(false)}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        layout={layout}
        doc={doc}
        settings={settings}
        uiLocale={uiLocale}
        availableLanguages={availableLanguages}
        activeContentLocale={activeContentLocale}
        onClose={() => setExportModalOpen(false)}
        onNotify={notify}
      />

      {/* Global Drag Overlay */}
      {globalDrag && (
        <div className="fixed inset-0 z-50 bg-[#FAF8F4]/90 border-4 border-dashed border-[#2B4C7E] flex items-center justify-center pointer-events-none">
          <div className="text-center space-y-1">
            <p className="font-editorial text-[26px] text-[#1C1917]">{ui.dragOverlay.title}</p>
            <p className="text-[13px] text-[#57534E]">{ui.dragOverlay.subtitle}</p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#1C1917] text-white text-[12.5px] font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

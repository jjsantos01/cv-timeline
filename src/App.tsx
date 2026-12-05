import React, { useEffect, useMemo, useRef, useState } from 'react';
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

export function App() {
  const {
    doc,
    settings,
    canUndo,
    canRedo,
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
  } = useTimelineState();

  const layout = useMemo(() => computeTimelineLayout(doc, settings), [doc, settings]);

  // Hover Pop-up state
  const [hoveredCard, setHoveredCard] = useState<LayoutCard | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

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
    notify('JSON guardado.');
  };

  const handleGlobalDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setGlobalDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.name.toLowerCase().endsWith('.json')) return;
    try {
      const text = await file.text();
      const parsed = parseTimelineJson(text);
      replaceDocument(parsed.document);
      notify(`Timeline cargado (${parsed.document.events.length} hitos).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo leer el JSON.');
    }
  };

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
        canUndo={canUndo}
        canRedo={canRedo}
        onOrientationChange={setOrientation}
        onSettingsChange={updateSettings}
        onUndo={undo}
        onRedo={redo}
        onOpenImport={() => setImportModalOpen(true)}
        onOpenPrompt={() => setPromptModalOpen(true)}
        onNewEvent={() => {
          setEditingEvent(null);
          setDrawerOpen(true);
        }}
        onToggleCategories={() => setCategoriesOpen((v) => !v)}
        categoriesOpen={categoriesOpen}
        onSaveJson={handleSaveJson}
        onOpenExport={() => setExportModalOpen(true)}
      />

      {/* Subtle status & quick hint bar */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#57534E]">
        <div className="flex items-center gap-3">
          <span>
            <strong className="font-semibold text-[#1C1917]">{doc.events.length}</strong> hitos
          </span>
          <span className="text-[#D4CDC1]">·</span>
          <span>
            {layout.minYear}–{layout.maxYear}
          </span>
          <span className="text-[#D4CDC1]">·</span>
          <span className="text-[#8C857B]">
            Clic en el encabezado o en cualquier tarjeta para editar
          </span>
        </div>

        {/* Axis options */}
        <div className="flex items-center gap-1.5">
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
                ? '↕ Reciente arriba'
                : '↕ Antiguo arriba'
              : settings.sortDirection === 'asc'
                ? '↔ Cronológico'
                : '↔ Reciente primero'}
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
            Comprimir huecos
          </button>
        </div>
      </div>

      {/* Main Vector Timeline */}
      <main className="flex-1">
        <TimelineCanvas
          layout={layout}
          doc={doc}
          hoveredEventId={hoveredCard?.event.id ?? null}
          selectedEventId={drawerOpen ? editingEvent?.id ?? null : null}
          onCardHover={handleCardHover}
          onCardLeave={handleCardLeave}
          onCardClick={(card) => {
            setHoveredCard(null);
            setEditingEvent(card.event);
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
        locale={doc.locale}
        onMouseEnter={handlePopoverEnter}
        onMouseLeave={handleCardLeave}
      />

      {/* Category Manager */}
      <CategoryManagerPopover
        isOpen={categoriesOpen}
        categories={doc.categories}
        onClose={() => setCategoriesOpen(false)}
        onUpdate={updateCategory}
        onMove={moveCategory}
        onAdd={(label) => {
          addCategory(label);
        }}
      />

      {/* Event Editor Drawer */}
      <EventDrawer
        isOpen={drawerOpen}
        event={editingEvent}
        categories={doc.categories}
        onClose={() => setDrawerOpen(false)}
        onSave={(ev, newCatLabel) => {
          upsertEvent(ev, newCatLabel);
          notify(editingEvent ? 'Hito actualizado.' : 'Hito añadido.');
        }}
        onDelete={(id) => {
          deleteEvent(id);
          notify('Hito eliminado.');
        }}
      />

      {/* Profile Editor Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        profile={doc.profile}
        locale={doc.locale}
        onClose={() => setProfileModalOpen(false)}
        onSave={(p, loc) => {
          updateProfile(p, loc);
          notify('Encabezado actualizado.');
        }}
        onResetExample={() => {
          resetToExample();
          notify('Ejemplo restaurado.');
        }}
      />

      {/* JSON Import Modal */}
      <ImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={(nextDoc) => {
          replaceDocument(nextDoc);
          notify(`Timeline cargado (${nextDoc.events.length} hitos).`);
        }}
      />

      {/* LLM Prompt Modal */}
      <PromptModal
        isOpen={promptModalOpen}
        defaultLocale={doc.locale}
        onClose={() => setPromptModalOpen(false)}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        layout={layout}
        doc={doc}
        onClose={() => setExportModalOpen(false)}
        onNotify={notify}
      />

      {/* Global Drag Overlay */}
      {globalDrag && (
        <div className="fixed inset-0 z-50 bg-[#FAF8F4]/90 border-4 border-dashed border-[#2B4C7E] flex items-center justify-center pointer-events-none">
          <div className="text-center space-y-1">
            <p className="font-editorial text-[26px] text-[#1C1917]">
              Suelta tu archivo JSON aquí
            </p>
            <p className="text-[13px] text-[#57534E]">
              Esquema JSON v2 de CV Timeline
            </p>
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

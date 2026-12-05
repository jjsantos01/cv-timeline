import React from 'react';
import {
  Columns3,
  Download,
  FileJson,
  Layers,
  Plus,
  Redo2,
  Rows3,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  TimelineDensity,
  TimelineOrientation,
  TimelineSettings,
  UiLocale,
} from '../types/timeline';
import { getUiStrings } from '../i18n/ui';

interface ToolbarProps {
  settings: TimelineSettings;
  uiLocale: UiLocale;
  canUndo: boolean;
  canRedo: boolean;
  onOrientationChange: (orientation: TimelineOrientation) => void;
  onSettingsChange: (patch: Partial<TimelineSettings>) => void;
  onUiLocaleChange: (locale: UiLocale) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenImport: () => void;
  onOpenPrompt: () => void;
  onNewEvent: () => void;
  onToggleCategories: () => void;
  categoriesOpen: boolean;
  onSaveJson: () => void;
  onOpenExport: () => void;
}

const DENSITY_VALUES: TimelineDensity[] = ['compact', 'balanced', 'spacious'];

export const Toolbar: React.FC<ToolbarProps> = ({
  settings,
  uiLocale,
  canUndo,
  canRedo,
  onOrientationChange,
  onSettingsChange,
  onUiLocaleChange,
  onUndo,
  onRedo,
  onOpenImport,
  onOpenPrompt,
  onNewEvent,
  onToggleCategories,
  categoriesOpen,
  onSaveJson,
  onOpenExport,
}) => {
  const t = getUiStrings(uiLocale).toolbar;

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/92 backdrop-blur-md border-b border-[#E6E1D8]">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Brand & Layout Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-baseline gap-1.5 mr-1">
            <span className="font-editorial text-[19px] font-medium tracking-tight text-[#1C1917] whitespace-nowrap">
              {t.brand}
            </span>
          </div>

          <div className="hidden md:block h-4 w-px bg-[#E6E1D8]" />

          {/* Orientation Switcher */}
          <div className="inline-flex items-center rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]">
            <button
              type="button"
              onClick={() => onOrientationChange('vertical')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                settings.orientation === 'vertical'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
              title={t.verticalTitle}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>{t.vertical}</span>
            </button>
            <button
              type="button"
              onClick={() => onOrientationChange('horizontal')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                settings.orientation === 'horizontal'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
              title={t.horizontalTitle}
            >
              <Rows3 className="w-3.5 h-3.5" />
              <span>{t.horizontal}</span>
            </button>
          </div>

          {/* Density Switcher */}
          <div className="hidden md:inline-flex items-center rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]">
            {DENSITY_VALUES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onSettingsChange({ density: value })}
                className={`px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                  settings.density === value
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {t.densities[value]}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
              title={t.undoTitle}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
              title={t.redoTitle}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenPrompt}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E6E1D8] hover:border-[#D4CDC1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9B3D2B]" />
            <span className="hidden sm:inline">{t.prompt}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-[#1C1917] bg-white border border-[#E6E1D8] hover:border-[#D4CDC1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#57534E]" />
            <span>{t.import}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCategories}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              categoriesOpen
                ? 'bg-[#F4EFE6] text-[#1C1917] border-[#D4CDC1]'
                : 'bg-white text-[#1C1917] border-[#E6E1D8] hover:border-[#D4CDC1]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#57534E]" />
            <span className="hidden sm:inline">{t.categories}</span>
          </button>

          <button
            type="button"
            onClick={onNewEvent}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-[#1C1917] bg-white border border-[#E6E1D8] hover:border-[#D4CDC1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#2B4C7E]" />
            <span>{t.event}</span>
          </button>

          <button
            type="button"
            onClick={onSaveJson}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[12px] font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6] transition-colors cursor-pointer whitespace-nowrap"
            title={t.saveJson}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">{t.saveJson}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white bg-[#1C1917] hover:bg-[#2F2A27] transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.export}</span>
          </button>

          {/* Studio UI Language Switcher (ES / EN) */}
          <div
            className="inline-flex items-center rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]"
            role="group"
            aria-label={t.uiLanguageTitle}
            title={t.uiLanguageTitle}
          >
            <button
              type="button"
              onClick={() => onUiLocaleChange('es')}
              aria-pressed={uiLocale === 'es'}
              className={`px-1.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                uiLocale === 'es'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => onUiLocaleChange('en')}
              aria-pressed={uiLocale === 'en'}
              className={`px-1.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                uiLocale === 'en'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

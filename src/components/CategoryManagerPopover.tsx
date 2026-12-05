import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, X } from 'lucide-react';
import { CategoryConfig, ContentLocale, UiLocale } from '../types/timeline';
import { EDITORIAL_PALETTE } from '../theme/editorial';
import { getUiStrings } from '../i18n/ui';
import { getLanguageNativeName } from '../i18n/contentLocale';

interface CategoryManagerPopoverProps {
  isOpen: boolean;
  categories: CategoryConfig[];
  uiLocale: UiLocale;
  activeContentLocale: ContentLocale;
  hasMultipleLanguages: boolean;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<CategoryConfig>) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onAdd: (label: string) => void;
}

export const CategoryManagerPopover: React.FC<CategoryManagerPopoverProps> = ({
  isOpen,
  categories,
  uiLocale,
  activeContentLocale,
  hasMultipleLanguages,
  onClose,
  onUpdate,
  onMove,
  onAdd,
}) => {
  const [newLabel, setNewLabel] = useState('');

  if (!isOpen) return null;

  const t = getUiStrings(uiLocale).categoryManager;
  const sorted = [...categories].sort((a, b) => a.order - b.order);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAdd(newLabel.trim());
    setNewLabel('');
  };

  return (
    <div className="fixed right-6 top-16 z-40 w-[340px] rounded-xl bg-white border border-[#E6E1D8] shadow-[0_20px_44px_-16px_rgba(28,25,23,0.2)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E6E1D8] flex items-center justify-between bg-[#FAF8F4]">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[13px] font-semibold text-[#1C1917] truncate">{t.title}</h3>
          {hasMultipleLanguages && (
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#F4EFE6] border border-[#E6E1D8] text-[10px] font-medium text-[#57534E]">
              {t.editingLangBadge(getLanguageNativeName(activeContentLocale))}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 max-h-[360px] overflow-y-auto space-y-2.5">
        {sorted.map((cat, idx) => (
          <div
            key={cat.id}
            className="p-2.5 rounded-lg border border-[#E6E1D8] bg-[#FAF8F4]/60 space-y-2"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <input
                type="text"
                value={cat.label}
                onChange={(e) => onUpdate(cat.id, { label: e.target.value })}
                className="flex-1 min-w-0 text-[12.5px] font-medium text-[#1C1917] bg-white border border-[#E6E1D8] rounded-md px-2 py-1 focus:outline-none focus:border-[#2B4C7E]"
              />
              <button
                type="button"
                onClick={() => onMove(cat.id, -1)}
                disabled={idx === 0}
                className="p-1 rounded text-[#8C857B] hover:text-[#1C1917] disabled:opacity-30 cursor-pointer"
                title={t.moveUp}
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMove(cat.id, 1)}
                disabled={idx === sorted.length - 1}
                className="p-1 rounded text-[#8C857B] hover:text-[#1C1917] disabled:opacity-30 cursor-pointer"
                title={t.moveDown}
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdate(cat.id, { visible: !cat.visible })}
                className="p-1 rounded text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                title={cat.visible ? t.hideLane : t.showLane}
              >
                {cat.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex items-center gap-1.5 pl-5">
              {EDITORIAL_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdate(cat.id, { color: hex })}
                  className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                    cat.color.toUpperCase() === hex.toUpperCase()
                      ? 'ring-2 ring-offset-1 ring-[#1C1917] scale-110'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
              <input
                type="color"
                value={cat.color}
                onChange={(e) => onUpdate(cat.id, { color: e.target.value.toUpperCase() })}
                className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer ml-auto"
                title={t.customColor}
              />
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="p-3 border-t border-[#E6E1D8] flex gap-2 bg-[#FAF8F4]">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder={t.newPlaceholder}
          className="flex-1 text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.add}</span>
        </button>
      </form>
    </div>
  );
};

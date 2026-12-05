import React, { useEffect, useState } from 'react';
import { Globe, Trash2, X } from 'lucide-react';
import { CategoryConfig, ContentLocale, TimelineEvent, UiLocale } from '../types/timeline';
import { getUiStrings } from '../i18n/ui';
import { getLanguageNativeName } from '../i18n/contentLocale';

interface EventDrawerProps {
  isOpen: boolean;
  event: TimelineEvent | null;
  categories: CategoryConfig[];
  uiLocale: UiLocale;
  activeContentLocale: ContentLocale;
  baseLocale: ContentLocale;
  onClose: () => void;
  onSave: (event: TimelineEvent, newCategoryLabel?: string) => void;
  onDelete: (eventId: string) => void;
}

function splitDate(
  raw?: string | null,
  boundary: 'start' | 'end' = 'start'
): { year: string; month: string } {
  const defaultMonth = boundary === 'start' ? '01' : '12';
  if (!raw || raw === 'present') {
    const now = new Date();
    return {
      year: String(now.getFullYear()),
      month: String(now.getMonth() + 1).padStart(2, '0'),
    };
  }
  const ym = raw.match(/^(\d{4})-(\d{2})$/);
  if (ym) {
    return { year: ym[1], month: ym[2] };
  }
  const y = raw.match(/^(\d{4})$/);
  if (y) {
    return { year: y[1], month: defaultMonth };
  }
  return { year: '2024', month: defaultMonth };
}

export const EventDrawer: React.FC<EventDrawerProps> = ({
  isOpen,
  event,
  categories,
  uiLocale,
  activeContentLocale,
  baseLocale,
  onClose,
  onSave,
  onDelete,
}) => {
  const isNew = !event;
  const t = getUiStrings(uiLocale).eventDrawer;
  const isEditingTranslation = activeContentLocale !== baseLocale;

  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('experience');
  const [customCategoryLabel, setCustomCategoryLabel] = useState('');
  const [startYear, setStartYear] = useState('2024');
  const [startMonth, setStartMonth] = useState('01');
  const [isOngoing, setIsOngoing] = useState(false);
  const [endYear, setEndYear] = useState('2025');
  const [endMonth, setEndMonth] = useState('12');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [url, setUrl] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDelete(false);
    setError(null);
    setCustomCategoryLabel('');

    if (event) {
      setTitle(event.title);
      setOrganization(event.organization ?? '');
      setLocation(event.location ?? '');
      setCategory(event.category);

      const s = splitDate(event.start, 'start');
      setStartYear(s.year);
      setStartMonth(s.month);

      const ongoing = event.end === 'present';
      setIsOngoing(ongoing);
      const e = splitDate(ongoing ? event.start : event.end ?? event.start, 'end');
      setEndYear(e.year);
      setEndMonth(e.month);

      setDescription(event.description ?? '');
      setHighlightsText((event.highlights ?? []).join('\n'));
      setTagsText((event.tags ?? []).join(', '));
      setUrl(event.url ?? '');
    } else {
      const now = new Date();
      setTitle('');
      setOrganization('');
      setLocation('');
      setCategory(categories[0]?.id ?? 'experience');
      setStartYear(String(now.getFullYear()));
      setStartMonth('01');
      setIsOngoing(true);
      setEndYear(String(now.getFullYear()));
      setEndMonth(String(now.getMonth() + 1).padStart(2, '0'));
      setDescription('');
      setHighlightsText('');
      setTagsText('');
      setUrl('');
    }
  }, [isOpen, event, categories]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t.errors.titleRequired);
      return;
    }
    if (!/^\d{4}$/.test(startYear.trim())) {
      setError(t.errors.invalidStartYear);
      return;
    }
    const start = `${startYear.trim()}-${startMonth}`;

    let end: string | null = null;
    if (isOngoing) {
      end = 'present';
    } else {
      if (!/^\d{4}$/.test(endYear.trim())) {
        setError(t.errors.invalidEndYear);
        return;
      }
      end = `${endYear.trim()}-${endMonth}`;
    }

    const useCustom = category === '__custom__';
    if (useCustom && !customCategoryLabel.trim()) {
      setError(t.errors.customCategoryRequired);
      return;
    }

    const highlights = highlightsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const tags = tagsText
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload: TimelineEvent = {
      id: event?.id ?? `evt-${Date.now()}`,
      category: useCustom ? customCategoryLabel.trim() : category,
      title: title.trim(),
      organization: organization.trim() || undefined,
      location: location.trim() || undefined,
      start,
      end,
      description: description.trim() || undefined,
      highlights: highlights.length > 0 ? highlights : undefined,
      tags: tags.length > 0 ? tags : undefined,
      url: url.trim() || undefined,
    };

    onSave(payload, useCustom ? customCategoryLabel.trim() : undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/20 backdrop-blur-[1px]">
      <div className="w-full max-w-[440px] h-full bg-white border-l border-[#E6E1D8] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">
              {isNew ? t.newTitle : t.editTitle}
            </h2>
            <p className="text-[12px] text-[#8C857B]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {isEditingTranslation && (
            <div className="p-2.5 rounded-lg bg-[#2B4C7E]/8 border border-[#2B4C7E]/25 flex items-start gap-2 text-[11.5px] text-[#2B4C7E] leading-relaxed">
              <Globe className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {t.editingTranslationNote(
                  getLanguageNativeName(activeContentLocale),
                  activeContentLocale
                )}
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-[#9B3D2B]/10 border border-[#9B3D2B]/30 text-[12.5px] text-[#9B3D2B]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.categoryLabel}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
              <option value="__custom__">{t.createCategoryOption}</option>
            </select>
            {category === '__custom__' && (
              <input
                type="text"
                value={customCategoryLabel}
                onChange={(e) => setCustomCategoryLabel(e.target.value)}
                placeholder={t.customCategoryPlaceholder}
                className="mt-2 w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            )}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.titleLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.titlePlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.organizationLabel}
              </label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder={t.organizationPlaceholder}
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.locationPlaceholder}
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
          </div>

          {/* Start Date */}
          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E6E1D8] space-y-2.5">
            <span className="block text-[12px] font-semibold text-[#1C1917]">
              {t.startDateLabel}
            </span>
            <div className="flex gap-2">
              <input
                type="number"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                min={1950}
                max={2100}
                className="w-28 text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 tabular-nums"
              />
              <select
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value)}
                className="flex-1 text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5"
              >
                {t.months.map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* End Date */}
          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E6E1D8] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#1C1917]">{t.endDateLabel}</span>
              <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[#57534E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOngoing}
                  onChange={(e) => setIsOngoing(e.target.checked)}
                  className="rounded border-[#D4CDC1]"
                />
                <span>{t.ongoingLabel}</span>
              </label>
            </div>
            {!isOngoing && (
              <div className="flex gap-2">
                <input
                  type="number"
                  value={endYear}
                  onChange={(e) => setEndYear(e.target.value)}
                  min={1950}
                  max={2100}
                  className="w-28 text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 tabular-nums"
                />
                <select
                  value={endMonth}
                  onChange={(e) => setEndMonth(e.target.value)}
                  className="flex-1 text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5"
                >
                  {t.months.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.descriptionLabel}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.highlightsLabel}
            </label>
            <textarea
              rows={2}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder={t.highlightsPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.tagsLabel}
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder={t.tagsPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.urlLabel}
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t.urlPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>
        </form>

        <div className="px-5 py-3.5 border-t border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between gap-3">
          {!isNew ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(event.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#9B3D2B] text-white cursor-pointer"
                >
                  {t.confirmDelete}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1.5 text-[12px] text-[#57534E] cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#9B3D2B] hover:bg-[#9B3D2B]/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.delete}</span>
              </button>
            )
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#57534E] hover:bg-[#F4EFE6] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

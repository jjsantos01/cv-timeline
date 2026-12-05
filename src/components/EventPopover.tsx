import React from 'react';
import { Building2, Calendar, MapPin, Pencil } from 'lucide-react';
import { LayoutCard } from '../engine/layout';
import { formatDuration } from '../engine/dates';
import { ContentLocale, UiLocale } from '../types/timeline';
import { getContentStrings } from '../i18n/contentLocale';
import { getUiStrings } from '../i18n/ui';

interface EventPopoverProps {
  card: LayoutCard | null;
  anchorRect: DOMRect | null;
  contentLocale: ContentLocale;
  uiLocale: UiLocale;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const EventPopover: React.FC<EventPopoverProps> = ({
  card,
  anchorRect,
  contentLocale,
  uiLocale,
  onMouseEnter,
  onMouseLeave,
}) => {
  if (!card || !anchorRect) return null;

  const width = 336;
  const approxHeight = 220;
  const gap = 10;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  let left = anchorRect.right + gap;
  if (left + width > vw - 16) {
    left = anchorRect.left - width - gap;
  }
  if (left < 16) {
    left = Math.max(16, Math.min(vw - width - 16, anchorRect.left));
  }

  let top = anchorRect.top;
  if (top + approxHeight > vh - 16) {
    top = Math.max(16, vh - approxHeight - 16);
  }

  const duration = formatDuration(card.event.start, card.event.end, contentLocale);
  const contentStrings = getContentStrings(contentLocale);
  const uiStrings = getUiStrings(uiLocale);

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{ left: `${left}px`, top: `${top}px`, width: `${width}px` }}
      className="fixed z-50 pointer-events-auto rounded-xl bg-white border border-[#E6E1D8] shadow-[0_18px_40px_-14px_rgba(28,25,23,0.18),0_4px_12px_-4px_rgba(28,25,23,0.08)] overflow-hidden transition-all duration-150 ease-out"
      role="dialog"
      aria-label={card.event.title}
    >
      <div className="h-[3px] w-full" style={{ backgroundColor: card.colors.accent }} />
      <div className="p-4 space-y-2.5">
        {/* Top Row: Category Pill + Duration Pill */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
            style={{
              backgroundColor: card.colors.badgeFill,
              color: card.colors.badgeText,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: card.colors.accent }}
            />
            {card.category.label}
          </span>
          <span className="text-[11px] font-medium text-[#57534E] bg-[#F4EFE6] px-2 py-0.5 rounded-full tabular-nums">
            {duration}
          </span>
        </div>

        {/* Title & Organization */}
        <div>
          <h4 className="text-[15px] font-semibold text-[#1C1917] leading-snug">
            {card.event.title}
          </h4>
          {(card.event.organization || card.event.location) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#57534E]">
              {card.event.organization && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-[#8C857B] shrink-0" />
                  <span>{card.event.organization}</span>
                </span>
              )}
              {card.event.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#8C857B] shrink-0" />
                  <span>{card.event.location}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Dates Row */}
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#57534E] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#8C857B]" />
            <span className="font-medium text-[#1C1917]">{card.dateLabel}</span>
          </span>
          {card.interval.isOngoing && (
            <span
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: card.colors.badgeFill,
                color: card.colors.badgeText,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: card.colors.accent }}
              />
              {contentStrings.ongoing}
            </span>
          )}
        </div>

        {/* Description, Highlights & Tags */}
        {(card.event.description ||
          (card.event.highlights && card.event.highlights.length > 0) ||
          (card.event.tags && card.event.tags.length > 0)) && (
          <div className="pt-2.5 border-t border-[#E6E1D8] space-y-2">
            {card.event.description && (
              <p className="text-[12.5px] text-[#57534E] leading-relaxed">
                {card.event.description}
              </p>
            )}
            {card.event.highlights && card.event.highlights.length > 0 && (
              <ul className="space-y-1 text-[12px] text-[#57534E] list-disc pl-4">
                {card.event.highlights.slice(0, 4).map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
            {card.event.tags && card.event.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {card.event.tags.slice(0, 6).map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-[#F4EFE6] text-[#57534E] text-[10.5px] font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer hint */}
        <div className="pt-1.5 flex items-center justify-end text-[11px] text-[#8C857B]">
          <span className="inline-flex items-center gap-1">
            <Pencil className="w-3 h-3" />
            {uiStrings.popover.clickToEdit}
          </span>
        </div>
      </div>
    </div>
  );
};

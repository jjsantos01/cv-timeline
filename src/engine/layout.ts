import {
  CategoryConfig,
  TimelineDensity,
  TimelineDocument,
  TimelineEvent,
  TimelineOrientation,
  TimelineSettings,
} from '../types/timeline';
import { EDITORIAL_TOKENS, computeCategoryColors, CategoryColorSet } from '../theme/editorial';
import { formatDateRange, NumericInterval, resolveEventInterval } from './dates';
import { measureTextWidth, wrapText } from './textMeasure';
import { getContentStrings } from '../i18n/contentLocale';

export interface LayoutTextLine {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  fill: string;
}

export interface HeaderLinkItem {
  label: string;
  href: string;
  x: number;
  y: number;
  width: number;
}

export interface LayoutHeader {
  paddingTop: number;
  nameLines: LayoutTextLine[];
  headlineLine?: LayoutTextLine;
  linkItems: HeaderLinkItem[];
  summaryLines: LayoutTextLine[];
  languagesLines: LayoutTextLine[];
  legendItems: Array<{
    categoryId: string;
    label: string;
    color: string;
    visible: boolean;
    x: number;
    y: number;
    width: number;
  }>;
  dividerY: number;
  bottomY: number;
}

export interface LayoutAxisTick {
  year: number;
  label: string;
  pos: number; // y in vertical, x in horizontal
}

export interface LayoutBreakSegment {
  startYear: number;
  endYear: number;
  startPos: number;
  endPos: number;
  midPos: number;
}

export interface LayoutLane {
  category: CategoryConfig;
  colors: CategoryColorSet;
  eventCount: number;
  // In vertical mode: x, width; In horizontal mode: y, height
  x: number;
  y: number;
  width: number;
  height: number;
  subLaneCount: number;
}

export interface LayoutCard {
  event: TimelineEvent;
  category: CategoryConfig;
  colors: CategoryColorSet;
  interval: NumericInterval;
  dateLabel: string;
  cardStyle: 'box';
  x: number;
  y: number;
  width: number;
  height: number;
  accentBar: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  extensionBar?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  ongoingDot?: {
    cx: number;
    cy: number;
    r: number;
  };
  textLines: LayoutTextLine[];
  subLaneIndex: number;
  subLaneSpan: number;
}

export interface TimelineLayout {
  orientation: TimelineOrientation;
  width: number;
  height: number;
  minYear: number;
  maxYear: number;
  header: LayoutHeader;
  axis: {
    x: number;
    y: number;
    length: number;
    ticks: LayoutAxisTick[];
    breaks: LayoutBreakSegment[];
    gridStart: number;
    gridEnd: number;
  };
  lanes: LayoutLane[];
  cards: LayoutCard[];
}

interface AxisSegment {
  yearStart: number;
  yearEnd: number;
  compressed: boolean;
  pxStart: number;
  pxEnd: number;
}

const DENSITY_CONFIG: Record<
  TimelineDensity,
  {
    vPxPerYear: number;
    vMinCardHeight: number;
    vLaneMinWidth: number;
    vSubColMinWidth: number;
    hPxPerYear: number;
    hMinCardWidth: number;
    hCardHeight: number;
    hSubRowGap: number;
  }
> = {
  compact: {
    vPxPerYear: 60,
    vMinCardHeight: 18,
    vLaneMinWidth: 230,
    vSubColMinWidth: 148,
    hPxPerYear: 72,
    hMinCardWidth: 76,
    hCardHeight: 56,
    hSubRowGap: 8,
  },
  balanced: {
    vPxPerYear: 84,
    vMinCardHeight: 20,
    vLaneMinWidth: 268,
    vSubColMinWidth: 168,
    hPxPerYear: 96,
    hMinCardWidth: 92,
    hCardHeight: 64,
    hSubRowGap: 10,
  },
  spacious: {
    vPxPerYear: 112,
    vMinCardHeight: 22,
    vLaneMinWidth: 300,
    vSubColMinWidth: 192,
    hPxPerYear: 128,
    hMinCardWidth: 112,
    hCardHeight: 74,
    hSubRowGap: 12,
  },
};

function buildAxisSegments(
  intervals: NumericInterval[],
  minYear: number,
  maxYear: number,
  pxPerYear: number,
  compressGaps: boolean,
  descending: boolean,
  breakPx: number
): {
  segments: AxisSegment[];
  totalPx: number;
  timeToPx: (t: number) => number;
  breaks: LayoutBreakSegment[];
} {
  // Determine which integer years [y, y+1) are active (have any event overlapping)
  const activeYears = new Set<number>();
  for (const iv of intervals) {
    const y0 = Math.floor(iv.startNum);
    const y1 = Math.floor(Math.max(iv.startNum, iv.endNum - 0.0001));
    for (let y = y0; y <= y1; y++) {
      activeYears.add(y);
    }
  }

  // Build list of year-long units in display order
  const years: number[] = [];
  if (descending) {
    for (let y = maxYear - 1; y >= minYear; y--) years.push(y);
  } else {
    for (let y = minYear; y < maxYear; y++) years.push(y);
  }

  // Identify contiguous empty runs of >= 3 years (excluding outer edges)
  const isYearEmpty = (y: number) =>
    !activeYears.has(y) && !activeYears.has(y - 1) && !activeYears.has(y + 1);

  const rawRuns: Array<{ startIdx: number; endIdx: number; compressed: boolean }> = [];
  if (compressGaps && years.length > 6) {
    let i = 0;
    while (i < years.length) {
      if (isYearEmpty(years[i]) && i > 0 && i < years.length - 1) {
        let j = i;
        while (j + 1 < years.length - 1 && isYearEmpty(years[j + 1])) {
          j++;
        }
        if (j - i + 1 >= 3) {
          rawRuns.push({ startIdx: i, endIdx: j, compressed: true });
          i = j + 1;
          continue;
        }
      }
      rawRuns.push({ startIdx: i, endIdx: i, compressed: false });
      i++;
    }
  } else {
    for (let i = 0; i < years.length; i++) {
      rawRuns.push({ startIdx: i, endIdx: i, compressed: false });
    }
  }

  // Merge adjacent uncompressed runs into contiguous linear segments
  const segments: AxisSegment[] = [];
  const breaks: LayoutBreakSegment[] = [];
  let cursor = 0;

  for (const run of rawRuns) {
    const firstYear = years[run.startIdx];
    const lastYear = years[run.endIdx];
    const yearStart = descending ? lastYear : firstYear;
    const yearEnd = descending ? firstYear + 1 : lastYear + 1;
    const span = yearEnd - yearStart;
    const segPx = run.compressed ? breakPx : span * pxPerYear;

    if (!run.compressed && segments.length > 0 && !segments[segments.length - 1].compressed) {
      const prev = segments[segments.length - 1];
      if (descending && prev.yearStart === yearEnd) {
        prev.yearStart = yearStart;
        prev.pxEnd = cursor + segPx;
        cursor += segPx;
        continue;
      }
      if (!descending && prev.yearEnd === yearStart) {
        prev.yearEnd = yearEnd;
        prev.pxEnd = cursor + segPx;
        cursor += segPx;
        continue;
      }
    }

    const seg: AxisSegment = {
      yearStart,
      yearEnd,
      compressed: run.compressed,
      pxStart: cursor,
      pxEnd: cursor + segPx,
    };
    segments.push(seg);
    if (run.compressed) {
      breaks.push({
        startYear: yearStart,
        endYear: yearEnd,
        startPos: seg.pxStart,
        endPos: seg.pxEnd,
        midPos: (seg.pxStart + seg.pxEnd) / 2,
      });
    }
    cursor += segPx;
  }

  const timeToPx = (t: number): number => {
    const clamped = Math.max(minYear, Math.min(maxYear, t));
    for (const seg of segments) {
      if (clamped >= seg.yearStart - 1e-6 && clamped <= seg.yearEnd + 1e-6) {
        const frac = (clamped - seg.yearStart) / (seg.yearEnd - seg.yearStart || 1);
        return descending
          ? seg.pxStart + (1 - frac) * (seg.pxEnd - seg.pxStart)
          : seg.pxStart + frac * (seg.pxEnd - seg.pxStart);
      }
    }
    return descending ? 0 : cursor;
  };

  return { segments, totalPx: cursor, timeToPx, breaks };
}

function buildHeaderLayout(
  doc: TimelineDocument,
  categories: CategoryConfig[],
  contentX: number,
  maxTextWidth: number,
  minCanvasWidth: number
): LayoutHeader {
  const paddingTop = 36;
  let y = paddingTop;

  const contentStrings = getContentStrings(doc.locale);
  const name = doc.profile.name.trim() || contentStrings.defaultTimelineTitle;
  const nameSize = 32;
  const nameWrap = wrapText(name, maxTextWidth, nameSize, 500, EDITORIAL_TOKENS.serifFont, 2);
  const nameLines: LayoutTextLine[] = nameWrap.lines.map((line, i) => ({
    text: line,
    x: contentX,
    y: y + 26 + i * 38,
    fontSize: nameSize,
    fontWeight: 500,
    fontFamily: EDITORIAL_TOKENS.serifFont,
    fill: EDITORIAL_TOKENS.ink,
  }));
  y += nameLines.length * 38 + 4;

  let headlineLine: LayoutTextLine | undefined;
  const headlineParts = [doc.profile.headline, doc.profile.location]
    .map((p) => p?.trim())
    .filter(Boolean) as string[];
  if (headlineParts.length > 0) {
    const headlineText = headlineParts.join('  ·  ');
    const hlWrap = wrapText(
      headlineText,
      maxTextWidth,
      13.5,
      500,
      EDITORIAL_TOKENS.sansFont,
      1
    );
    if (hlWrap.lines[0]) {
      headlineLine = {
        text: hlWrap.lines[0],
        x: contentX,
        y: y + 14,
        fontSize: 13.5,
        fontWeight: 500,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.inkSecondary,
      };
      y += 22;
    }
  }

  // Optional Contact Links Row
  const linkItems: HeaderLinkItem[] = [];
  const rawLinks = doc.profile.links;
  if (rawLinks) {
    const candidates: Array<{ label: string; href: string }> = [];
    if (rawLinks.email?.trim()) {
      const email = rawLinks.email.trim();
      candidates.push({ label: email, href: `mailto:${email}` });
    }
    if (rawLinks.linkedin?.trim()) {
      const href = /^https?:\/\//i.test(rawLinks.linkedin.trim())
        ? rawLinks.linkedin.trim()
        : `https://${rawLinks.linkedin.trim()}`;
      const display = href.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
      candidates.push({ label: display, href });
    }
    if (rawLinks.website?.trim()) {
      const href = /^https?:\/\//i.test(rawLinks.website.trim())
        ? rawLinks.website.trim()
        : `https://${rawLinks.website.trim()}`;
      const display = href.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
      candidates.push({ label: display, href });
    }

    if (candidates.length > 0) {
      let cx = contentX;
      let cy = y + 13;
      const maxRight = contentX + Math.min(maxTextWidth, 720);
      for (const cand of candidates) {
        const w = Math.ceil(measureTextWidth(cand.label, 11.5, 500, EDITORIAL_TOKENS.sansFont));
        if (cx + w > maxRight && cx > contentX) {
          cx = contentX;
          cy += 18;
        }
        linkItems.push({ label: cand.label, href: cand.href, x: cx, y: cy, width: w });
        cx += w + 18;
      }
      y = cy + 8;
    }
  }

  const summaryLines: LayoutTextLine[] = [];
  if (doc.profile.summary && doc.profile.summary.trim()) {
    y += 5;
    const sumWrap = wrapText(
      doc.profile.summary,
      Math.min(maxTextWidth, 680),
      13,
      400,
      EDITORIAL_TOKENS.sansFont,
      4
    );
    sumWrap.lines.forEach((line, i) => {
      summaryLines.push({
        text: line,
        x: contentX,
        y: y + 14 + i * 20,
        fontSize: 13,
        fontWeight: 400,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.inkSecondary,
      });
    });
    y += sumWrap.lines.length * 20 + 6;
  }

  const languagesLines: LayoutTextLine[] = [];
  if (doc.profile.languages && doc.profile.languages.length > 0) {
    const langPrefix = contentStrings.languagesPrefix;
    const langFormatted = doc.profile.languages
      .map((l) => (l.level ? `${l.name} (${l.level})` : l.name))
      .join(' · ');
    const langWrap = wrapText(
      `${langPrefix}${langFormatted}`,
      Math.min(maxTextWidth, 680),
      11.5,
      400,
      EDITORIAL_TOKENS.sansFont,
      2
    );
    langWrap.lines.forEach((line, i) => {
      languagesLines.push({
        text: line,
        x: contentX,
        y: y + 13 + i * 17,
        fontSize: 11.5,
        fontWeight: 400,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.inkMuted,
      });
    });
    if (languagesLines.length > 0) {
      y += languagesLines.length * 17 + 4;
    }
  }

  // Category legend pills
  y += 10;
  const legendItems: LayoutHeader['legendItems'] = [];
  let lx = contentX;
  let ly = y + 12;
  const legendMaxRight = Math.max(minCanvasWidth - 36, contentX + maxTextWidth);

  for (const cat of categories) {
    const labelW = measureTextWidth(cat.label, 11.5, 500, EDITORIAL_TOKENS.sansFont);
    const pillW = Math.ceil(labelW + 24);
    if (lx + pillW > legendMaxRight && lx > contentX) {
      lx = contentX;
      ly += 24;
    }
    legendItems.push({
      categoryId: cat.id,
      label: cat.label,
      color: cat.color,
      visible: cat.visible,
      x: lx,
      y: ly,
      width: pillW,
    });
    lx += pillW + 14;
  }

  const dividerY = ly + 22;
  const bottomY = dividerY + 24;

  return {
    paddingTop,
    nameLines,
    headlineLine,
    linkItems,
    summaryLines,
    languagesLines,
    legendItems,
    dividerY,
    bottomY,
  };
}

/**
 * Greedy interval coloring for non-overlapping sub-lanes.
 */
function assignSubLanes<T extends { visualStart: number; visualEnd: number }>(
  items: T[],
  gap: number
): { subLaneIndex: number[]; totalSubLanes: number } {
  const indexed = items.map((item, idx) => ({ item, idx }));
  indexed.sort((a, b) => a.item.visualStart - b.item.visualStart || a.item.visualEnd - b.item.visualEnd);

  const subLaneEnds: number[] = [];
  const result = new Array<number>(items.length).fill(0);

  for (const entry of indexed) {
    let placed = -1;
    for (let s = 0; s < subLaneEnds.length; s++) {
      if (subLaneEnds[s] + gap <= entry.item.visualStart + 0.1) {
        placed = s;
        subLaneEnds[s] = entry.item.visualEnd;
        break;
      }
    }
    if (placed === -1) {
      placed = subLaneEnds.length;
      subLaneEnds.push(entry.item.visualEnd);
    }
    result[entry.idx] = placed;
  }

  return { subLaneIndex: result, totalSubLanes: Math.max(1, subLaneEnds.length) };
}

function buildCardTextLines(
  title: string,
  organization: string | undefined,
  dateLabel: string,
  x: number,
  y: number,
  width: number,
  height: number,
  accentPadLeft: number,
  compactMode: boolean,
  hasOngoingDot: boolean
): LayoutTextLine[] {
  const padX = accentPadLeft + 10;
  const padRight = hasOngoingDot ? 22 : 10;
  const innerW = Math.max(40, width - padX - padRight);

  // Ultra-compact single-line card (18px - 31px tall)
  if (height < 32) {
    const fontSize = height < 24 ? 10.5 : 11.5;
    const titleWrap = wrapText(title, innerW, fontSize, 600, EDITORIAL_TOKENS.sansFont, 1);
    if (!titleWrap.lines[0]) return [];
    return [
      {
        text: titleWrap.lines[0],
        x: x + padX,
        y: y + height / 2 + fontSize * 0.35,
        fontSize,
        fontWeight: 600,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.ink,
      },
    ];
  }

  // Compact 2-line card (32px - 47px tall)
  if (height < 48) {
    const padY = 5;
    const titleSize = 11.5;
    const titleLH = 13.5;
    const metaSize = 10;
    const metaLH = 12;
    const lines: LayoutTextLine[] = [];
    let curY = y + padY;

    const titleWrap = wrapText(title, innerW, titleSize, 600, EDITORIAL_TOKENS.sansFont, 1);
    if (titleWrap.lines[0]) {
      lines.push({
        text: titleWrap.lines[0],
        x: x + padX,
        y: curY + titleSize,
        fontSize: titleSize,
        fontWeight: 600,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.ink,
      });
      curY += titleLH;
    }

    const remaining = y + height - padY - curY;
    if (organization && remaining >= metaLH) {
      curY += 1;
      const orgWrap = wrapText(organization, innerW, metaSize, 400, EDITORIAL_TOKENS.sansFont, 1);
      if (orgWrap.lines[0]) {
        lines.push({
          text: orgWrap.lines[0],
          x: x + padX,
          y: curY + metaSize,
          fontSize: metaSize,
          fontWeight: 400,
          fontFamily: EDITORIAL_TOKENS.sansFont,
          fill: EDITORIAL_TOKENS.inkSecondary,
        });
      }
    }
    return lines;
  }

  const padY = compactMode ? 7 : 9;
  const innerH = Math.max(18, height - padY * 2);

  const titleSize = 12.5;
  const titleLH = 15.5;
  const metaSize = 10.5;
  const metaLH = 13.5;
  const dateSize = 9.5;
  const dateLH = 12;

  const lines: LayoutTextLine[] = [];
  let curY = y + padY;

  const maxTitleLines = innerH >= 34 ? 2 : 1;
  const titleWrap = wrapText(title, innerW, titleSize, 600, EDITORIAL_TOKENS.sansFont, maxTitleLines);
  for (const tLine of titleWrap.lines) {
    if (curY + titleLH > y + height - 4 && lines.length > 0) break;
    lines.push({
      text: tLine,
      x: x + padX,
      y: curY + titleSize,
      fontSize: titleSize,
      fontWeight: 600,
      fontFamily: EDITORIAL_TOKENS.sansFont,
      fill: EDITORIAL_TOKENS.ink,
    });
    curY += titleLH;
  }

  const remainingAfterTitle = y + height - padY - curY;
  if (organization && remainingAfterTitle >= metaLH + 1) {
    curY += 2;
    const maxOrgLines = remainingAfterTitle >= 42 ? 2 : 1;
    const orgWrap = wrapText(
      organization,
      innerW,
      metaSize,
      400,
      EDITORIAL_TOKENS.sansFont,
      maxOrgLines
    );
    for (const oLine of orgWrap.lines) {
      if (curY + metaLH > y + height - 4) break;
      lines.push({
        text: oLine,
        x: x + padX,
        y: curY + metaSize,
        fontSize: metaSize,
        fontWeight: 400,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.inkSecondary,
      });
      curY += metaLH;
    }
  }

  const remainingAfterOrg = y + height - padY - curY;
  if (remainingAfterOrg >= dateLH + 3) {
    curY += 3;
    const dateWrap = wrapText(
      dateLabel,
      innerW,
      dateSize,
      500,
      EDITORIAL_TOKENS.sansFont,
      1
    );
    if (dateWrap.lines[0]) {
      lines.push({
        text: dateWrap.lines[0],
        x: x + padX,
        y: curY + dateSize,
        fontSize: dateSize,
        fontWeight: 500,
        fontFamily: EDITORIAL_TOKENS.sansFont,
        fill: EDITORIAL_TOKENS.inkMuted,
      });
    }
  }

  return lines;
}

/**
 * Splits shared transition months (`prev.end === next.start`, e.g. both `2018-04`)
 * at mid-month so sequential career/education steps stack sequentially instead of
 * opening an unnecessary parallel sub-lane.
 */
function adjustSameMonthHandoffs(
  resolvedEvents: Array<{
    event: TimelineEvent;
    category: CategoryConfig;
    interval: NumericInterval;
    dateLabel: string;
  }>
): void {
  const byCategory = new Map<string, typeof resolvedEvents>();
  for (const item of resolvedEvents) {
    const list = byCategory.get(item.category.id) ?? [];
    list.push(item);
    byCategory.set(item.category.id, list);
  }

  for (const list of byCategory.values()) {
    const monthStarts = new Set<string>();
    const monthEnds = new Set<string>();

    for (const { interval } of list) {
      if (interval.isPointMilestone) continue;
      monthStarts.add(interval.startPoint.raw);
      if (!interval.isOngoing) {
        monthEnds.add(interval.endPoint.raw);
      }
    }

    const handoffMonths = new Set<string>();
    for (const m of monthStarts) {
      if (monthEnds.has(m)) handoffMonths.add(m);
    }

    if (handoffMonths.size === 0) continue;

    for (const item of list) {
      const { interval } = item;
      if (interval.isPointMilestone) continue;

      let { startNum, endNum } = interval;
      if (handoffMonths.has(interval.startPoint.raw)) {
        startNum = interval.startPoint.year + (interval.startPoint.month - 0.5) / 12;
      }
      if (!interval.isOngoing && handoffMonths.has(interval.endPoint.raw)) {
        endNum = interval.endPoint.year + (interval.endPoint.month - 0.5) / 12;
      }

      if (endNum < startNum + 0.25 / 12) {
        endNum = startNum + 0.25 / 12;
      }
      item.interval = { ...interval, startNum, endNum };
    }
  }
}

export function computeTimelineLayout(
  doc: TimelineDocument,
  settings: TimelineSettings,
  referenceDate: Date = new Date()
): TimelineLayout {
  const visibleCategories = [...doc.categories]
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order);

  const categoryById = new Map(visibleCategories.map((c) => [c.id, c]));
  const visibleEvents = doc.events.filter((e) => categoryById.has(e.category));

  const resolvedEvents = visibleEvents.map((event) => ({
    event,
    category: categoryById.get(event.category)!,
    interval: resolveEventInterval(event.start, event.end, referenceDate),
    dateLabel: formatDateRange(event.start, event.end, doc.locale, referenceDate),
  }));

  adjustSameMonthHandoffs(resolvedEvents);

  let minYear = referenceDate.getFullYear() - 5;
  let maxYear = referenceDate.getFullYear() + 1;
  if (resolvedEvents.length > 0) {
    minYear = Math.floor(Math.min(...resolvedEvents.map((r) => r.interval.startNum)));
    maxYear = Math.ceil(Math.max(...resolvedEvents.map((r) => r.interval.endNum)));
    if (maxYear <= minYear) maxYear = minYear + 1;
  }

  const cfg = DENSITY_CONFIG[settings.density];

  if (settings.orientation === 'vertical') {
    return computeVerticalLayout(doc, visibleCategories, resolvedEvents, minYear, maxYear, settings, cfg);
  }
  return computeHorizontalLayout(doc, visibleCategories, resolvedEvents, minYear, maxYear, settings, cfg);
}

function computeVerticalLayout(
  doc: TimelineDocument,
  visibleCategories: CategoryConfig[],
  resolvedEvents: Array<{
    event: TimelineEvent;
    category: CategoryConfig;
    interval: NumericInterval;
    dateLabel: string;
  }>,
  minYear: number,
  maxYear: number,
  settings: TimelineSettings,
  cfg: (typeof DENSITY_CONFIG)['balanced']
): TimelineLayout {
  const descending = settings.sortDirection === 'desc';
  const marginX = 40;
  const yearAxisWidth = 58;
  const laneGap = 24;
  const subColGap = 8;

  const { segments, totalPx, timeToPx, breaks } = buildAxisSegments(
    resolvedEvents.map((r) => r.interval),
    minYear,
    maxYear,
    cfg.vPxPerYear,
    settings.compressGaps,
    descending,
    30
  );

  // First pass: assign sub-columns per lane using exact temporal spans
  const lanePrepared = visibleCategories.map((category) => {
    const items = resolvedEvents
      .filter((r) => r.category.id === category.id)
      .map((r) => {
        const yA = timeToPx(r.interval.startNum);
        const yB = timeToPx(r.interval.endNum);
        const rawTop = Math.min(yA, yB);
        const rawBottom = Math.max(yA, yB);
        const rawH = rawBottom - rawTop;

        // Small symmetric inset gives touching consecutive events a clean 3px visual gap
        // without overflowing into adjacent dates.
        const inset = rawH >= 16 ? 1.5 : 0.5;
        const exactTop = rawTop + inset;
        const exactBottom = Math.max(exactTop + 6, rawBottom - inset);
        const exactSpan = rawBottom - rawTop - inset * 2;

        let visualStart = exactTop;
        let visualEnd = exactBottom;
        if (exactSpan < cfg.vMinCardHeight) {
          // Expand ultra-short cards symmetrically around true midpoint so they stay centered on their dates
          const mid = (rawTop + rawBottom) / 2;
          visualStart = mid - cfg.vMinCardHeight / 2;
          visualEnd = mid + cfg.vMinCardHeight / 2;
        }

        return {
          ...r,
          rawTop,
          rawBottom,
          exactTop,
          exactBottom,
          visualStart,
          visualEnd,
        };
      });

    const { subLaneIndex, totalSubLanes } = assignSubLanes(items, 0);
    const neededWidth =
      totalSubLanes === 1
        ? cfg.vLaneMinWidth
        : Math.max(
            cfg.vLaneMinWidth,
            totalSubLanes * cfg.vSubColMinWidth + (totalSubLanes - 1) * subColGap
          );

    return { category, items, subLaneIndex, totalSubLanes, width: neededWidth };
  });

  const lanesTotalWidth =
    lanePrepared.reduce((acc, l) => acc + l.width, 0) +
    Math.max(0, lanePrepared.length - 1) * laneGap;
  const contentWidth = Math.max(760, yearAxisWidth + lanesTotalWidth);
  const totalWidth = marginX * 2 + contentWidth;

  const header = buildHeaderLayout(
    doc,
    [...doc.categories].sort((a, b) => a.order - b.order),
    marginX,
    contentWidth,
    totalWidth
  );
  const laneHeaderHeight = 30;
  const axisStartY = header.bottomY + laneHeaderHeight;

  // Compute max card bottom in case an event at the bottom expanded past totalPx
  let maxCardBottom = totalPx;
  for (const l of lanePrepared) {
    for (const item of l.items) {
      if (item.visualEnd > maxCardBottom) maxCardBottom = item.visualEnd;
    }
  }
  const axisLength = Math.max(totalPx, maxCardBottom + 12);

  // Position lanes horizontally
  let curLaneX = marginX + yearAxisWidth;
  // Distribute extra space evenly if contentWidth > natural width
  const extraSpace = contentWidth - yearAxisWidth - lanesTotalWidth;
  const extraPerLane = lanePrepared.length > 0 ? extraSpace / lanePrepared.length : 0;

  const lanes: LayoutLane[] = [];
  const cards: LayoutCard[] = [];

  for (const lp of lanePrepared) {
    const laneW = lp.width + extraPerLane;
    const colors = computeCategoryColors(lp.category.color);

    lanes.push({
      category: lp.category,
      colors,
      eventCount: lp.items.length,
      x: curLaneX,
      y: header.bottomY,
      width: laneW,
      height: laneHeaderHeight + axisLength,
      subLaneCount: lp.totalSubLanes,
    });

    const subColW =
      (laneW - (lp.totalSubLanes - 1) * subColGap) / Math.max(1, lp.totalSubLanes);

    lp.items.forEach((item, idx) => {
      const subIdx = lp.subLaneIndex[idx];
      // Expand horizontally across adjacent free sub-columns when unblocked
      let span = 1;
      for (let nextCol = subIdx + 1; nextCol < lp.totalSubLanes; nextCol++) {
        const blocked = lp.items.some((other, otherIdx) => {
          if (lp.subLaneIndex[otherIdx] !== nextCol) return false;
          return !(
            other.visualEnd <= item.visualStart + 0.1 ||
            item.visualEnd <= other.visualStart + 0.1
          );
        });
        if (blocked) break;
        span++;
      }

      const cardX = curLaneX + subIdx * (subColW + subColGap);
      const cardW = span * subColW + (span - 1) * subColGap;
      const cardY = axisStartY + item.visualStart;
      const cardH = item.visualEnd - item.visualStart;

      const accentW = 3;
      const textLines = buildCardTextLines(
        item.event.title,
        item.event.organization,
        item.dateLabel,
        cardX,
        cardY,
        cardW,
        cardH,
        accentW,
        settings.density === 'compact',
        item.interval.isOngoing
      );

      cards.push({
        event: item.event,
        category: lp.category,
        colors,
        interval: item.interval,
        dateLabel: item.dateLabel,
        cardStyle: 'box',
        x: cardX,
        y: cardY,
        width: cardW,
        height: cardH,
        accentBar: {
          x: cardX,
          y: axisStartY + item.exactTop,
          width: accentW,
          height: Math.max(6, item.exactBottom - item.exactTop),
        },
        ongoingDot: item.interval.isOngoing
          ? { cx: cardX + cardW - 10, cy: cardY + Math.min(11, cardH / 2), r: 3 }
          : undefined,
        textLines,
        subLaneIndex: subIdx,
        subLaneSpan: span,
      });
    });

    curLaneX += laneW + laneGap;
  }

  // Year ticks along vertical axis
  const ticks: LayoutAxisTick[] = [];
  const seenTickYears = new Set<number>();
  for (const seg of segments) {
    if (seg.compressed) continue;
    for (let y = seg.yearStart; y <= seg.yearEnd; y++) {
      if (seenTickYears.has(y)) continue;
      seenTickYears.add(y);
      ticks.push({
        year: y,
        label: String(y),
        pos: axisStartY + timeToPx(y),
      });
    }
  }
  ticks.sort((a, b) => a.pos - b.pos);

  const shiftedBreaks: LayoutBreakSegment[] = breaks.map((b) => ({
    ...b,
    startPos: axisStartY + b.startPos,
    endPos: axisStartY + b.endPos,
    midPos: axisStartY + b.midPos,
  }));

  const totalHeight = axisStartY + axisLength + 44;

  return {
    orientation: 'vertical',
    width: totalWidth,
    height: totalHeight,
    minYear,
    maxYear,
    header,
    axis: {
      x: marginX,
      y: axisStartY,
      length: axisLength,
      ticks,
      breaks: shiftedBreaks,
      gridStart: marginX + yearAxisWidth - 8,
      gridEnd: totalWidth - marginX,
    },
    lanes,
    cards,
  };
}

function computeHorizontalLayout(
  doc: TimelineDocument,
  visibleCategories: CategoryConfig[],
  resolvedEvents: Array<{
    event: TimelineEvent;
    category: CategoryConfig;
    interval: NumericInterval;
    dateLabel: string;
  }>,
  minYear: number,
  maxYear: number,
  settings: TimelineSettings,
  cfg: (typeof DENSITY_CONFIG)['balanced']
): TimelineLayout {
  // Horizontal timelines read naturally oldest -> newest (left -> right), unless reversed
  const descending = settings.sortDirection === 'desc' ? false : true;
  // Wait: let's honor sortDirection explicitly: 'asc' (default for horizontal) = oldest left, 'desc' = newest left
  const isRightToLeftOldest = settings.sortDirection === 'desc';

  const marginX = 40;
  const bandLabelWidth = 152;
  const bandPadY = 14;
  const subRowGap = cfg.hSubRowGap;

  const { segments, totalPx, timeToPx, breaks } = buildAxisSegments(
    resolvedEvents.map((r) => r.interval),
    minYear,
    maxYear,
    cfg.hPxPerYear,
    settings.compressGaps,
    isRightToLeftOldest,
    44
  );

  // Assign sub-rows per horizontal category band without distorting temporal widths
  let maxRightEdge = totalPx;
  const lanePrepared = visibleCategories.map((category) => {
    const items = resolvedEvents
      .filter((r) => r.category.id === category.id)
      .map((r) => {
        const xA = timeToPx(r.interval.startNum);
        const xB = timeToPx(r.interval.endNum);
        const rawLeft = Math.min(xA, xB);
        const rawRight = Math.max(xA, xB);
        const rawW = rawRight - rawLeft;

        const inset = rawW >= 16 ? 1.5 : 0.5;
        const exactLeft = rawLeft + inset;
        const exactW = Math.max(8, rawW - inset * 2);
        const isExtended = exactW < cfg.hMinCardWidth;

        let visualW = exactW;
        if (isExtended) {
          const maxBoxInnerW = 148;
          const tWrap = wrapText(r.event.title, maxBoxInnerW, 12, 600, EDITORIAL_TOKENS.sansFont, 2);
          const oWrap = r.event.organization
            ? wrapText(r.event.organization, maxBoxInnerW, 10.5, 400, EDITORIAL_TOKENS.sansFont, 1)
            : { lines: [] as string[] };
          const allLines = [
            ...tWrap.lines.map((l) => measureTextWidth(l, 12, 600, EDITORIAL_TOKENS.sansFont)),
            ...oWrap.lines.map((l) => measureTextWidth(l, 10.5, 400, EDITORIAL_TOKENS.sansFont)),
          ];
          const maxLineW = allLines.length > 0 ? Math.max(...allLines) : 64;
          visualW = Math.max(exactW, Math.min(172, Math.max(96, Math.ceil(maxLineW) + 24)));
        }

        const visualRight = exactLeft + visualW;
        if (visualRight > maxRightEdge) maxRightEdge = visualRight;
        return {
          ...r,
          exactLeft,
          exactW,
          isExtended,
          visualStart: exactLeft,
          visualEnd: visualRight,
        };
      });

    const { subLaneIndex, totalSubLanes } = assignSubLanes(items, 0);
    const bandHeight =
      bandPadY * 2 +
      totalSubLanes * cfg.hCardHeight +
      Math.max(0, totalSubLanes - 1) * subRowGap;

    return { category, items, subLaneIndex, totalSubLanes, height: bandHeight };
  });

  const axisLength = Math.max(720, maxRightEdge + 24);
  const contentWidth = bandLabelWidth + axisLength;
  const totalWidth = marginX * 2 + contentWidth;
  const header = buildHeaderLayout(
    doc,
    [...doc.categories].sort((a, b) => a.order - b.order),
    marginX,
    contentWidth,
    totalWidth
  );

  const axisStartX = marginX + bandLabelWidth;
  const axisHeaderHeight = 32;
  const bandsStartY = header.bottomY + axisHeaderHeight;

  let curBandY = bandsStartY;
  const lanes: LayoutLane[] = [];
  const cards: LayoutCard[] = [];

  for (const lp of lanePrepared) {
    const colors = computeCategoryColors(lp.category.color);
    lanes.push({
      category: lp.category,
      colors,
      eventCount: lp.items.length,
      x: marginX,
      y: curBandY,
      width: contentWidth,
      height: lp.height,
      subLaneCount: lp.totalSubLanes,
    });

    lp.items.forEach((item, idx) => {
      const rowIdx = lp.subLaneIndex[idx];
      const cardX = axisStartX + item.visualStart;
      const cardW = item.visualEnd - item.visualStart;
      const cardY = curBandY + bandPadY + rowIdx * (cfg.hCardHeight + subRowGap);
      const cardH = cfg.hCardHeight;

      const textLines = buildCardTextLines(
        item.event.title,
        item.event.organization,
        item.dateLabel,
        cardX,
        cardY + 3,
        cardW,
        cardH - 3,
        0,
        settings.density === 'compact',
        item.interval.isOngoing
      );

      cards.push({
        event: item.event,
        category: lp.category,
        colors,
        interval: item.interval,
        dateLabel: item.dateLabel,
        cardStyle: 'box',
        x: cardX,
        y: cardY,
        width: cardW,
        height: cardH,
        accentBar: {
          x: cardX,
          y: cardY,
          width: Math.min(cardW, item.exactW),
          height: 3.5,
        },
        extensionBar:
          item.isExtended && cardW > item.exactW
            ? {
                x: cardX + item.exactW,
                y: cardY,
                width: cardW - item.exactW,
                height: 3.5,
              }
            : undefined,
        ongoingDot: item.interval.isOngoing
          ? { cx: cardX + cardW - 10, cy: cardY + 12, r: 3 }
          : undefined,
        textLines,
        subLaneIndex: rowIdx,
        subLaneSpan: 1,
      });
    });

    curBandY += lp.height;
  }

  const ticks: LayoutAxisTick[] = [];
  const seenTickYears = new Set<number>();
  for (const seg of segments) {
    if (seg.compressed) continue;
    for (let y = seg.yearStart; y <= seg.yearEnd; y++) {
      if (seenTickYears.has(y)) continue;
      seenTickYears.add(y);
      ticks.push({
        year: y,
        label: String(y),
        pos: axisStartX + timeToPx(y),
      });
    }
  }
  ticks.sort((a, b) => a.pos - b.pos);

  const shiftedBreaks: LayoutBreakSegment[] = breaks.map((b) => ({
    ...b,
    startPos: axisStartX + b.startPos,
    endPos: axisStartX + b.endPos,
    midPos: axisStartX + b.midPos,
  }));

  const totalHeight = Math.max(curBandY + 36, header.bottomY + 160);
  void descending; // referenced above via isRightToLeftOldest

  return {
    orientation: 'horizontal',
    width: totalWidth,
    height: totalHeight,
    minYear,
    maxYear,
    header,
    axis: {
      x: axisStartX,
      y: header.bottomY,
      length: axisLength,
      ticks,
      breaks: shiftedBreaks,
      gridStart: bandsStartY,
      gridEnd: curBandY,
    },
    lanes,
    cards,
  };
}

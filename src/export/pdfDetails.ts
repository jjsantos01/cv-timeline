import { jsPDF } from 'jspdf';
import {
  CategoryConfig,
  TimelineDocument,
  TimelineEvent,
  TimelineLocale,
} from '../types/timeline';
import {
  CategoryColorSet,
  computeCategoryColors,
  EDITORIAL_TOKENS,
} from '../theme/editorial';
import { formatDateRange, formatDuration, resolveEventInterval } from '../engine/dates';
import { sanitizePdfText } from '../render/svgBuilder';

export interface PdfDetailItem {
  event: TimelineEvent;
  category: CategoryConfig;
  colors: CategoryColorSet;
  dateLabel: string;
  durationLabel: string;
  isOngoing: boolean;
  startNum: number;
  endNum: number;
  title: string;
  metaLine?: string;
  description?: string;
  highlights: string[];
  tags: string[];
  urlDisplay?: string;
  urlHref?: string;
}

export interface PdfDetailSection {
  category: CategoryConfig;
  colors: CategoryColorSet;
  items: PdfDetailItem[];
}

export interface PdfDetailAnchor {
  page: number;
  y: number;
}

export interface PdfTextMeasurer {
  getTextWidth(
    text: string,
    fontFamily: 'Newsreader' | 'Plus Jakarta Sans',
    style: 'normal' | 'bold',
    fontSize: number
  ): number;
  splitText(
    text: string,
    maxWidth: number,
    fontFamily: 'Newsreader' | 'Plus Jakarta Sans',
    style: 'normal' | 'bold',
    fontSize: number
  ): string[];
}

interface MeasuredTagRow {
  tags: Array<{ text: string; width: number; xOffset: number }>;
}

interface MeasuredCard {
  item: PdfDetailItem;
  width: number;
  height: number;
  categoryPillText: string;
  categoryPillW: number;
  durationPillW: number;
  titleLines: string[];
  metaLines: string[];
  dateText: string;
  dateWidth: number;
  ongoingLabel?: string;
  ongoingPillW: number;
  hasBody: boolean;
  descriptionLines: string[];
  highlightBlocks: string[][];
  tagRows: MeasuredTagRow[];
  urlText?: string;
}

interface MeasuredSection {
  section: PdfDetailSection;
  cards: MeasuredCard[];
  headerHeight: number;
  totalHeight: number;
}

const CARD_PAD_X = 14;
const CARD_ACCENT_H = 2.5;
const CARD_PAD_TOP = 9;
const CARD_PAD_BOTTOM = 9;
const PILL_H = 14;
const TITLE_FS = 10.6;
const TITLE_LH = 13.8;
const META_FS = 8.6;
const META_LH = 11.6;
const DATE_FS = 8.4;
const DATE_LH = 12;
const DESC_FS = 8.5;
const DESC_LH = 12.2;
const HIGHLIGHT_FS = 8.2;
const HIGHLIGHT_LH = 11.6;
const TAG_FS = 7.3;
const TAG_H = 13;
const TAG_GAP_X = 4.5;
const TAG_GAP_Y = 4;
const URL_FS = 7.8;
const URL_LH = 11.2;

const CARD_GAP = 9.5;
const SECTION_HEADER_H = 26;
const SECTION_GAP = 18;

function clean(str: string | undefined): string {
  if (!str) return '';
  return sanitizePdfText(str);
}

function formatUrlDisplay(rawUrl: string): { display: string; href: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const display = clean(href.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, ''));
  if (!display) return null;
  return { display, href };
}

/**
 * Groups visible timeline events by visible category (in category order),
 * sorted reverse-chronologically inside each category for linear ATS & human reading.
 */
export function buildDetailSections(
  doc: TimelineDocument,
  referenceDate: Date = new Date()
): PdfDetailSection[] {
  const visibleCategories = [...doc.categories]
    .filter((c) => c.visible)
    .sort((a, b) => a.order - b.order);

  const sections: PdfDetailSection[] = [];

  for (const category of visibleCategories) {
    const colors = computeCategoryColors(category.color);
    const catEvents = doc.events.filter((e) => e.category === category.id);
    if (catEvents.length === 0) continue;

    const items: PdfDetailItem[] = catEvents
      .map((event) => {
        const interval = resolveEventInterval(event.start, event.end, referenceDate);
        const dateLabel = clean(formatDateRange(event.start, event.end, doc.locale, referenceDate));
        const durationLabel = clean(
          formatDuration(event.start, event.end, doc.locale, referenceDate)
        );
        const org = clean(event.organization);
        const loc = clean(event.location);
        const metaParts = [org, loc].filter(Boolean);
        const metaLine = metaParts.length > 0 ? metaParts.join('  ·  ') : undefined;
        const description = clean(event.description) || undefined;
        const highlights = (event.highlights ?? []).map((h) => clean(h)).filter(Boolean);
        const tags = (event.tags ?? []).map((t) => clean(t)).filter(Boolean);
        const urlInfo = event.url ? formatUrlDisplay(event.url) : null;

        return {
          event,
          category,
          colors,
          dateLabel,
          durationLabel,
          isOngoing: interval.isOngoing,
          startNum: interval.startNum,
          endNum: interval.endNum,
          title: clean(event.title) || 'Evento',
          metaLine,
          description,
          highlights,
          tags,
          urlDisplay: urlInfo?.display,
          urlHref: urlInfo?.href,
        };
      })
      .sort((a, b) => {
        if (a.isOngoing !== b.isOngoing) return a.isOngoing ? -1 : 1;
        if (Math.abs(b.endNum - a.endNum) > 1e-4) return b.endNum - a.endNum;
        return b.startNum - a.startNum;
      });

    sections.push({ category, colors, items });
  }

  return sections;
}

export function createJsPdfTextMeasurer(pdf: jsPDF): PdfTextMeasurer {
  return {
    getTextWidth(text, fontFamily, style, fontSize) {
      pdf.setFont(fontFamily, style);
      pdf.setFontSize(fontSize);
      return pdf.getTextWidth(text);
    },
    splitText(text, maxWidth, fontFamily, style, fontSize) {
      pdf.setFont(fontFamily, style);
      pdf.setFontSize(fontSize);
      const safeMax = Math.max(24, maxWidth);
      const raw = pdf.splitTextToSize(text, safeMax) as string[];
      return raw.filter((line) => line.length > 0);
    },
  };
}

function truncateToWidth(
  text: string,
  maxWidth: number,
  measurer: PdfTextMeasurer,
  fontFamily: 'Newsreader' | 'Plus Jakarta Sans',
  style: 'normal' | 'bold',
  fontSize: number
): string {
  if (measurer.getTextWidth(text, fontFamily, style, fontSize) <= maxWidth) return text;
  let cut = text;
  while (
    cut.length > 1 &&
    measurer.getTextWidth(`${cut}...`, fontFamily, style, fontSize) > maxWidth
  ) {
    cut = cut.slice(0, -1).trimEnd();
  }
  return `${cut}...`;
}

function measureCard(
  item: PdfDetailItem,
  cardWidth: number,
  locale: TimelineLocale,
  measurer: PdfTextMeasurer
): MeasuredCard {
  const innerW = Math.max(120, cardWidth - CARD_PAD_X * 2);

  // Row 1: Category pill (left) + Duration pill (right)
  const durationTextW = measurer.getTextWidth(
    item.durationLabel,
    'Plus Jakarta Sans',
    'bold',
    7.4
  );
  const durationPillW = durationTextW + 13;

  const maxCatPillW = Math.max(60, innerW - durationPillW - 10);
  const rawCatLabel = clean(item.category.label);
  const categoryPillText = truncateToWidth(
    rawCatLabel,
    Math.max(30, maxCatPillW - 18),
    measurer,
    'Plus Jakarta Sans',
    'bold',
    7.4
  );
  const categoryPillW =
    measurer.getTextWidth(categoryPillText, 'Plus Jakarta Sans', 'bold', 7.4) + 18;

  // Row 2: Title
  const titleLines = measurer.splitText(item.title, innerW, 'Plus Jakarta Sans', 'bold', TITLE_FS);

  // Row 3: Organization · Location
  const metaLines = item.metaLine
    ? measurer.splitText(item.metaLine, innerW, 'Plus Jakarta Sans', 'normal', META_FS)
    : [];

  // Row 4: Dates + Ongoing pill
  const dateText = item.dateLabel;
  const dateWidth = measurer.getTextWidth(dateText, 'Plus Jakarta Sans', 'bold', DATE_FS);
  const ongoingLabel = item.isOngoing ? (locale === 'es' ? 'En curso' : 'Ongoing') : undefined;
  const ongoingPillW = ongoingLabel
    ? measurer.getTextWidth(ongoingLabel, 'Plus Jakarta Sans', 'bold', 7.0) + 16
    : 0;

  // Body (Description, Highlights, Tags, URL)
  const descriptionLines = item.description
    ? measurer.splitText(item.description, innerW, 'Plus Jakarta Sans', 'normal', DESC_FS)
    : [];

  const highlightIndent = 9.5;
  const highlightBlocks = item.highlights.map((h) =>
    measurer.splitText(h, innerW - highlightIndent, 'Plus Jakarta Sans', 'normal', HIGHLIGHT_FS)
  );

  // Tags flow wrapping
  const tagRows: MeasuredTagRow[] = [];
  if (item.tags.length > 0) {
    let currentRow: MeasuredTagRow = { tags: [] };
    let cursorX = 0;
    for (const rawTag of item.tags) {
      const tagText = truncateToWidth(
        rawTag,
        innerW - 12,
        measurer,
        'Plus Jakarta Sans',
        'bold',
        TAG_FS
      );
      const pillW = measurer.getTextWidth(tagText, 'Plus Jakarta Sans', 'bold', TAG_FS) + 12;
      if (cursorX > 0 && cursorX + pillW > innerW) {
        tagRows.push(currentRow);
        currentRow = { tags: [] };
        cursorX = 0;
      }
      currentRow.tags.push({ text: tagText, width: pillW, xOffset: cursorX });
      cursorX += pillW + TAG_GAP_X;
    }
    if (currentRow.tags.length > 0) {
      tagRows.push(currentRow);
    }
  }

  const urlText = item.urlDisplay
    ? truncateToWidth(item.urlDisplay, innerW, measurer, 'Plus Jakarta Sans', 'bold', URL_FS)
    : undefined;

  const hasBody =
    descriptionLines.length > 0 ||
    highlightBlocks.length > 0 ||
    tagRows.length > 0 ||
    Boolean(urlText);

  // Sum exact vertical height
  let h = CARD_ACCENT_H + CARD_PAD_TOP;
  h += PILL_H;
  h += 6.5;
  h += titleLines.length * TITLE_LH;

  if (metaLines.length > 0) {
    h += 2;
    h += metaLines.length * META_LH;
  }

  h += 4.5;
  const ongoingWraps = Boolean(ongoingLabel && dateWidth + 6 + ongoingPillW > innerW);
  h += DATE_LH + (ongoingWraps ? 14 : 0);

  if (hasBody) {
    h += 6.5;
    h += 0.6;
    h += 6.5;

    let bodyParts = 0;
    if (descriptionLines.length > 0) {
      h += descriptionLines.length * DESC_LH;
      bodyParts++;
    }
    if (highlightBlocks.length > 0) {
      if (bodyParts > 0) h += 4.5;
      highlightBlocks.forEach((lines, idx) => {
        h += lines.length * HIGHLIGHT_LH;
        if (idx < highlightBlocks.length - 1) h += 2.5;
      });
      bodyParts++;
    }
    if (tagRows.length > 0) {
      if (bodyParts > 0) h += 5.5;
      h += tagRows.length * TAG_H + Math.max(0, tagRows.length - 1) * TAG_GAP_Y;
      bodyParts++;
    }
    if (urlText) {
      if (bodyParts > 0) h += 5;
      h += URL_LH;
    }
  }

  h += CARD_PAD_BOTTOM;

  return {
    item,
    width: cardWidth,
    height: h,
    categoryPillText,
    categoryPillW,
    durationPillW,
    titleLines,
    metaLines,
    dateText,
    dateWidth,
    ongoingLabel,
    ongoingPillW,
    hasBody,
    descriptionLines,
    highlightBlocks,
    tagRows,
    urlText,
  };
}

/**
 * Measures a clean single-column ATS-friendly editorial card layout spanning the page width.
 */
export function measureDetailLayout(
  sections: PdfDetailSection[],
  usableWidth: number,
  locale: TimelineLocale,
  measurer: PdfTextMeasurer
): {
  columns: 1;
  cardWidth: number;
  sections: MeasuredSection[];
  totalBodyHeight: number;
} {
  const cardWidth = Math.max(240, usableWidth);

  const measuredSections: MeasuredSection[] = sections.map((section) => {
    const cards = section.items.map((item) => measureCard(item, cardWidth, locale, measurer));
    const cardsHeight = cards.reduce(
      (sum, card, idx) => sum + card.height + (idx < cards.length - 1 ? CARD_GAP : 0),
      0
    );
    const totalHeight = SECTION_HEADER_H + cardsHeight;
    return {
      section,
      cards,
      headerHeight: SECTION_HEADER_H,
      totalHeight,
    };
  });

  const totalBodyHeight = measuredSections.reduce(
    (sum, s, idx) => sum + s.totalHeight + (idx < measuredSections.length - 1 ? SECTION_GAP : 0),
    0
  );

  return { columns: 1, cardWidth, sections: measuredSections, totalBodyHeight };
}

function drawSectionHeader(
  pdf: jsPDF,
  section: PdfDetailSection,
  x: number,
  y: number,
  width: number,
  locale: TimelineLocale
): void {
  const dotY = y + 10;
  pdf.setFillColor(section.colors.accent);
  pdf.circle(x + 4, dotY, 3.6, 'F');

  const label = clean(section.category.label);
  pdf.setFont('Newsreader', 'bold');
  pdf.setFontSize(14.5);
  pdf.setTextColor(EDITORIAL_TOKENS.ink);
  pdf.text(label, x + 13, y + 14);

  const count = section.items.length;
  const countLabel =
    locale === 'es'
      ? `${count} ${count === 1 ? 'hito' : 'hitos'}`
      : `${count} ${count === 1 ? 'item' : 'items'}`;
  pdf.setFont('Plus Jakarta Sans', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(EDITORIAL_TOKENS.inkMuted);
  pdf.text(countLabel, x + width, y + 13.5, { align: 'right' });

  pdf.setDrawColor(EDITORIAL_TOKENS.hairlineStrong);
  pdf.setLineWidth(0.7);
  pdf.line(x, y + 19, x + width, y + 19);
}

function drawDetailCard(pdf: jsPDF, card: MeasuredCard, x: number, y: number): void {
  const { item, width, height } = card;
  const innerW = width - CARD_PAD_X * 2;

  // Card white background + subtle hairline border
  pdf.setFillColor(EDITORIAL_TOKENS.cardBg);
  pdf.setDrawColor(EDITORIAL_TOKENS.hairline);
  pdf.setLineWidth(0.75);
  pdf.roundedRect(x, y, width, height, 4.5, 4.5, 'FD');

  // Top accent bar matching EventPopover style
  pdf.setFillColor(item.colors.accent);
  pdf.roundedRect(x + 2, y + 0.35, width - 4, CARD_ACCENT_H, 1.25, 1.25, 'F');

  let curY = y + CARD_ACCENT_H + CARD_PAD_TOP;

  // Row 1: Category Pill (left) + Duration Pill (right)
  pdf.setFillColor(item.colors.badgeFill);
  pdf.roundedRect(x + CARD_PAD_X, curY, card.categoryPillW, PILL_H, 7, 7, 'F');
  pdf.setFillColor(item.colors.accent);
  pdf.circle(x + CARD_PAD_X + 7, curY + PILL_H / 2, 2.0, 'F');
  pdf.setFont('Plus Jakarta Sans', 'bold');
  pdf.setFontSize(7.4);
  pdf.setTextColor(item.colors.badgeText);
  pdf.text(card.categoryPillText, x + CARD_PAD_X + 12.2, curY + 9.5);

  const durX = x + width - CARD_PAD_X - card.durationPillW;
  pdf.setFillColor(EDITORIAL_TOKENS.paperWarm);
  pdf.roundedRect(durX, curY, card.durationPillW, PILL_H, 7, 7, 'F');
  pdf.setFont('Plus Jakarta Sans', 'bold');
  pdf.setFontSize(7.4);
  pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
  pdf.text(item.durationLabel, durX + card.durationPillW / 2, curY + 9.5, { align: 'center' });

  curY += PILL_H + 6.5;

  // Row 2: Title
  pdf.setFont('Plus Jakarta Sans', 'bold');
  pdf.setFontSize(TITLE_FS);
  pdf.setTextColor(EDITORIAL_TOKENS.ink);
  for (const line of card.titleLines) {
    pdf.text(line, x + CARD_PAD_X, curY + TITLE_FS * 0.85);
    curY += TITLE_LH;
  }

  // Row 3: Organization · Location
  if (card.metaLines.length > 0) {
    curY += 2;
    pdf.setFont('Plus Jakarta Sans', 'normal');
    pdf.setFontSize(META_FS);
    pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
    for (const line of card.metaLines) {
      pdf.text(line, x + CARD_PAD_X, curY + META_FS * 0.85);
      curY += META_LH;
    }
  }

  // Row 4: Dates + Optional Ongoing Pill
  curY += 4.5;
  pdf.setFont('Plus Jakarta Sans', 'bold');
  pdf.setFontSize(DATE_FS);
  pdf.setTextColor(EDITORIAL_TOKENS.ink);
  pdf.text(card.dateText, x + CARD_PAD_X, curY + DATE_FS * 0.9);

  const ongoingWraps = Boolean(
    card.ongoingLabel && card.dateWidth + 6 + card.ongoingPillW > innerW
  );
  if (card.ongoingLabel) {
    const pillX = ongoingWraps ? x + CARD_PAD_X : x + CARD_PAD_X + card.dateWidth + 6;
    const pillY = ongoingWraps ? curY + DATE_LH + 1 : curY - 1.2;
    pdf.setFillColor(item.colors.badgeFill);
    pdf.roundedRect(pillX, pillY, card.ongoingPillW, 11.5, 3, 3, 'F');
    pdf.setFillColor(item.colors.accent);
    pdf.circle(pillX + 5.5, pillY + 5.75, 1.7, 'F');
    pdf.setFont('Plus Jakarta Sans', 'bold');
    pdf.setFontSize(7.0);
    pdf.setTextColor(item.colors.badgeText);
    pdf.text(card.ongoingLabel, pillX + 10, pillY + 8.0);
  }
  curY += DATE_LH + (ongoingWraps ? 14 : 0);

  // Body (Description, Highlights, Tags, URL)
  if (card.hasBody) {
    curY += 6.5;
    pdf.setDrawColor(EDITORIAL_TOKENS.hairline);
    pdf.setLineWidth(0.6);
    pdf.line(x + CARD_PAD_X, curY, x + width - CARD_PAD_X, curY);
    curY += 7.1;

    let bodyParts = 0;

    if (card.descriptionLines.length > 0) {
      pdf.setFont('Plus Jakarta Sans', 'normal');
      pdf.setFontSize(DESC_FS);
      pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
      for (const line of card.descriptionLines) {
        pdf.text(line, x + CARD_PAD_X, curY + DESC_FS * 0.85);
        curY += DESC_LH;
      }
      bodyParts++;
    }

    if (card.highlightBlocks.length > 0) {
      if (bodyParts > 0) curY += 4.5;
      const bulletIndent = 9.5;
      pdf.setFont('Plus Jakarta Sans', 'normal');
      pdf.setFontSize(HIGHLIGHT_FS);
      card.highlightBlocks.forEach((lines, idx) => {
        pdf.setFillColor(item.colors.accent);
        pdf.circle(x + CARD_PAD_X + 3, curY + HIGHLIGHT_FS * 0.55, 1.4, 'F');
        pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
        for (const line of lines) {
          pdf.text(line, x + CARD_PAD_X + bulletIndent, curY + HIGHLIGHT_FS * 0.85);
          curY += HIGHLIGHT_LH;
        }
        if (idx < card.highlightBlocks.length - 1) curY += 2.5;
      });
      bodyParts++;
    }

    if (card.tagRows.length > 0) {
      if (bodyParts > 0) curY += 5.5;
      card.tagRows.forEach((tRow, rowIdx) => {
        for (const tag of tRow.tags) {
          const tx = x + CARD_PAD_X + tag.xOffset;
          pdf.setFillColor(EDITORIAL_TOKENS.paperWarm);
          pdf.roundedRect(tx, curY, tag.width, TAG_H, 3, 3, 'F');
          pdf.setFont('Plus Jakarta Sans', 'bold');
          pdf.setFontSize(TAG_FS);
          pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
          pdf.text(tag.text, tx + tag.width / 2, curY + 8.8, { align: 'center' });
        }
        curY += TAG_H + (rowIdx < card.tagRows.length - 1 ? TAG_GAP_Y : 0);
      });
      bodyParts++;
    }

    if (card.urlText && item.urlHref) {
      if (bodyParts > 0) curY += 5;
      pdf.setFont('Plus Jakarta Sans', 'bold');
      pdf.setFontSize(URL_FS);
      pdf.setTextColor(item.colors.accent);
      const urlBaseline = curY + URL_FS * 0.85;
      pdf.text(card.urlText, x + CARD_PAD_X, urlBaseline);
      const urlW = pdf.getTextWidth(card.urlText);
      pdf.link(x + CARD_PAD_X, curY, urlW, URL_LH, { url: item.urlHref });
    }
  }
}

export const CONTINUOUS_DETAILS_INTRO_H = 52;

/**
 * Renders the single-column details section directly below the timeline on a continuous
 * single-page PDF and returns each event's destination anchor for internal timeline links.
 */
export function renderContinuousDetailSections(
  pdf: jsPDF,
  doc: TimelineDocument,
  measured: ReturnType<typeof measureDetailLayout>,
  x: number,
  startY: number,
  usableWidth: number
): Map<string, PdfDetailAnchor> {
  const anchors = new Map<string, PdfDetailAnchor>();
  if (measured.sections.length === 0) return anchors;

  // Hairline transition rule between timeline and details
  pdf.setDrawColor(EDITORIAL_TOKENS.hairlineStrong);
  pdf.setLineWidth(0.9);
  pdf.line(x, startY, x + usableWidth, startY);

  const headingTitle = doc.locale === 'es' ? 'Detalle de trayectoria' : 'Career Details';
  const totalCount = measured.sections.reduce((acc, s) => acc + s.section.items.length, 0);
  const subtitle =
    doc.locale === 'es'
      ? `${totalCount} ${totalCount === 1 ? 'hito' : 'hitos'} · ${measured.sections.length} ${measured.sections.length === 1 ? 'categoría' : 'categorías'}`
      : `${totalCount} ${totalCount === 1 ? 'item' : 'items'} · ${measured.sections.length} ${measured.sections.length === 1 ? 'category' : 'categories'}`;

  pdf.setFont('Newsreader', 'bold');
  pdf.setFontSize(19);
  pdf.setTextColor(EDITORIAL_TOKENS.ink);
  pdf.text(headingTitle, x, startY + 28);

  pdf.setFont('Plus Jakarta Sans', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(EDITORIAL_TOKENS.inkMuted);
  pdf.text(subtitle, x + usableWidth, startY + 27, { align: 'right' });

  let curY = startY + CONTINUOUS_DETAILS_INTRO_H;

  measured.sections.forEach((sec, secIdx) => {
    drawSectionHeader(pdf, sec.section, x, curY, usableWidth, doc.locale);
    curY += sec.headerHeight;

    sec.cards.forEach((card, cardIdx) => {
      anchors.set(card.item.event.id, { page: 1, y: curY });
      drawDetailCard(pdf, card, x, curY);
      curY += card.height + (cardIdx < sec.cards.length - 1 ? CARD_GAP : 0);
    });

    if (secIdx < measured.sections.length - 1) {
      curY += SECTION_GAP;
    }
  });

  return anchors;
}

/**
 * Appends cleanly paginated single-column ATS-friendly detail pages after Page 1
 * in Standard (Letter / A4) PDF mode, returning each event's destination anchor.
 */
export function appendPaginatedDetailPages(
  pdf: jsPDF,
  doc: TimelineDocument,
  sections: PdfDetailSection[],
  paperSize: 'letter' | 'a4',
  orientation: 'portrait' | 'landscape'
): { pagesAdded: number; anchors: Map<string, PdfDetailAnchor> } {
  const anchors = new Map<string, PdfDetailAnchor>();
  if (sections.length === 0) return { pagesAdded: 0, anchors };

  const measurer = createJsPdfTextMeasurer(pdf);
  const pageMarginX = 36;
  const headerTopY = 26;
  const contentTopY = 48;
  const footerReserve = 28;

  const addDetailPage = () => {
    pdf.addPage(paperSize, orientation);
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    pdf.setFillColor(EDITORIAL_TOKENS.paper);
    pdf.rect(0, 0, pw, ph, 'F');

    // Subtle editorial running header (clickable back to Page 1 timeline)
    const profileName = clean(doc.profile.name) || 'CV Timeline';
    const rightLabel = doc.locale === 'es' ? 'Detalle de trayectoria' : 'Career Details';

    pdf.setFont('Newsreader', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
    pdf.text(profileName, pageMarginX, headerTopY);
    const nameW = pdf.getTextWidth(profileName);
    pdf.link(pageMarginX, headerTopY - 10, nameW, 13, { pageNumber: 1, top: 0, zoom: 0 });

    pdf.setFont('Plus Jakarta Sans', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(EDITORIAL_TOKENS.inkMuted);
    pdf.text(rightLabel, pw - pageMarginX, headerTopY, { align: 'right' });

    pdf.setDrawColor(EDITORIAL_TOKENS.hairline);
    pdf.setLineWidth(0.6);
    pdf.line(pageMarginX, headerTopY + 7, pw - pageMarginX, headerTopY + 7);

    return { pw, ph, pageNumber: pdf.getNumberOfPages() };
  };

  let currentPage = addDetailPage();
  const pageW = currentPage.pw;
  const pageH = currentPage.ph;
  const usableWidth = pageW - pageMarginX * 2;
  const maxY = pageH - footerReserve;

  const measured = measureDetailLayout(sections, usableWidth, doc.locale, measurer);
  let pagesAdded = 1;
  let curY = contentTopY;

  measured.sections.forEach((sec, secIdx) => {
    const firstCardH = sec.cards[0]?.height ?? 0;
    const neededForStart = sec.headerHeight + firstCardH;

    if (secIdx > 0 && curY > contentTopY) {
      if (curY + SECTION_GAP + neededForStart > maxY) {
        currentPage = addDetailPage();
        pagesAdded++;
        curY = contentTopY;
      } else {
        curY += SECTION_GAP;
      }
    } else if (curY + neededForStart > maxY && curY > contentTopY) {
      currentPage = addDetailPage();
      pagesAdded++;
      curY = contentTopY;
    }

    drawSectionHeader(pdf, sec.section, pageMarginX, curY, usableWidth, doc.locale);
    curY += sec.headerHeight;

    sec.cards.forEach((card, cardIdx) => {
      if (curY + card.height > maxY && curY > contentTopY) {
        currentPage = addDetailPage();
        pagesAdded++;
        curY = contentTopY;

        // Subtle continued category label when a long section spans pages
        const contSuffix = doc.locale === 'es' ? '(continuación)' : '(continued)';
        pdf.setFillColor(sec.section.colors.accent);
        pdf.circle(pageMarginX + 3.5, curY + 7, 2.8, 'F');
        pdf.setFont('Newsreader', 'normal');
        pdf.setFontSize(11);
        pdf.setTextColor(EDITORIAL_TOKENS.inkSecondary);
        pdf.text(
          `${clean(sec.section.category.label)} ${contSuffix}`,
          pageMarginX + 11,
          curY + 10.5
        );
        pdf.setDrawColor(EDITORIAL_TOKENS.hairline);
        pdf.setLineWidth(0.5);
        pdf.line(pageMarginX, curY + 15, pageMarginX + usableWidth, curY + 15);
        curY += 22;
      }

      anchors.set(card.item.event.id, { page: currentPage.pageNumber, y: curY });
      drawDetailCard(pdf, card, pageMarginX, curY);
      curY += card.height + (cardIdx < sec.cards.length - 1 ? CARD_GAP : 0);
    });
  });

  // Stamp subtle page numbers across all pages (e.g. "2 / 5")
  const totalPages = pdf.getNumberOfPages();
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p++) {
      pdf.setPage(p);
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      pdf.setFont('Plus Jakarta Sans', 'normal');
      pdf.setFontSize(7.8);
      pdf.setTextColor(EDITORIAL_TOKENS.inkMuted);
      pdf.text(`${p} / ${totalPages}`, pw - pageMarginX, ph - 14, { align: 'right' });
    }
  }

  return { pagesAdded, anchors };
}

/**
 * Overlays invisible internal PDF link annotations on every rendered timeline card
 * on Page 1 so clicking any block in the timeline jumps straight to its detail card.
 */
export function attachTimelineCardLinks(
  pdf: jsPDF,
  cards: Array<{ event: { id: string }; x: number; y: number; width: number; height: number }>,
  anchors: Map<string, PdfDetailAnchor>,
  timelineRect: {
    svgWidth: number;
    svgHeight: number;
    drawX: number;
    drawY: number;
    drawW: number;
    drawH: number;
  }
): number {
  if (anchors.size === 0 || timelineRect.svgWidth <= 0 || timelineRect.svgHeight <= 0) {
    return 0;
  }

  pdf.setPage(1);
  const scaleX = timelineRect.drawW / timelineRect.svgWidth;
  const scaleY = timelineRect.drawH / timelineRect.svgHeight;
  let linkedCount = 0;

  for (const card of cards) {
    const anchor = anchors.get(card.event.id);
    if (!anchor) continue;

    const x = timelineRect.drawX + card.x * scaleX;
    const y = timelineRect.drawY + card.y * scaleY;
    const w = card.width * scaleX;
    const h = card.height * scaleY;

    pdf.link(x, y, w, h, {
      pageNumber: anchor.page,
      top: Math.max(0, anchor.y - 14),
      zoom: 0,
    });
    linkedCount++;
  }

  return linkedCount;
}

import { EDITORIAL_TOKENS } from '../theme/editorial';
import { TimelineDocument } from '../types/timeline';
import { LayoutCard, TimelineLayout } from '../engine/layout';

export interface SvgBuildOptions {
  interactive?: boolean;
  includeBackground?: boolean;
  forPdf?: boolean;
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Strips characters outside Latin/Latin-Extended/common punctuation when building SVG for jsPDF
 * so bundled Latin TTF fonts never emit garbled glyphs.
 */
export function sanitizePdfText(str: string): string {
  return str
    .replace(/[^\u0009\u000A\u000D\u0020-\u024F\u1E00-\u1EFF\u2000-\u206F\u20AC]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanText(str: string, forPdf: boolean): string {
  const value = forPdf ? sanitizePdfText(str) : str;
  return escapeXml(value);
}

function renderCardSvg(card: LayoutCard, forPdf: boolean, interactive: boolean): string {
  const { x, y, width, height, colors, accentBar, extensionBar, ongoingDot, textLines, event } =
    card;
  const cursorAttr = interactive ? ' style="cursor:pointer"' : '';
  const dataAttrs = interactive
    ? ` class="cv-event-card cv-card-box" data-event-id="${escapeXml(event.id)}" data-category="${escapeXml(event.category)}" tabindex="0" role="button" aria-label="${escapeXml(event.title)}"`
    : '';

  const linesSvg = textLines
    .map(
      (line) =>
        `<text x="${line.x.toFixed(2)}" y="${line.y.toFixed(2)}" font-family="${escapeXml(line.fontFamily)}" font-size="${line.fontSize}" font-weight="${line.fontWeight}" fill="${line.fill}">${cleanText(line.text, forPdf)}</text>`
    )
    .join('\n      ');

  const ongoingSvg = ongoingDot
    ? `<circle cx="${ongoingDot.cx.toFixed(2)}" cy="${ongoingDot.cy.toFixed(2)}" r="${ongoingDot.r}" fill="${colors.accent}" />`
    : '';

  const extensionSvg =
    extensionBar && extensionBar.width > 0
      ? `<rect x="${extensionBar.x.toFixed(2)}" y="${extensionBar.y.toFixed(2)}" width="${extensionBar.width.toFixed(2)}" height="${extensionBar.height.toFixed(2)}" rx="1.5" ry="1.5" fill="${colors.cardBorder}" />\n      `
      : '';

  return `    <g${dataAttrs}${cursorAttr}>
      <rect class="cv-card-bg" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" rx="4" ry="4" fill="${colors.cardFill}" stroke="${colors.cardBorder}" stroke-width="1" />
      ${extensionSvg}<rect x="${accentBar.x.toFixed(2)}" y="${accentBar.y.toFixed(2)}" width="${accentBar.width.toFixed(2)}" height="${accentBar.height.toFixed(2)}" rx="1.5" ry="1.5" fill="${colors.accent}" />
      ${ongoingSvg}
      ${linesSvg}
    </g>`;
}

export function buildTimelineSvgString(
  layout: TimelineLayout,
  doc: TimelineDocument,
  options: SvgBuildOptions = {}
): string {
  const interactive = options.interactive ?? false;
  const includeBackground = options.includeBackground ?? true;
  const forPdf = options.forPdf ?? false;
  const { width, height, header, axis, lanes, cards, orientation } = layout;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width.toFixed(2)} ${height.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" role="img" aria-label="${escapeXml(doc.profile.name || 'CV Timeline')}">`
  );

  if (includeBackground) {
    parts.push(
      `  <rect x="0" y="0" width="${width.toFixed(2)}" height="${height.toFixed(2)}" fill="${EDITORIAL_TOKENS.paper}" />`
    );
  }

  // Editorial Header
  parts.push('  <g class="cv-header">');
  for (const line of header.nameLines) {
    parts.push(
      `    <text x="${line.x.toFixed(2)}" y="${line.y.toFixed(2)}" font-family="${escapeXml(line.fontFamily)}" font-size="${line.fontSize}" font-weight="${line.fontWeight}" fill="${line.fill}">${cleanText(line.text, forPdf)}</text>`
    );
  }
  if (header.headlineLine) {
    const hl = header.headlineLine;
    parts.push(
      `    <text x="${hl.x.toFixed(2)}" y="${hl.y.toFixed(2)}" font-family="${escapeXml(hl.fontFamily)}" font-size="${hl.fontSize}" font-weight="${hl.fontWeight}" fill="${hl.fill}">${cleanText(hl.text, forPdf)}</text>`
    );
  }
  header.linkItems.forEach((link, idx) => {
    const textEl = `<text x="${link.x.toFixed(2)}" y="${link.y.toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11.5" font-weight="500" fill="${EDITORIAL_TOKENS.inkSecondary}">${cleanText(link.label, forPdf)}</text>`;
    if (forPdf) {
      parts.push(`    ${textEl}`);
    } else {
      parts.push(
        `    <a href="${escapeXml(link.href)}" target="_blank" rel="noopener noreferrer">${textEl}</a>`
      );
    }
    if (idx < header.linkItems.length - 1 && header.linkItems[idx + 1].y === link.y) {
      parts.push(
        `    <text x="${(link.x + link.width + 6).toFixed(2)}" y="${link.y.toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11.5" font-weight="400" fill="${EDITORIAL_TOKENS.inkMuted}">·</text>`
      );
    }
  });
  for (const line of header.summaryLines) {
    parts.push(
      `    <text x="${line.x.toFixed(2)}" y="${line.y.toFixed(2)}" font-family="${escapeXml(line.fontFamily)}" font-size="${line.fontSize}" font-weight="${line.fontWeight}" fill="${line.fill}">${cleanText(line.text, forPdf)}</text>`
    );
  }
  for (const line of header.languagesLines) {
    parts.push(
      `    <text x="${line.x.toFixed(2)}" y="${line.y.toFixed(2)}" font-family="${escapeXml(line.fontFamily)}" font-size="${line.fontSize}" font-weight="${line.fontWeight}" fill="${line.fill}">${cleanText(line.text, forPdf)}</text>`
    );
  }

  // Legend (only visible categories in static exports)
  for (const item of header.legendItems.filter((l) => l.visible)) {
    const classAttr = interactive
      ? ` class="cv-legend-item" data-category="${escapeXml(item.categoryId)}" style="cursor:pointer"`
      : '';
    parts.push(`    <g${classAttr}>`);
    parts.push(
      `      <circle cx="${(item.x + 5).toFixed(2)}" cy="${(item.y - 4).toFixed(2)}" r="4" fill="${item.color}" />`
    );
    parts.push(
      `      <text x="${(item.x + 14).toFixed(2)}" y="${item.y.toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11.5" font-weight="500" fill="${EDITORIAL_TOKENS.inkSecondary}">${cleanText(item.label, forPdf)}</text>`
    );
    parts.push('    </g>');
  }

  // Hairline divider
  parts.push(
    `    <line x1="40" y1="${header.dividerY.toFixed(2)}" x2="${(width - 40).toFixed(2)}" y2="${header.dividerY.toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairlineStrong}" stroke-width="1" />`
  );
  parts.push('  </g>');

  // Axis & Gridlines
  parts.push('  <g class="cv-axis">');
  if (orientation === 'vertical') {
    for (const tick of axis.ticks) {
      parts.push(
        `    <line x1="${axis.gridStart.toFixed(2)}" y1="${tick.pos.toFixed(2)}" x2="${axis.gridEnd.toFixed(2)}" y2="${tick.pos.toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairline}" stroke-width="1" />`
      );
      parts.push(
        `    <text x="${(axis.gridStart - 10).toFixed(2)}" y="${(tick.pos + 4).toFixed(2)}" text-anchor="end" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11" font-weight="500" fill="${EDITORIAL_TOKENS.inkMuted}">${escapeXml(tick.label)}</text>`
      );
    }
    for (const brk of axis.breaks) {
      parts.push(
        `    <rect x="${axis.gridStart.toFixed(2)}" y="${brk.startPos.toFixed(2)}" width="${(axis.gridEnd - axis.gridStart).toFixed(2)}" height="${(brk.endPos - brk.startPos).toFixed(2)}" fill="${EDITORIAL_TOKENS.paperWarm}" />`
      );
      parts.push(
        `    <text x="${(axis.gridStart - 10).toFixed(2)}" y="${(brk.midPos + 4).toFixed(2)}" text-anchor="end" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="10.5" font-weight="600" fill="${EDITORIAL_TOKENS.inkMuted}">//</text>`
      );
    }
  } else {
    // Horizontal axis at top
    const axisY = axis.y + 22;
    parts.push(
      `    <line x1="${axis.x.toFixed(2)}" y1="${axisY.toFixed(2)}" x2="${(axis.x + axis.length).toFixed(2)}" y2="${axisY.toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairlineStrong}" stroke-width="1" />`
    );
    for (const tick of axis.ticks) {
      parts.push(
        `    <line x1="${tick.pos.toFixed(2)}" y1="${axisY.toFixed(2)}" x2="${tick.pos.toFixed(2)}" y2="${axis.gridEnd.toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairline}" stroke-width="1" />`
      );
      parts.push(
        `    <text x="${tick.pos.toFixed(2)}" y="${(axisY - 7).toFixed(2)}" text-anchor="middle" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11" font-weight="500" fill="${EDITORIAL_TOKENS.inkMuted}">${escapeXml(tick.label)}</text>`
      );
    }
    for (const brk of axis.breaks) {
      parts.push(
        `    <rect x="${brk.startPos.toFixed(2)}" y="${axis.gridStart.toFixed(2)}" width="${(brk.endPos - brk.startPos).toFixed(2)}" height="${(axis.gridEnd - axis.gridStart).toFixed(2)}" fill="${EDITORIAL_TOKENS.paperWarm}" />`
      );
      parts.push(
        `    <text x="${brk.midPos.toFixed(2)}" y="${(axisY - 7).toFixed(2)}" text-anchor="middle" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="10.5" font-weight="600" fill="${EDITORIAL_TOKENS.inkMuted}">//</text>`
      );
    }
  }
  parts.push('  </g>');

  // Category Lanes
  parts.push('  <g class="cv-lanes">');
  lanes.forEach((lane, idx) => {
    if (orientation === 'vertical') {
      parts.push(
        `    <circle cx="${(lane.x + 5).toFixed(2)}" cy="${(lane.y + 10).toFixed(2)}" r="4" fill="${lane.colors.accent}" />`
      );
      parts.push(
        `    <text x="${(lane.x + 14).toFixed(2)}" y="${(lane.y + 14).toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11.5" font-weight="700" letter-spacing="0.6" fill="${EDITORIAL_TOKENS.ink}">${cleanText(lane.category.label.toUpperCase(), forPdf)}</text>`
      );
      if (idx > 0) {
        parts.push(
          `    <line x1="${(lane.x - 12).toFixed(2)}" y1="${lane.y.toFixed(2)}" x2="${(lane.x - 12).toFixed(2)}" y2="${(lane.y + lane.height).toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairline}" stroke-width="1" />`
        );
      }
    } else {
      // Horizontal band header on left gutter
      if (idx > 0) {
        parts.push(
          `    <line x1="${lane.x.toFixed(2)}" y1="${lane.y.toFixed(2)}" x2="${(lane.x + lane.width).toFixed(2)}" y2="${lane.y.toFixed(2)}" stroke="${EDITORIAL_TOKENS.hairline}" stroke-width="1" />`
        );
      }
      parts.push(
        `    <circle cx="${(lane.x + 5).toFixed(2)}" cy="${(lane.y + 23).toFixed(2)}" r="4" fill="${lane.colors.accent}" />`
      );
      parts.push(
        `    <text x="${(lane.x + 15).toFixed(2)}" y="${(lane.y + 27).toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="11.5" font-weight="700" fill="${EDITORIAL_TOKENS.ink}">${cleanText(lane.category.label, forPdf)}</text>`
      );
      const countText =
        doc.locale === 'es'
          ? `${lane.eventCount} ${lane.eventCount === 1 ? 'hito' : 'hitos'}`
          : `${lane.eventCount} ${lane.eventCount === 1 ? 'item' : 'items'}`;
      parts.push(
        `    <text x="${(lane.x + 15).toFixed(2)}" y="${(lane.y + 43).toFixed(2)}" font-family="${escapeXml(EDITORIAL_TOKENS.sansFont)}" font-size="10.5" font-weight="400" fill="${EDITORIAL_TOKENS.inkMuted}">${cleanText(countText, forPdf)}</text>`
      );
    }
  });
  parts.push('  </g>');

  // Event Cards
  parts.push('  <g class="cv-cards">');
  for (const card of cards) {
    parts.push(renderCardSvg(card, forPdf, interactive));
  }
  parts.push('  </g>');

  parts.push('</svg>');
  return parts.join('\n');
}

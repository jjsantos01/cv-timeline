# Export Pipeline (SVG, Standalone HTML, Vector PDF)

All three exporters reuse the exact `TimelineLayout` produced by `src/engine/layout.ts` and share filename sanitization from `src/export/download.ts`.

---

## 1. Vector SVG (`src/render/svgBuilder.ts`)

`buildTimelineSvgString(layout, doc, options)` builds a pure XML SVG document:

- **Options**:
  - `interactive`: adds `class="cv-event-card"`, `data-event-id`, `data-category`, `role="button"`, `tabindex="0"`, and `class="cv-legend-item"` attributes for standalone HTML interactivity.
  - `includeBackground`: emits the `#FAF8F4` paper `<rect>` behind the canvas.
  - `forPdf`: strips `<a href>` wrappers around header links (rendered as plain `<text>` for `svg2pdf.js`) and runs every text string through `sanitizePdfText`.
- **`svg2pdf.js` constraints**:
  - Use ONLY explicit SVG presentation attributes (`fill`, `stroke`, `font-family`, `font-size`, `font-weight`, `letter-spacing`, `text-anchor`).
  - Never emit `<foreignObject>`, CSS `var(--...)`, or external stylesheets.
  - Only visible categories appear in the exported legend.

---

## 2. Standalone Interactive HTML (`src/export/htmlExporter.ts`)

`buildStandaloneHtml(layout, doc, referenceDate?, options?)` produces a single self-contained `.html` file with zero external script dependencies:

- For **multi-language documents** (`getAvailableLanguages(doc).length > 1`), resolves every available language via `resolveDocumentForLanguage`, embeds one `.timeline-pane[data-lang]` interactive SVG per language, and renders a sleek `.lang-switcher` pill bar inside `.hint-bar` starting on `options.activeLocale`. Switching languages swaps the active SVG pane, updates `<html lang>`, title, hint text, and popover content live while preserving category filter dimming.
- For **single-language documents**, emits a single SVG pane with no language switcher chrome.
- Embeds a serialized `<script type="application/json" id="cv-timeline-data">` map of per-locale event metadata (`categoryLabel`, colors, `dateRange`, `duration`, `isOngoing`, `description`, `highlights`, `tags`, `url`), escaping `<` as `\u003c`.
- Includes an inline vanilla-JS controller for:
  - Hovering any card to open the structured editorial `#cv-popover` card (matching `EventPopover.tsx`).
  - Clicking a card (or pressing Enter/Space) to pin/unpin the popover; `Escape` or outside click closes it.
  - Clicking legend items to dim/restore categories interactively.
- Includes `@media print` styles that hide `.hint-bar`, inactive `.timeline-pane[hidden]` panes, and `#cv-popover`, and scale the active SVG cleanly to print width.

---

## 3. 100% Vectorized PDF (`src/export/pdfExporter.ts` + `src/export/pdfDetails.ts`)

PDF export produces selectable vector text with embedded typography and optional single-column ATS detail sections linked from the timeline.

### Font Embedding (`pdfExporter.ts`)

- Fetches static `.ttf` binaries from `${BASE_URL}/fonts/` once and caches their Base64 strings in `cachedFontBase64`:
  - `Newsreader`: `'normal'` (`Newsreader-Medium.ttf`) and `'bold'` (`Newsreader-Medium.ttf`)
  - `Plus Jakarta Sans`: `'normal'` (`PlusJakartaSans-Regular.ttf`) and `'bold'` (`PlusJakartaSans-SemiBold.ttf`)
- **Rule**: Never call `pdf.setFont(..., 'italic')` or unregistered weights in `pdfDetails.ts`; only `'normal'` and `'bold'` are registered.
- All localized headings, ongoing badges, count labels, and continuation suffixes resolve via `getContentStrings(doc.locale)` (supporting ES, EN, FR, DE, PT, IT, NL, CA, and fallback codes) and are sanitized through `sanitizePdfText`.
- When exporting from a multi-language CV in `ExportModal`, PDF and SVG filenames automatically append `-${lang}` (e.g., `<slug>-timeline-en.pdf`) so language variants do not overwrite each other.

### Page Modes

1. **Continuous Single-Page (`pageMode: 'continuous'`)**:
   - Converts SVG pixel dimensions to points (`1 CSS px = 0.75 pt`) with an `18 pt` outer margin.
   - When `includeDetails` is `true` (default), creates a lightweight scratch `jsPDF` with registered fonts to measure exact single-column detail height (`measureDetailLayout`) aligned to the timeline's inner horizontal margin (`marginPt + 30 pt`).
   - Allocates one seamless PDF page of height `svgHeightPt + marginPt * 2 + detailsHeight`, renders the SVG via `svg2pdf.js`, and renders the detail sections immediately beneath via `renderContinuousDetailSections`.
2. **Standard Print (`pageMode: 'standard'`, `letter` or `a4`)**:
   - **Page 1**: Scales and centers the SVG timeline onto the chosen paper size (`auto` picks landscape for horizontal or wide timelines, portrait otherwise).
   - **Pages 2..N** (when `includeDetails` is `true`): `appendPaginatedDetailPages` appends matching-format pages with:
     - Editorial running header (`profile.name` left, `"Detalle de trayectoria"` / `"Career Details"` right).
     - Subtle page numbers (`1 / N`) in the bottom-right footer.
     - Single-column cards spanning full usable width (`pageWidth - 72 pt`), never split across page breaks.
     - Orphan-header protection (a category header moves to the next page if it cannot fit alongside its first card) and `"(continuación)"` / `"(continued)"` subheaders when a long category spans pages.

### Single-Column ATS Detail Cards (`pdfDetails.ts`)

- Grouped by visible categories in configured `order` (hidden categories are excluded).
- Sorted reverse-chronologically within each category (`isOngoing` first, then `endNum` desc, then `startNum` desc).
- Strictly **1 column** (`columns: 1`) so ATS parsers extract text in exact linear top-to-bottom order:
  1. Category pill + Duration pill
  2. Role / Degree Title
  3. Organization · Location
  4. Date Range (+ `Ongoing` / `En curso` pill)
  5. Description
  6. Highlights (accent-colored vector bullet dots)
  7. Inline flow-wrapped Tag pills
  8. Clickable external URL (`pdf.link(..., { url })`)

### Internal Timeline-to-Detail Hyperlinks (`attachTimelineCardLinks`)

- Both `renderContinuousDetailSections` and `appendPaginatedDetailPages` record each rendered detail card's destination `{ page, y }` in `anchors: Map<string, PdfDetailAnchor>`.
- After detail sections are drawn, `attachTimelineCardLinks` switches back to Page 1 (`pdf.setPage(1)`), maps every `layout.cards` SVG rectangle into Page 1 PDF coordinates using `(drawX, drawY, drawW / layout.width, drawH / layout.height)`, and writes a native PDF internal destination annotation:
  ```ts
  pdf.link(x, y, w, h, { pageNumber: anchor.page, top: Math.max(0, anchor.y - 14), zoom: 0 });
  ```
  `zoom: 0` emits `/XYZ 0 <pdfY> 0`, jumping directly to the detail card while preserving the PDF reader's zoom level.
- In Standard paginated mode, clicking `profile.name` in the running header of Pages 2..N jumps back to Page 1 (`{ pageNumber: 1, top: 0, zoom: 0 }`).

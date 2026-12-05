# Module & File Reference

Complete file-by-file inventory of `src/`, grouped by directory. Update this file whenever a module is added, moved, renamed, deleted, or changes its public contract (see [doc-maintenance.md](./doc-maintenance.md)).

---

## Root Application Files

### `src/main.tsx`
- **Role**: React 19 application bootstrap; mounts `<App />` into `#root` inside `<StrictMode>` and loads `src/index.css`.

### `src/index.css`
- **Role**: Loads Tailwind CSS v4 (`@import "tailwindcss"`), declares `@font-face` rules pointing to the 6 static `.ttf` files in `public/fonts/`, defines `.font-editorial` / `.tabular-nums`, and styles custom scrollbars.

### `src/vite-env.d.ts`
- **Role**: Declares Vite client types (`/// <reference types="vite/client" />`) so `import.meta.env.BASE_URL` compiles under TypeScript 7.

### `src/App.tsx`
- **Role**: Top-level Studio orchestrator.
- **Responsibilities**:
  - Connects `useTimelineState` to `computeTimelineLayout`.
  - Manages transient UI state: hover popover target/rect with 110ms leave debounce, modal/drawer open states, toast notifications (2.6s auto-dismiss), and global drag-and-drop JSON import (suppressed while `ImportModal` is open).
  - Binds global keyboard shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+Shift+Z`, `Escape`).
  - Renders the status/axis control bar (event count, year span, sort direction toggle, compress-gaps toggle) below `Toolbar` so the top bar stays single-row at `1280px`.

---

## `src/types/` — Domain Model

### `src/types/timeline.ts`
- **Role**: Single source of truth for all TypeScript interfaces.
- **Key exports**:
  - `TimelineLocale` (`'es' | 'en'`), `TimelineOrientation` (`'vertical' | 'horizontal'`), `TimelineDensity` (`'compact' | 'balanced' | 'spacious'`), `SortDirection` (`'desc' | 'asc'`).
  - `ProfileLinks` (`email?`, `linkedin?`, `website?`), `ProfileLanguage` (`name`, `level?`), `TimelineProfile`.
  - `CategoryConfig` (`id`, `label`, `color`, `visible`, `order`).
  - `TimelineEvent` (`id`, `category`, `title`, `organization?`, `location?`, `start`, `end?`, `description?`, `highlights?`, `tags?`, `url?`).
  - `TimelineDocument` (`schema_version: '2.0'`, `locale`, `profile`, `categories`, `events`).
  - `TimelineSettings`.

---

## `src/theme/` — Editorial Design System

### `src/theme/editorial.ts`
- **Role**: Visual design tokens and deterministic category palette utilities.
- **Key exports**:
  - `EDITORIAL_TOKENS`: paper/ink/hairline hex values and font stacks.
  - `EDITORIAL_PALETTE`: 8 curated editorial accent hexes (navy, terracotta, sage, ochre, plum, slate, teal, umber).
  - `blendHex(fgHex, bgHex, alpha)` / `normalizeHex(hex)`: solid-color hex blending so SVG and `svg2pdf.js` match without CSS opacity quirks.
  - `computeCategoryColors(accentHex)`: derives `CategoryColorSet` (`accent`, `cardFill`, `cardBorder`, `badgeFill`, `badgeText`, `pillDot`).
  - `pickEditorialColor(categoryId, usedColors)`: assigns semantic colors for known categories (`experience`, `education`, `fellowship`, etc.) or unused palette entries.

---

## `src/data/` — Built-in Sample Data

### `src/data/defaultTimeline.ts`
- **Role**: Provides `DEFAULT_TIMELINE_DOCUMENT` (Spanish v2 example timeline with `experience`, `education`, and `fellowship` categories, profile links/languages, highlights, and tags). All event dates strictly adhere to `YYYY-MM` or `'present'`.

---

## `src/schema/` — JSON Parsing, Normalization & LLM Prompt

### `src/schema/parser.ts`
- **Role**: Fault-tolerant JSON extraction and parsing entrypoint.
- **Key exports**:
  - `extractJsonCandidate(rawText)`: strips Markdown ```` ```json ```` fences or surrounding LLM commentary.
  - `parseTimelineJson(rawText)`: parses JSON and delegates to `normalizeDocument`.

### `src/schema/migrate.ts`
- **Role**: Strict v2 schema validator and normalizer.
- **Key exports**:
  - `normalizeDocument(rawInput)`: validates root object (`profile` + `events`), normalizes dates/URLs/links/languages/tags, auto-creates missing `categories` with deterministic colors and ordering, and returns `{ document, warnings }`.
  - `normalizeDateToken(raw, boundary)`: accepts `YYYY-MM`, `'present'` aliases, `YYYY-MM-DD` (truncated to `YYYY-MM`), and silently converts bare `YYYY` to `YYYY-01` (`start`) or `YYYY-12` (`end`).
  - `normalizeCategoryId(raw)` / `getDefaultCategoryLabel(id, locale)`.

### `src/schema/llmPrompt.ts`
- **Role**: Generates the copy-paste prompt (`buildLlmPrompt(locale)`) in Spanish (`'es'`) and English (`'en'`) for converting CV / LinkedIn PDFs into v2 JSON. Instructs LLMs to emit strict `YYYY-MM` dates, infer realistic months from context, ask 1–2 brief clarifying questions if ambiguous/missing, and default to `-01` / `-12` when unambiguous.

---

## `src/engine/` — Pure Geometric Layout & Date Engine

### `src/engine/dates.ts`
- **Role**: Month-level date parsing, numeric interval math, and bilingual display formatting.
- **Key exports**:
  - `parseDatePoint(raw, referenceDate, boundary)` → `ParsedDatePoint` (`month` is always `1..12`).
  - `resolveEventInterval(startRaw, endRaw, referenceDate)` → `NumericInterval` (`startNum = year + (month - 1)/12`, `endNum = year + month/12`, `isOngoing`, `isPointMilestone`).
  - `formatSingleDate`, `formatDateRange`, `formatDuration`.

### `src/engine/textMeasure.ts`
- **Role**: Environment-agnostic text width estimation and word wrapping.
- **Key exports**:
  - `measureTextWidth(text, fontSize, fontWeight, fontFamily)`: uses browser Canvas 2D when available, with a deterministic character-width fallback for Node/Vitest.
  - `wrapText(text, maxWidth, fontSize, fontWeight, fontFamily, maxLines)`: word-boundary wrapping (never splits words mid-token unless a single word exceeds `maxWidth`) with clean `…` truncation.

### `src/engine/layout.ts`
- **Role**: Pure deterministic geometry engine computing all SVG coordinates for both orientations.
- **Key exports**: `computeTimelineLayout(doc, settings, referenceDate)` → `TimelineLayout`, plus geometry interfaces (`LayoutHeader`, `LayoutAxisTick`, `LayoutBreakSegment`, `LayoutLane`, `LayoutCard`, `LayoutTextLine`, `HeaderLinkItem`).
- **Key internal mechanics**:
  - `DENSITY_CONFIG`: pixel-per-year scales, min card sizes, lane widths, and gaps for `compact`, `balanced`, `spacious`.
  - `adjustSameMonthHandoffs`: splits shared transition months (`prev.end === next.start`) at mid-month so consecutive roles/degrees stack sequentially in the same sub-lane instead of parallel.
  - `buildAxisSegments`: maps continuous time to pixels and optionally compresses contiguous empty spans of `>= 3` inactive years (`compressGaps`).
  - `assignSubLanes`: greedy interval coloring for zero-overlap sub-columns (vertical) and sub-rows (horizontal); vertical cards expand horizontally across adjacent free sub-columns.
  - `buildHeaderLayout`: wraps name, headline/location, clickable contact links, summary, languages, and all category legend items (visible + hidden).
  - `buildCardTextLines`: adaptive 1-line / 2-line / 3-tier typography fitting inside each card's exact pixel height, reserving right padding when `ongoingDot` is shown.

### `src/engine/__tests__/timeline.test.ts`
- **Role**: Automated Vitest verification suite covering date parsing & bare-year fallback, word wrapping, zero 2D overlaps in vertical & horizontal modes, same-month handoff stacking, legend visibility retention, standalone HTML output, single-column ATS PDF detail rendering + internal `/Dest` link annotations, and strict raw `YYYY-MM` validation across external sample datasets (auto-skipped if sample folder is absent).

---

## `src/render/` — Vector SVG Serialization

### `src/render/svgBuilder.ts`
- **Role**: Serializes `TimelineLayout` + `TimelineDocument` into a standalone SVG string for `.svg` export, `htmlExporter.ts`, and `pdfExporter.ts`.
- **Key exports**:
  - `buildTimelineSvgString(layout, doc, { interactive, includeBackground, forPdf })`.
  - `escapeXml(str)`: XML entity escaping.
  - `sanitizePdfText(str)`: strips glyphs outside Latin/Latin-Extended/common punctuation when `forPdf: true` so bundled Latin TTF fonts never produce garbled glyphs.

---

## `src/export/` — Export Pipelines

### `src/export/download.ts`
- **Role**: Browser download utilities (`slugifyFilename`, `triggerBlobDownload`, `triggerTextDownload`).

### `src/export/htmlExporter.ts`
- **Role**: Generates a single zero-dependency interactive `.html` file (`buildStandaloneHtml`) containing the interactive SVG, embedded JSON event metadata (`#cv-timeline-data`), structured hover/click-to-pin popover UI, clickable legend category dimming, and `@media print` rules.

### `src/export/pdfDetails.ts`
- **Role**: Vector renderer for single-column ATS-friendly detail sections and internal PDF jump links.
- **Key exports**:
  - `buildDetailSections(doc, referenceDate)`: groups visible events by visible category order, reverse-chronologically sorted.
  - `createJsPdfTextMeasurer(pdf)` / `measureDetailLayout(sections, usableWidth, locale, measurer)`: exact TTF-backed card height measurement (`columns: 1`).
  - `renderContinuousDetailSections(...)`: renders details beneath the timeline on a continuous page and returns `Map<eventId, PdfDetailAnchor>`.
  - `appendPaginatedDetailPages(...)`: appends cleanly paginated Letter/A4 detail pages with clickable back-to-timeline running headers, continuation subheaders, orphan protection, and page numbers (`1 / N`), returning `{ pagesAdded, anchors }`.
  - `attachTimelineCardLinks(pdf, cards, anchors, timelineRect)`: overlays `/Dest [pageObj 0 R /XYZ 0 top 0]` link annotations on every Page 1 timeline card.

### `src/export/pdfExporter.ts`
- **Role**: End-to-end vector PDF generator (`exportTimelinePdf(layout, doc, options)`). Loads & caches static `.ttf` fonts from `/fonts/`, renders the timeline via `svg2pdf.js`, appends continuous or paginated ATS detail sections via `pdfDetails.ts`, attaches internal card hyperlinks, and saves `<slug>-timeline.pdf`.

---

## `src/hooks/` — State Management

### `src/hooks/useTimelineState.ts`
- **Role**: React hook owning `doc`, `settings`, `localStorage` sync, 40-step undo/redo history, and document mutation helpers (`setOrientation`, `updateSettings`, `replaceDocument`, `resetToExample`, `updateProfile`, `upsertEvent`, `deleteEvent`, `toggleCategoryVisibility`, `updateCategory`, `moveCategory`, `addCategory`).

---

## `src/components/` — Interactive Studio UI

| File | Role & Key Behavior |
| :--- | :--- |
| `Toolbar.tsx` | Sticky header bar with orientation switcher (Vertical/Horizontal), density switcher (Compacto/Equilibrado/Amplio), Undo/Redo, Prompt, Importar, Categorías, + Evento, Guardar JSON, and Exportar. |
| `TimelineCanvas.tsx` | Interactive SVG renderer mounted inside `overflow-x-auto` (`mx-auto w-fit` to avoid horizontal left-clipping). Supports clicking the header (`ProfileModal`), toggling legend categories (hidden items remain visible with hollow dot + strikethrough), hovering cards (`EventPopover`), and clicking cards (`EventDrawer`). |
| `EventPopover.tsx` | Floating editorial detail card shown on hover over timeline cards (category pill, duration pill, title, org/location, date range + ongoing badge, description, up to 4 highlights, up to 6 tags, viewport-aware positioning). |
| `EventDrawer.tsx` | Right-side slide-over drawer to add, edit, or delete events. Enforces strict Year + Month (`YYYY-MM`) or ongoing (`present`) dates, allows creating a new category inline, and edits description, highlights (one per line), tags (comma-separated), and URL. |
| `ProfileModal.tsx` | Modal for editing `profile` (`name`, `headline`, `location`, `summary`, `links`, `languages`), toggling `locale` (`es`/`en`), or restoring the default example. |
| `CategoryManagerPopover.tsx` | Floating popover to rename, reorder (up/down), show/hide, pick editorial or custom hex colors, or create new categories. |
| `ImportModal.tsx` | Modal for uploading/dropping `.json` files or pasting raw LLM output. **Auto-loads valid `.json` files immediately** without requiring confirmation; stays open with error/warning feedback and editable raw JSON if parsing fails or emits warnings. |
| `PromptModal.tsx` | Modal showing the copyable ES/EN LLM prompt from `buildLlmPrompt`. |
| `ExportModal.tsx` | Export hub for Standalone HTML, 100% Vectorized PDF (Continuous vs Letter/A4, orientation, and default-on single-column ATS detail sections with internal links), and Vector SVG. |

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
  - Connects `useTimelineState` (`resolvedDoc`, `uiLocale`, `availableLanguages`, `activeContentLocale`) to `computeTimelineLayout`.
  - Syncs `document.documentElement.lang` with `uiLocale`.
  - Manages transient UI state: hover popover target/rect with 110ms leave debounce, modal/drawer open states (tracking `editingEventId` so live language switches keep the drawer resolved), toast notifications (2.6s auto-dismiss), and global drag-and-drop JSON import (suppressed while `ImportModal` is open).
  - Binds global keyboard shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+Shift+Z`, `Escape`).
  - Renders the status/axis control bar (event count, year span, CV content language switcher + add button, sort direction toggle, compress-gaps toggle) below `Toolbar` so the top bar stays single-row at `1280px`.

---

## `src/types/` — Domain Model

### `src/types/timeline.ts`
- **Role**: Single source of truth for all TypeScript interfaces.
- **Key exports**:
  - `UiLocale` (`'es' | 'en'`), `ContentLocale` (`string`), `TimelineLocale` (alias for `ContentLocale`), `TimelineOrientation` (`'vertical' | 'horizontal'`), `TimelineDensity` (`'compact' | 'balanced' | 'spacious'`), `SortDirection` (`'desc' | 'asc'`).
  - `ProfileLinks` (`email?`, `linkedin?`, `website?`), `ProfileLanguage` (`name`, `level?`), `TimelineProfile`, `ProfileTranslation`.
  - `CategoryConfig` (`id`, `label`, `color`, `visible`, `order`).
  - `TimelineEvent` (`id`, `category`, `title`, `organization?`, `location?`, `start`, `end?`, `description?`, `highlights?`, `tags?`, `url?`), `EventTranslation`.
  - `DocumentTranslation` (`profile?`, `categories?`, `events?`).
  - `TimelineDocument` (`schema_version: '2.0'`, `locale`, `profile`, `categories`, `events`, `translations?`).
  - `TimelineSettings` (`orientation`, `density`, `sortDirection`, `compressGaps`, `uiLocale?`).

---

## `src/i18n/` — UI & CV Content Localization

### `src/i18n/ui.ts`
- **Role**: Complete ES/EN interface copy dictionary for the Studio chrome, modals, forms, months, error messages, and notifications.
- **Key exports**:
  - `UiStrings`, `UI_STRINGS` (`es` and `en` dictionaries with automated key-parity test).
  - `getUiStrings(locale: UiLocale)`.
  - `detectDefaultUiLocale()`: detects initial `'es' | 'en'` preference from `navigator.language` (default `'es'`).

### `src/i18n/contentLocale.ts`
- **Role**: Multi-language CV resolution and localized CV-rendered labels/dates across arbitrary ISO 639-1 language codes.
- **Key exports**:
  - `COMMON_CV_LANGUAGES`: quick presets (`es`, `en`, `fr`, `de`, `pt`, `it`, `nl`, `ca`).
  - `normalizeLocaleCode(raw)`: normalizes BCP-47 tags (`"en-US"` → `"en"`, `"FR"` → `"fr"`).
  - `getLanguageNativeName(code)`: native language names with `Intl.DisplayNames` fallback.
  - `getContentStrings(locale)`: returns localized short months, `present`, `ongoing`, `languagesPrefix`, `careerDetails`, `continued`, count/duration formatters, and standalone HTML chrome labels (built-in for 8 European languages + `Intl.DateTimeFormat` fallback).
  - `getDefaultCategoryLabelForLocale(id, locale)`.
  - `getAvailableLanguages(doc)` and `resolveDocumentForLanguage(doc, targetLocale)`.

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
- **Role**: Provides `DEFAULT_TIMELINE_DOCUMENT` — a bilingual (`es` base + `en` translation) v2 example timeline with `experience`, `education`, and `fellowship` categories, profile links/languages, highlights, and tags. All event dates strictly adhere to `YYYY-MM` or `'present'`.

---

## `src/schema/` — JSON Parsing, Normalization & LLM Prompt

### `src/schema/parser.ts`
- **Role**: Fault-tolerant JSON extraction and parsing entrypoint.
- **Key exports**:
  - `extractJsonCandidate(rawText)`: strips Markdown ```` ```json ```` fences or surrounding LLM commentary.
  - `parseTimelineJson(rawText, uiLocale?)`: parses JSON with localized error strings and delegates to `normalizeDocument`.

### `src/schema/migrate.ts`
- **Role**: Strict v2 schema + localization validator and normalizer.
- **Key exports**:
  - `normalizeDocument(rawInput, uiLocale?)`: validates root object (`profile` + `events`), normalizes dates/URLs/links/languages/tags, normalizes optional `translations` map (accepting both object-map and array forms for `categories` and `events`, normalizing locale keys, dropping redundant base locale key), auto-creates missing `categories` with deterministic colors and ordering, and returns `{ document, warnings }`.
  - `normalizeDateToken(raw, boundary)`: accepts `YYYY-MM`, `'present'` aliases (including `présent`, `heute`, `heden`), `YYYY-MM-DD` (truncated to `YYYY-MM`), and silently converts bare `YYYY` to `YYYY-01` (`start`) or `YYYY-12` (`end`).
  - `normalizeCategoryId(raw)` / `getDefaultCategoryLabel(id, locale)`.

### `src/schema/llmPrompt.ts`
- **Role**: Generates the copy-paste multilingual prompt (`buildLlmPrompt(locale)`) in Spanish (`'es'`) and English (`'en'`) for converting CV / LinkedIn PDFs into v2 JSON. Instructs LLMs to ask which target language(s) the user wants (if unspecified) alongside any date clarifications before emitting JSON, emit optional `"translations"` when multiple languages are requested, and enforce strict `YYYY-MM` dates.

---

## `src/engine/` — Pure Geometric Layout & Date Engine

### `src/engine/dates.ts`
- **Role**: Month-level date parsing, numeric interval math, and multi-language display formatting via `getContentStrings`.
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
- **Role**: Generates a single zero-dependency interactive `.html` file (`buildStandaloneHtml(layout, doc, referenceDate?, options?)`) containing interactive SVGs, embedded JSON event metadata (`#cv-timeline-data`), structured hover/click-to-pin popover UI, clickable legend category dimming, an interactive multi-language CV switcher when `doc` has 2+ languages, and `@media print` rules.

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
- **Role**: React hook owning canonical `doc`, derived `resolvedDoc`, `settings` (including `uiLocale`), `availableLanguages`, `activeContentLocale`, `localStorage` sync, 40-step undo/redo history, language management (`setUiLocale`, `setActiveContentLocale`, `setBaseLocale`, `addContentLanguage`, `removeContentLanguage`), and translation-aware document mutation helpers (`setOrientation`, `updateSettings`, `replaceDocument`, `resetToExample`, `updateProfile`, `upsertEvent`, `deleteEvent`, `toggleCategoryVisibility`, `updateCategory`, `moveCategory`, `addCategory`).

---

## `src/components/` — Interactive Studio UI

| File | Role & Key Behavior |
| :--- | :--- |
| `Toolbar.tsx` | Sticky bilingual (ES/EN) header bar with orientation switcher (Vertical/Horizontal), density switcher, Undo/Redo, Prompt, Import, Categories, + Event, Save JSON, Export, and compact `ES \| EN` UI language toggle (single-row at `1280px`). |
| `TimelineCanvas.tsx` | Interactive SVG renderer mounted inside `overflow-x-auto` (`mx-auto w-fit` to avoid horizontal left-clipping). Renders `resolvedDoc` for the active CV language and supports clicking the header (`ProfileModal`), toggling legend categories, hovering cards (`EventPopover`), and clicking cards (`EventDrawer`). |
| `EventPopover.tsx` | Floating editorial detail card shown on hover over timeline cards. Duration and ongoing badge follow `contentLocale`; edit hint follows `uiLocale`. |
| `EventDrawer.tsx` | Right-side slide-over drawer localized in ES/EN (including month options) to add, edit, or delete events. Enforces strict Year + Month (`YYYY-MM`) or ongoing (`present`) dates and shows a translation notice when editing a secondary CV language. |
| `ProfileModal.tsx` | Bilingual modal for editing `profile` fields in the active CV language, sharing contact links across all languages, managing CV content languages (switch, add preset or custom ISO code, remove secondary translation, change base locale), or restoring the bilingual example. |
| `CategoryManagerPopover.tsx` | Bilingual floating popover to rename categories (scoped to the active CV language), reorder (up/down), show/hide, pick editorial or custom hex colors, or create new categories. |
| `ImportModal.tsx` | Bilingual modal for uploading/dropping `.json` files or pasting raw LLM output. **Auto-loads valid `.json` files immediately** and displays detected CV languages in the preview card. |
| `PromptModal.tsx` | Bilingual modal showing the copyable ES/EN multilingual LLM prompt from `buildLlmPrompt` (defaults to `uiLocale` on open). |
| `ExportModal.tsx` | Bilingual export hub with CV language selector (when multi-language) for Standalone HTML (bundles all languages with switcher), 100% Vectorized PDF (Continuous vs Letter/A4 + ATS details), and Vector SVG. |

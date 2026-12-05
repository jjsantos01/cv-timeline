# System Architecture & Invariants

## Tech Stack

- **Runtime / Build**: React 19, TypeScript 7 (`strict: true`), Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`).
- **Icons**: `lucide-react`.
- **Vector PDF Export**: `jspdf` (`^4.2.1`) + `svg2pdf.js` (`^2.9.0`) using locally bundled static TrueType fonts.
- **Testing**: Vitest 5 (`jsdom` environment) in `src/engine/__tests__/timeline.test.ts`.
- **Deployment**: GitHub Actions workflow (`.github/workflows/deploy-pages.yml`) runs `npm test` and builds with `VITE_BASE_PATH=/cv-timeline/` for GitHub Pages (local dev and root-domain hosts default to `base: '/'`).

## Unidirectional Data Flow

Every visual representation — the live canvas, the SVG download, the standalone HTML file, and the vectorized PDF — consumes the **exact same pure geometric output** (`TimelineLayout`):

```text
User JSON / Live Edits
        │
        ▼
src/schema/parser.ts + migrate.ts   (normalize & validate v2 JSON + translations)
        │
        ▼
src/hooks/useTimelineState.ts       (Canonical TimelineDocument + TimelineSettings + activeContentLocale + Undo/Redo)
        │
        ▼
src/i18n/contentLocale.ts           (resolveDocumentForLanguage -> single-language TimelineDocument view)
        │
        ▼
src/engine/layout.ts                (computeTimelineLayout -> pure TimelineLayout coordinates)
        │
        ├──► src/components/TimelineCanvas.tsx   (Interactive React SVG + EventPopover + EventDrawer)
        ├──► src/render/svgBuilder.ts            (Static / Interactive SVG string)
        │       ├──► SVG download (.svg)
        │       ├──► src/export/htmlExporter.ts  (Self-contained HTML + embedded switcher + popover script)
        │       └──► src/export/pdfExporter.ts   (jsPDF + svg2pdf.js + src/export/pdfDetails.ts)
        └──► src/engine/__tests__/timeline.test.ts (Automated 2D overlap, localization, schema & PDF invariants)
```

## State & Persistence

Managed centrally in `src/hooks/useTimelineState.ts`:

- **Persisted keys in `localStorage`**:
  - `cv-timeline-v2:document` — serialized canonical `TimelineDocument` including `translations` (falls back to bilingual `DEFAULT_TIMELINE_DOCUMENT` if missing or invalid).
  - `cv-timeline-v2:settings` — `TimelineSettings` (`orientation`, `density`, `sortDirection`, `compressGaps`, `uiLocale`).
  - `cv-timeline-v2:active-locale` — currently selected CV content language (`ContentLocale`), clamped to `getAvailableLanguages(doc)`.
- **Independent UI vs CV Language**:
  - **Studio UI language (`uiLocale: 'es' | 'en'`)** controls all menus, modals, tooltips, forms, and notifications via `src/i18n/ui.ts`, and syncs `document.documentElement.lang`.
  - **CV Content language (`activeContentLocale: ContentLocale`)** selects which language version of the candidate's CV renders on the canvas and exports. `resolveDocumentForLanguage(doc, activeContentLocale)` overlays `doc.translations[lang]` over base fields so layout, SVG, and PDF pipelines consume a standard single-language `TimelineDocument`.
  - Structural fields (`start`, `end`, `category` ID, `color`, `visible`, `order`, `url`, `profile.links`) are canonical and shared across all CV languages; text fields edit either the base root (when viewing `doc.locale`) or `doc.translations[activeContentLocale]`.
- **Undo / Redo**: `past` and `future` stacks capped at `MAX_HISTORY = 40`. Triggered from `Toolbar` or `Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`, `Ctrl/Cmd+Shift+Z` (ignored while focus is inside `<input>`, `<textarea>`, or `<select>`).
- **Orientation switch convention**: Switching to `horizontal` defaults `sortDirection` to `'asc'` (oldest left → newest right); switching to `vertical` defaults `sortDirection` to `'desc'` (newest top → oldest bottom). Users can invert either direction via the status bar toggle in `src/App.tsx`.

## Visual Design System & Fonts

All editorial tokens live in `src/theme/editorial.ts` and `src/index.css`:

- **Surfaces & Ink**:
  - Canvas paper: `#FAF8F4` (`EDITORIAL_TOKENS.paper`)
  - Warm chrome / pill surface: `#F4EFE6` (`EDITORIAL_TOKENS.paperWarm`)
  - Elevated card surface: `#FFFFFF` (`EDITORIAL_TOKENS.cardBg`)
  - Hairlines: `#E6E1D8` (`hairline`), `#D4CDC1` (`hairlineStrong`)
  - Text hierarchy: `#1C1917` (`ink`), `#57534E` (`inkSecondary`), `#8C857B` (`inkMuted`)
- **Typography**:
  - Display / headings: `Newsreader` (serif)
  - UI / cards / body: `Plus Jakarta Sans` (sans-serif)
  - All `.ttf` binaries in `public/fonts/` **must remain static TrueType fonts** (magic bytes `00 01 00 00`), not WOFF2 or variable fonts, because `jsPDF` + `svg2pdf.js` embed them directly via VFS.
- **Category colors**: `computeCategoryColors(hex)` pre-blends translucent fills and borders into **solid hex colors** (`blendHex`) so browser SVG, standalone HTML, and `svg2pdf.js` render identically without alpha compositing bugs.

## Non-Negotiable Architectural Invariants

1. **No v1 backward compatibility**: Only `schema_version: '2.0'` documents with `{ profile, events }` are accepted. Do not reintroduce legacy v1 format migrations.
2. **Strict `YYYY-MM` date model**: The layout engine and editor operate strictly on `YYYY-MM` and `'present'` (see `docs/schema-and-dates.md`). Bare `"YYYY"` strings are silently normalized at import time only as a safety net.
3. **Pure SVG for `svg2pdf.js` compatibility**: Never put `<foreignObject>`, CSS `var(--...)` custom properties, or Tailwind classes inside `src/render/svgBuilder.ts`. Every SVG primitive must use explicit presentation attributes (`fill`, `stroke`, `font-family`, `font-size`, `font-weight`).
4. **Canvas / SVG Builder parity**: Any visual geometry change made to `TimelineLayout` must be reflected in **both** `src/components/TimelineCanvas.tsx` (interactive studio) and `src/render/svgBuilder.ts` (SVG/HTML/PDF exports).
5. **Interactive legend preserves hidden categories**: `buildHeaderLayout` receives *all* sorted categories (including `visible: false`) so `TimelineCanvas.tsx` renders toggled-off categories as hollow circles with strikethrough and lets users re-enable them. Static exports (`svgBuilder.ts`) filter to `visible: true`.
6. **Zero 2D card overlaps**: Both vertical and horizontal layouts must maintain zero bounding-box collisions across all events and density modes (`cardsOverlap2D` is enforced in `timeline.test.ts`).
7. **Horizontal cards are always styled boxes**: Short horizontal cards keep the full tinted `'box'` container with a two-tone top duration bar (`accentBar` = exact temporal duration, `extensionBar` = muted continuation to readable card width).
8. **ATS-friendly PDF details**: PDF detail sections are strictly **single-column**, reverse-chronological per visible category, and linked from Page 1 timeline blocks via internal `/Dest` annotations.

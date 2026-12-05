# CV Timeline Studio — Technical Documentation

Agent-friendly technical reference for **CV Timeline Studio (v2)** — an Editorial / Swiss Minimalist React + TypeScript web application that turns structured v2 JSON career histories into interactive vector SVG timelines, self-contained HTML files, and 100% vectorized ATS-friendly PDFs.

## Documentation Map

| Document | Read when you need to... |
| :--- | :--- |
| [architecture.md](./architecture.md) | Understand the end-to-end data flow, state management, visual design system, bundled fonts, and non-negotiable architectural invariants. |
| [modules.md](./modules.md) | Find the exact file, exports, and responsibilities of any module, hook, engine file, exporter, or React component. |
| [schema-and-dates.md](./schema-and-dates.md) | Modify the v2 JSON schema, JSON parser/normalizer, LLM extraction prompt, date parsing, duration formatting, or same-month handoff logic. |
| [export-pipeline.md](./export-pipeline.md) | Work on SVG serialization, standalone HTML output, or vector PDF generation (continuous vs Letter/A4, single-column ATS cards, internal hyperlinks). |
| [doc-maintenance.md](./doc-maintenance.md) | Check the mandatory rules and trigger matrix for updating `docs/` and `AGENTS.md` whenever files or modules change. |

## Repository Structure

```text
cv-timeline/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml          # GitHub Actions CI: test + build (/cv-timeline/) + deploy GH Pages
├── AGENTS.md                         # Auto-discovered workspace rules & doc-sync policy for AI agents
├── README.md                         # User-facing project overview & dev commands
├── index.html                        # Vite SPA shell (#root mount, warm paper body classes)
├── package.json                      # Dependencies & scripts (dev, build, preview, test)
├── tsconfig.json                     # Strict TypeScript 7 config (ES2022, react-jsx, node + vite types)
├── vite.config.ts                    # Vite 8 + React + Tailwind v4 + Vitest (jsdom) + VITE_BASE_PATH
├── docs/                             # Technical & agent documentation (this folder)
│   ├── README.md                     # Documentation index, repo tree & quick task routing
│   ├── architecture.md               # Data flow, persistence, theme tokens, core invariants
│   ├── modules.md                    # Complete file-by-file module & export reference
│   ├── schema-and-dates.md           # Canonical v2 JSON contract, YYYY-MM date rules, LLM prompt
│   ├── export-pipeline.md            # SVG, Standalone HTML, and Vector PDF + hyperlink pipelines
│   └── doc-maintenance.md            # Mandatory rules & checklist for keeping docs in sync
├── public/
│   └── fonts/                        # Bundled static TrueType (.ttf) fonts for CSS & jsPDF/svg2pdf
│       ├── Newsreader-Regular.ttf
│       ├── Newsreader-Medium.ttf
│       ├── PlusJakartaSans-Regular.ttf
│       ├── PlusJakartaSans-Medium.ttf
│       ├── PlusJakartaSans-SemiBold.ttf
│       └── PlusJakartaSans-Bold.ttf
└── src/
    ├── main.tsx                      # React 19 StrictMode entrypoint
    ├── index.css                     # Tailwind CSS v4 import, @font-face declarations, scrollbar styles
    ├── vite-env.d.ts                 # Vite client & BASE_URL ambient types
    ├── App.tsx                       # Root studio layout, shortcuts, drag-and-drop, modal/drawer wiring
    ├── types/
    │   └── timeline.ts               # Core TypeScript domain types (TimelineDocument, Event, Settings)
    ├── theme/
    │   └── editorial.ts              # Editorial palette, color blending, deterministic category colors
    ├── i18n/
    │   ├── ui.ts                     # Bilingual Studio UI string dictionary (ES / EN) & browser locale detection
    │   └── contentLocale.ts          # Multi-language CV resolver, locale normalization & date/label dictionaries
    ├── data/
    │   └── defaultTimeline.ts        # Built-in bilingual (ES + EN) sample v2 timeline document
    ├── schema/
    │   ├── parser.ts                 # Markdown fence stripping + localized JSON.parse wrapper
    │   ├── migrate.ts                # v2 document + translations normalization, category auto-fill & bare-year fallback
    │   └── llmPrompt.ts              # ES & EN prompts (asks target languages + dates, emits v2 + translations JSON)
    ├── engine/
    │   ├── dates.ts                  # YYYY-MM / present parsing, interval math, range & duration formatting
    │   ├── textMeasure.ts            # Canvas 2D + deterministic Node/Vitest text measurement & word wrapping
    │   ├── layout.ts                 # Pure geometric vertical & horizontal layout engine (cards, lanes, ticks)
    │   └── __tests__/
    │       └── timeline.test.ts      # Vitest suite (dates, wrapping, layout overlaps, HTML, PDF & links)
    ├── render/
    │   └── svgBuilder.ts             # Pure SVG serializer (explicit presentation attrs, PDF text sanitizer)
    ├── export/
    │   ├── download.ts               # Filename slugifier & browser Blob download helpers
    │   ├── htmlExporter.ts           # Self-contained interactive HTML export with embedded popover JS
    │   ├── pdfDetails.ts             # Single-column ATS vector PDF detail cards + internal /Dest links
    │   └── pdfExporter.ts            # jsPDF + svg2pdf.js orchestrator (continuous & Letter/A4 modes)
    ├── hooks/
    │   └── useTimelineState.ts       # Document + settings + active CV language state, localStorage sync, 40-step undo/redo
    └── components/
        ├── Toolbar.tsx               # Sticky top bar (orientation, density, undo/redo, actions, ES/EN UI toggle)
        ├── TimelineCanvas.tsx        # Interactive React SVG viewport mirroring layout geometry
        ├── EventPopover.tsx          # Editorial hover detail card (category pill, duration, highlights, tags)
        ├── EventDrawer.tsx           # Right-side slide-over editor (translation-aware for active CV language)
        ├── ProfileModal.tsx          # Header/profile metadata & CV content language manager (+ restore example)
        ├── CategoryManagerPopover.tsx # Floating manager to rename (per language), reorder, recolor, toggle, or add lanes
        ├── ImportModal.tsx           # JSON file upload (auto-loads valid files) & paste-with-preview modal
        ├── PromptModal.tsx           # Copyable ES/EN multilingual LLM prompt modal
        └── ExportModal.tsx           # Multi-language HTML, per-language Vector PDF (ATS details), and SVG export
```

## Quick Task Routing

| If your task involves... | Primary files to read / edit |
| :--- | :--- |
| Adding or changing fields on profiles or events | `src/types/timeline.ts`, `src/i18n/contentLocale.ts`, `src/schema/migrate.ts`, `src/schema/llmPrompt.ts`, `src/engine/layout.ts`, `src/components/ProfileModal.tsx` or `EventDrawer.tsx`, `EventPopover.tsx`, `src/export/htmlExporter.ts`, `src/export/pdfDetails.ts` |
| Changing UI copy (ES/EN) or CV content localization | `src/i18n/ui.ts`, `src/i18n/contentLocale.ts`, `src/hooks/useTimelineState.ts`, `src/components/Toolbar.tsx`, `src/components/ProfileModal.tsx` |
| Changing date math, formatting, or sequential handoffs | `src/engine/dates.ts`, `src/engine/layout.ts` (`adjustSameMonthHandoffs`), `src/schema/migrate.ts` (`normalizeDateToken`) |
| Adjusting card spacing, sub-lanes, or axis ticks | `src/engine/layout.ts` (`DENSITY_CONFIG`, `buildAxisSegments`, `computeVerticalLayout`, `computeHorizontalLayout`) |
| Fixing SVG rendering or export parity | Keep `src/components/TimelineCanvas.tsx` and `src/render/svgBuilder.ts` in visual parity |
| Modifying PDF pages, ATS detail cards, or click-to-jump links | `src/export/pdfExporter.ts`, `src/export/pdfDetails.ts`, `src/components/ExportModal.tsx` |
| Changing interactive studio controls or keyboard shortcuts | `src/App.tsx`, `src/hooks/useTimelineState.ts`, `src/components/Toolbar.tsx` |

## Commands

```bash
npm run dev       # Start Vite dev server (default http://localhost:5173)
npm test          # Run Vitest unit & invariant suite once
npm run test:watch # Run Vitest in watch mode
npm run build     # Type-check (tsc --noEmit) + Vite production bundle (set VITE_BASE_PATH=/cv-timeline/ for GH Pages)
npm run preview   # Preview production build locally
```

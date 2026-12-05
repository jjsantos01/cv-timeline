---
description: Workspace architecture guide, core engineering invariants, and mandatory docs/ maintenance rules for CV Timeline Studio (v2).
---

# AGENTS.md — CV Timeline Studio (v2)

Read this guide first before making changes in this repository. Detailed technical references live in `docs/`.

## Quick Commands

- `npm run dev` — Start Vite dev server (`http://localhost:5173`)
- `npm test` — Run Vitest suite (`src/engine/__tests__/timeline.test.ts`)
- `npm run build` — Strict TypeScript check (`tsc --noEmit`) + Vite production build

## Documentation Index (`docs/`)

Start with `docs/README.md` for the complete directory tree and task routing, then load only the doc relevant to your task:

- `docs/README.md` — Repo file tree, quick task routing, commands
- `docs/architecture.md` — Data flow, `localStorage` state + undo/redo, editorial theme tokens, invariants
- `docs/modules.md` — File-by-file module and export inventory
- `docs/schema-and-dates.md` — Canonical v2 JSON schema, strict `YYYY-MM` date rules, same-month handoffs, LLM prompt
- `docs/export-pipeline.md` — SVG, Standalone HTML, and Vector PDF (ATS single-column details + internal `/Dest` links)
- `docs/doc-maintenance.md` — Full documentation update trigger matrix and checklist

## Core Engineering Invariants

1. **No v1 backward compatibility**: Only `schema_version: "2.0"` (`{ profile, events, translations? }`) is supported.
2. **Independent UI & CV localization**: Studio UI supports bilingual `es` / `en` via `src/i18n/ui.ts` (`settings.uiLocale`). Candidate CV content supports arbitrary ISO 639-1 languages via optional root `translations` overlays resolved through `resolveDocumentForLanguage` (`src/i18n/contentLocale.ts`); structural fields (`start`, `end`, `category`, `color`, `visible`, `order`, `links`, `url`) live only in the root.
3. **Strict `YYYY-MM` dates**: Engine and UI (`EventDrawer`) operate strictly on `YYYY-MM` and `"present"` (plus `null` for 1-month milestones). Only `src/schema/migrate.ts` and `parseDatePoint` keep a silent fallback normalizing bare `"YYYY"` -> `"YYYY-01"` (start) / `"YYYY-12"` (end).
4. **Pure SVG attributes for `svg2pdf.js`**: Never use `<foreignObject>`, CSS `var(--...)`, or Tailwind classes inside `src/render/svgBuilder.ts`. Keep visual parity between `TimelineCanvas.tsx` and `svgBuilder.ts`.
5. **Bundled static TrueType fonts**: Keep static `.ttf` fonts in `public/fonts/` (`Newsreader` and `Plus Jakarta Sans`). In `jsPDF`, use only registered styles `'normal'` and `'bold'` and sanitize strings via `sanitizePdfText`.
6. **Zero 2D card overlaps**: Every layout change must pass `npm test` (including `cardsOverlap2D` checks in vertical and horizontal modes).
7. **ATS-friendly PDF details**: Keep `src/export/pdfDetails.ts` single-column, reverse-chronological per visible category, and preserve internal Page 1 timeline-to-detail `/Dest` links.

## Mandatory Documentation Maintenance Rules

Whenever you add, move, rename, delete, or substantially refactor files, modules, schemas, or export behavior, **you MUST update the matching docs in the same commit**:

1. **File/folder added, moved, renamed, or deleted** -> Update the tree in `docs/README.md` and the file entry in `docs/modules.md` (and remove any stale filename references across `docs/` and `AGENTS.md`).
2. **Schema, date logic, or LLM prompt changed** -> Update `docs/schema-and-dates.md` and `docs/modules.md`.
3. **Layout engine, state persistence, theme, or architectural invariant changed** -> Update `docs/architecture.md` and `docs/modules.md` (and this file if a core invariant changed).
4. **SVG, HTML, or PDF export changed** -> Update `docs/export-pipeline.md` and `docs/modules.md`.
5. **Scripts, dependencies, or tooling changed** -> Update `docs/README.md`, `docs/architecture.md`, and this file.
6. Write all `docs/` and `AGENTS.md` content in concise **English**, verified directly against current source files. Keep `AGENTS.md` compact (well under 24 KB).

# Documentation Maintenance Rules

This repository treats `docs/` and `AGENTS.md` as **living architectural source of truth** so any human developer or AI coding agent can navigate the codebase immediately without full-repo scans.

## Golden Rule

**Any pull request or commit that changes repository structure, module contracts, schema fields, layout invariants, or export behavior MUST update the corresponding documentation in the same commit.**

## Change-to-Doc Trigger Matrix

Use this table whenever you modify the codebase:

| Code Change | Required Doc Updates |
| :--- | :--- |
| Add, move, rename, or delete any file or folder under `src/`, `public/`, or root | Update the directory tree in [docs/README.md](./README.md) and the file entry in [docs/modules.md](./modules.md). Update `AGENTS.md` if a top-level folder or key entrypoint changed. |
| Add/remove/change fields in `src/types/timeline.ts` or validation in `src/schema/` | Update [docs/schema-and-dates.md](./schema-and-dates.md) and [docs/modules.md](./modules.md). |
| Change date parsing, granularity, handoff math, or LLM prompt rules | Update [docs/schema-and-dates.md](./schema-and-dates.md) (and `AGENTS.md` if an invariant changed). |
| Change `computeTimelineLayout`, density/collision rules, theme tokens, or state persistence keys | Update [docs/architecture.md](./architecture.md) and [docs/modules.md](./modules.md). |
| Change SVG serialization, HTML export, PDF export, font loading, ATS card structure, or PDF hyperlinks | Update [docs/export-pipeline.md](./export-pipeline.md) and [docs/modules.md](./modules.md). |
| Add/change npm scripts, build config (`vite.config.ts`, `tsconfig.json`), or dependencies (`package.json`) | Update [docs/README.md](./README.md), [docs/architecture.md](./architecture.md), and `AGENTS.md`. |
| Add/change a UI component or modal interaction pattern | Update the `src/components/` table in [docs/modules.md](./modules.md) and Quick Task Routing in [docs/README.md](./README.md) if relevant. |

## Writing Standards for `docs/`

1. **Language**: Write all files in `docs/` and `AGENTS.md` in concise, direct **English**.
2. **Verify against code**: Never document symbols, file paths, or behaviors from memory. Check the actual file before updating docs.
3. **Keep `AGENTS.md` lean**: Keep root `AGENTS.md` compact (under ~4 KB; hard platform rule limit is 24 KB) — put high-level pointers and invariants in `AGENTS.md` and detailed reference material in `docs/`.
4. **No stale paths**: When removing or renaming a file, grep `docs/` and `AGENTS.md` for the old filename so zero broken references remain.
5. **Document *why* for invariants**: Whenever you fix a subtle bug (e.g., `svg2pdf.js` font/CSS constraints, horizontal flex clipping, ATS column order), record the invariant briefly in `docs/architecture.md` or `docs/export-pipeline.md` so future agents never reintroduce it.

## Pre-Commit Verification Checklist

Before committing structural or feature changes:

- [ ] Does the tree in `docs/README.md` match the actual files on disk?
- [ ] Does `docs/modules.md` list every new, renamed, or moved file with accurate exports?
- [ ] Are any schema, date, or export pipeline changes reflected in `docs/schema-and-dates.md` / `docs/export-pipeline.md`?
- [ ] Do `npm test` and `npm run build` pass with zero errors?

# JSON Schema v2 & Date Engine

## Canonical v2 JSON Schema

Defined in `src/types/timeline.ts` and validated/normalized in `src/schema/migrate.ts`:

```json
{
  "schema_version": "2.0",
  "locale": "en",
  "profile": {
    "name": "Full Name",
    "headline": "Short professional title (optional)",
    "location": "City, Country (optional)",
    "summary": "Concise 1-2 sentence executive summary (optional)",
    "links": {
      "email": "email@example.com",
      "linkedin": "https://www.linkedin.com/in/username",
      "website": "https://example.com"
    },
    "languages": [
      { "name": "Spanish", "level": "Native" },
      { "name": "English", "level": "Professional" }
    ]
  },
  "categories": [
    { "id": "experience", "label": "Experience", "color": "#2B4C7E", "visible": true, "order": 0 },
    { "id": "education", "label": "Education", "color": "#9B3D2B", "visible": true, "order": 1 }
  ],
  "events": [
    {
      "id": "evt-1",
      "category": "experience",
      "title": "Role or Degree Title",
      "organization": "Company or Institution",
      "location": "City, Country",
      "start": "2023-02",
      "end": "present",
      "description": "Concise 1-2 sentence summary.",
      "highlights": ["Measurable impact bullet (optional)"],
      "tags": ["Python", "ML", "Strategy"],
      "url": "https://example.com"
    }
  ],
  "translations": {
    "es": {
      "profile": {
        "headline": "Titular profesional breve (opcional)",
        "location": "Ciudad, País (opcional)",
        "summary": "Resumen ejecutivo conciso de 1 a 2 oraciones.",
        "languages": [
          { "name": "Español", "level": "Nativo" },
          { "name": "Inglés", "level": "Profesional" }
        ]
      },
      "categories": {
        "experience": "Experiencia",
        "education": "Educación"
      },
      "events": {
        "evt-1": {
          "title": "Puesto o Título Académico",
          "organization": "Empresa o Institución",
          "location": "Ciudad, País",
          "description": "Resumen conciso de 1 a 2 oraciones.",
          "highlights": ["Logro medible (opcional)"],
          "tags": ["Python", "ML", "Estrategia"]
        }
      }
    }
  }
}
```

### Normalization & Localization Rules (`src/schema/migrate.ts`, `src/i18n/contentLocale.ts`)

- **Required root properties**: `profile` (object) and `events` (array). Missing either throws a validation error (localized via `uiLocale`, no v1 fallback).
- **Multi-language `translations` overlay**:
  - `locale` is any normalized ISO 639-1 primary language code (`"es"`, `"en"`, `"fr"`, `"de"`, `"pt"`, `"it"`, etc.; regional tags like `"en-US"` normalize to `"en"`).
  - `translations` is **optional** (omitted for single-language CVs) and maps each additional language code to `{ profile?, categories?, events? }`.
  - Canonical structural fields (`start`, `end`, `category` ID, `color`, `visible`, `order`, `links`, `url`) live ONLY in the root and are inherited across all languages. Any omitted text field in a translation inherits cleanly from the base language via `resolveDocumentForLanguage`.
  - Redundant entries matching the base `locale` are stripped; both object-map (`{ "evt-1": {...} }`) and array (`[{ "id": "evt-1", ... }]`) shapes are normalized cleanly for LLM fault tolerance.
- **Categories are optional on input**: Any `event.category` not listed in `categories` is auto-created with a normalized slug ID (`normalizeCategoryId`), localized default label (`getDefaultCategoryLabel`), deterministic editorial color (`pickEditorialColor`), and semantic default order (`experience` -> `education` -> `fellowship`/`scholarship` -> `research` -> `teaching` -> `projects` -> `awards` -> custom).
- **Links**: Bare domains in `linkedin` or `website` automatically receive `https://`.
- **Languages**: Accepts either `{ name, level? }` objects or `"Spanish (Native)"` strings.
- **Tags**: Deduplicated case-insensitively and capped at 8 per event during normalization.
- **Locale detection**: Uses explicit normalized `raw.locale`, falling back to `'es'`.

---

## Strict `YYYY-MM` Date Model (`src/engine/dates.ts`)

To keep layout math, formatting, and editing simple and unambiguous, the engine uses a **single month-level granularity** (`'month' | 'present'`):

| Field | Canonical Values | Meaning |
| :--- | :--- | :--- |
| `start` | `"YYYY-MM"` | Inclusive start of month: `year + (month - 1) / 12` |
| `end` | `"YYYY-MM"` | Inclusive end of month: `year + month / 12` |
| `end` | `"present"` | Ongoing role; resolves to `refYear + refMonth / 12` (current month) |
| `end` | `null` or omitted | Single-month point milestone (`endPoint = startPoint`, duration `1 mo` / `1 mes`) |

### Safety-Net Normalization for Bare Years

If an external JSON or LLM still emits bare `"YYYY"` tokens:
- `normalizeDateToken(raw, 'start')` silently converts `"YYYY"` -> `"YYYY-01"`.
- `normalizeDateToken(raw, 'end')` silently converts `"YYYY"` -> `"YYYY-12"`.
- `parseDatePoint(raw, refDate, boundary)` mirrors the same fallback if called directly.
- `"present"` aliases (`current`, `present`, `presente`, `actual`, `actualidad`, `hoy`, `now`, `ongoing`, `to date`, `présent`, `heute`, `heden`) normalize to `'present'`.
- Events with an unparseable `start` or `start === 'present'` are skipped and reported in `warnings[]`.

### Same-Month Handoffs (`src/engine/layout.ts`)

When two non-milestone events in the **same category** share a transition month (e.g., Job A ends `2018-04` and Job B starts `2018-04`), inclusive month intervals would overlap by 1 month and force a parallel sub-lane.

`adjustSameMonthHandoffs` detects any month `M` present in both `monthStarts` and `monthEnds` within a category and splits both boundaries cleanly at mid-month (`year + (month - 0.5) / 12`), while keeping the displayed `dateLabel` unchanged (`Nov 2015 – Apr 2018` and `Apr 2018 – Jan 2024`). Sequential transitions therefore stack cleanly in the same sub-lane.

---

## LLM Extraction Prompt (`src/schema/llmPrompt.ts`)

`buildLlmPrompt(locale)` outputs the official ES/EN instructions for ChatGPT, Claude, or Gemini:

1. **Language & date clarification before JSON**: Explicitly instructs the LLM to ask which language(s) (and primary language) the user wants if not yet specified, combined into 1–2 brief questions with any missing/ambiguous date clarifications.
2. **Multi-language schema**: Instructs the LLM to omit `"translations"` for single-language CVs, or emit `"translations": { "<lang>": { "profile", "categories", "events" } }` keyed by ISO 639-1 code and matching base IDs when multiple languages are requested (never duplicating dates, links, or URLs).
3. Emits strict `"YYYY-MM"` (or `"end": "present"` / `null` for 1-month milestones) — never bare `"YYYY"`.
4. Instructs the LLM to infer realistic months from CV context (academic calendars or adjacent roles) to avoid artificial overlaps, falling back to January (`-01`) for start and December (`-12`) for end only when unambiguous and no further context is available.

import { UiLocale } from '../types/timeline';

export function buildLlmPrompt(locale: UiLocale = 'es'): string {
  if (locale === 'en') {
    return `You are a structured multilingual CV parser. Read the attached CV / LinkedIn PDF and convert the career history into a single valid JSON document following this exact schema.

Before generating the JSON:
1. Languages: If the user has NOT yet stated which language(s) they want for the CV timeline (for example: English only, Spanish only, bilingual English + Spanish, or any other combination such as French, German, Portuguese, etc.), first ask the user which language(s) they want and which should be the primary language.
2. Dates: At the same time, if any key dates are missing, ambiguous, or create artificial overlaps (for example, two consecutive degrees sharing a boundary year with no months listed), include 1-2 brief clarifying questions in that same message.
If the user has ALREADY specified the target language(s) AND all dates are clear or unambiguously inferable from context, return ONLY raw valid JSON (no markdown fences, no commentary).

Schema:
{
  "schema_version": "2.0",
  "locale": "en",
  "profile": {
    "name": "Full Name",
    "headline": "Short professional title or positioning line (optional)",
    "location": "City, Country (optional)",
    "summary": "Concise 1-2 sentence executive summary of the career.",
    "links": {
      "email": "email@example.com (optional)",
      "linkedin": "https://www.linkedin.com/in/username (optional)",
      "website": "https://example.com (optional)"
    },
    "languages": [
      { "name": "English", "level": "Native" },
      { "name": "Spanish", "level": "Professional" }
    ]
  },
  "categories": [
    { "id": "experience", "label": "Experience" },
    { "id": "education", "label": "Education" }
  ],
  "events": [
    {
      "id": "evt-1",
      "category": "experience",
      "title": "Role or Degree Title",
      "organization": "Company or Institution",
      "location": "City, Country (optional)",
      "start": "YYYY-MM",
      "end": "YYYY-MM or \"present\" or null",
      "description": "Concise 1-2 sentence summary of focus or scope.",
      "highlights": ["Short bullet of measurable impact (optional, max 3)"],
      "tags": ["Python", "ML", "Strategy"]
    }
  ],
  "translations": {
    "es": {
      "profile": {
        "headline": "Titular profesional breve (opcional)",
        "location": "Ciudad, País (opcional)",
        "summary": "Resumen ejecutivo conciso de 1 a 2 oraciones.",
        "languages": [
          { "name": "Inglés", "level": "Nativo" },
          { "name": "Español", "level": "Profesional" }
        ]
      },
      "categories": {
        "experience": "Experiencia",
        "education": "Educación"
      },
      "events": {
        "evt-1": {
          "title": "Puesto o Título Académico",
          "organization": "Empresa o Institución (omitir si no cambia)",
          "location": "Ciudad, País (opcional)",
          "description": "Resumen conciso de 1 a 2 oraciones.",
          "highlights": ["Logro breve medible (opcional, máx. 3)"],
          "tags": ["Python", "ML", "Estrategia"]
        }
      }
    }
  }
}

Rules:
1. Localization & "translations":
   - Single language requested: Set "locale" to its ISO 639-1 code (e.g. "en", "es", "fr", "de", "pt"), write all fields in that language, and OMIT "translations".
   - Multiple languages requested: Set "locale" to the primary language and place the primary version in "profile", "categories", and "events". Add a "translations" object keyed by each additional ISO 639-1 code (e.g. "es", "fr", "de"), translating profile fields, category labels (keyed by category "id"), and event text fields (keyed by exact event "id").
   - Never repeat "start", "end", "category", "links", or "url" inside "translations" — those are shared from the root. Proper nouns or fields identical across languages may be omitted in a translation entry to inherit from the base event.
2. Strict "YYYY-MM" dates: Every "start" and non-ongoing "end" MUST use "YYYY-MM" (never bare "YYYY"). Use "end": "present" for ongoing roles.
3. Year-only or ambiguous dates: When the CV only lists a year, infer realistic months from context first (typical academic calendars or continuity with adjacent roles/degrees to avoid artificial overlaps). If genuine doubt remains or a key date is missing, ask briefly before emitting JSON. Otherwise, default to January ("YYYY-01") for start and December ("YYYY-12") for end.
4. Single-month milestones: For a one-month event (e.g., short workshop, award, or graduation milestone), set "end" equal to "start" or null.
5. Categories: Use "experience" and "education" as core categories, and freely add extra categories (e.g. "fellowships", "projects", "teaching", "awards") only if the CV clearly has them — define each used category in "categories".
6. Exclude isolated online courses/certificates unless they are formal academic diplomas or intensive bootcamps.
7. Keep descriptions crisp (~140 chars), extract 2-3 short highlights only when the CV has rich details, and include 2-5 concise tags (tools, methods, or domains) per role. Omit empty fields or empty arrays.`;
  }

  return `Eres un extractor estructurado y multilingüe de currículums. Lee el CV / PDF de LinkedIn adjunto y transforma la trayectoria profesional en un único JSON válido siguiendo exactamente este esquema.

Antes de generar el JSON:
1. Idiomas: Si el usuario AÚN NO ha indicado en qué idioma(s) desea su timeline (por ejemplo: solo español, solo inglés, bilingüe español + inglés, o cualquier otra combinación como francés, alemán, portugués, etc.), pregúntale primero qué idioma(s) desea y cuál será el idioma principal.
2. Fechas: En ese mismo mensaje (1 o 2 preguntas breves en total), pregunta también si faltan fechas clave, hay ambigüedad o posibles traslapes artificiales (por ejemplo, dos estudios que comparten año sin mes indicado).
Si el usuario YA especificó los idiomas deseados Y todas las fechas están claras o pueden inferirse sin ambigüedad del contexto, devuelve ÚNICAMENTE el JSON válido (sin bloques markdown ni texto adicional).

Esquema:
{
  "schema_version": "2.0",
  "locale": "es",
  "profile": {
    "name": "Nombre Completo",
    "headline": "Titular profesional breve (opcional)",
    "location": "Ciudad, País (opcional)",
    "summary": "Resumen ejecutivo conciso de 1 a 2 oraciones sobre su trayectoria.",
    "links": {
      "email": "correo@ejemplo.com (opcional)",
      "linkedin": "https://www.linkedin.com/in/usuario (opcional)",
      "website": "https://ejemplo.com (opcional)"
    },
    "languages": [
      { "name": "Español", "level": "Nativo" },
      { "name": "Inglés", "level": "Profesional" }
    ]
  },
  "categories": [
    { "id": "experience", "label": "Experiencia" },
    { "id": "education", "label": "Educación" }
  ],
  "events": [
    {
      "id": "evt-1",
      "category": "experience",
      "title": "Puesto o Título Académico",
      "organization": "Empresa o Institución",
      "location": "Ciudad, País (opcional)",
      "start": "YYYY-MM",
      "end": "YYYY-MM o \"present\" o null",
      "description": "Resumen conciso de 1 a 2 oraciones sobre el enfoque del rol.",
      "highlights": ["Logro o responsabilidad clave breve (opcional, máx. 3)"],
      "tags": ["Python", "ML", "Estrategia"]
    }
  ],
  "translations": {
    "en": {
      "profile": {
        "headline": "Short professional title (optional)",
        "location": "City, Country (optional)",
        "summary": "Concise 1-2 sentence executive summary.",
        "languages": [
          { "name": "Spanish", "level": "Native" },
          { "name": "English", "level": "Professional" }
        ]
      },
      "categories": {
        "experience": "Experience",
        "education": "Education"
      },
      "events": {
        "evt-1": {
          "title": "Role or Degree Title",
          "organization": "Company or Institution (omit if unchanged)",
          "location": "City, Country (optional)",
          "description": "Concise 1-2 sentence summary.",
          "highlights": ["Short measurable impact bullet (optional, max 3)"],
          "tags": ["Python", "ML", "Strategy"]
        }
      }
    }
  }
}

Reglas:
1. Localización y "translations":
   - Un solo idioma solicitado: Usa su código ISO 639-1 en "locale" (ej. "es", "en", "fr", "de", "pt"), redacta todo el contenido en ese idioma y OMITE "translations".
   - Varios idiomas solicitados: Usa el idioma principal en "locale" y escribe la versión principal en "profile", "categories" y "events". Agrega "translations" con una clave por cada código ISO 639-1 adicional (ej. "en", "fr", "de"), traduciendo "profile", las etiquetas de "categories" (indexadas por "id") y los textos de "events" (indexados exactamente por su "id").
   - Nunca repitas "start", "end", "category", "links" ni "url" dentro de "translations" — se comparten desde la raíz. Los nombres propios o campos idénticos entre idiomas pueden omitirse en la traducción para heredarse del evento base.
2. Formato estricto "YYYY-MM": Todas las fechas de inicio y fin deben usar "YYYY-MM" (nunca solo "YYYY"). Para puestos vigentes usa "end": "present".
3. Fechas solo con año o ambiguas: Cuando el CV indique únicamente el año, intenta inferir el mes real a partir del contexto (ciclos académicos habituales o continuidad con puestos y estudios adyacentes para evitar traslapes artificiales). Si persiste duda real o falta alguna fecha clave, pregúntale brevemente al usuario antes de emitir el JSON. Si no hay contexto adicional ni conflicto, asume enero ("YYYY-01") para el inicio y diciembre ("YYYY-12") para el fin.
4. Hitos puntuales de un mes: Para un evento de un solo mes, deja "end" igual que "start" o null.
5. Categorías libres: Usa "experience" y "education" como base, y agrega categorías adicionales (ej. "fellowships", "research", "teaching", "projects", "awards") solo si el CV tiene hitos relevantes de ese tipo — declara cada categoría usada en "categories".
6. Omite cursos en línea sueltos (Coursera, Udemy, etc.); conserva títulos formales, diplomados universitarios o bootcamps intensivos.
7. Mantén las descripciones claras y concisas (~140 caracteres), extrae 2-3 highlights breves cuando el CV tenga detalle de logros, e incluye 2-5 etiquetas (herramientas, metodologías o áreas) por rol. Omite campos vacíos.`;
}

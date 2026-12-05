import { TimelineLocale } from '../types/timeline';

export function buildLlmPrompt(locale: TimelineLocale = 'es'): string {
  if (locale === 'en') {
    return `You are a structured CV parser. Read the attached CV / LinkedIn PDF and convert the career history into a single valid JSON document following this exact schema.

If all dates are clear or can be inferred unambiguously from context, return ONLY raw valid JSON (no markdown fences, no commentary). If any key dates are missing, ambiguous, or create artificial overlaps (for example, two consecutive degrees sharing a boundary year with no months listed), first ask the user 1-2 brief clarifying questions before generating the final JSON.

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
      { "name": "Spanish", "level": "Native" },
      { "name": "English", "level": "Professional" }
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
  ]
}

Rules:
1. Strict "YYYY-MM" dates: Every "start" and non-ongoing "end" MUST use "YYYY-MM" (never bare "YYYY"). Use "end": "present" for ongoing roles.
2. Year-only or ambiguous dates: When the CV only lists a year, infer realistic months from context first (typical academic calendars or continuity with adjacent roles/degrees to avoid artificial overlaps). If genuine doubt remains or a key date is missing, ask the user briefly before emitting JSON. Otherwise, default to January ("YYYY-01") for start and December ("YYYY-12") for end.
3. Single-month milestones: For a one-month event (e.g., short workshop, award, or graduation milestone), set "end" equal to "start" or null.
4. Categories: Use "experience" and "education" as core categories, and freely add extra categories (e.g. "fellowships", "projects", "teaching", "awards") only if the CV clearly has them — define each used category in "categories".
5. Exclude isolated online courses/certificates unless they are formal academic diplomas or intensive bootcamps.
6. Keep descriptions crisp (~140 chars), extract 2-3 short highlights only when the CV has rich details, and include 2-5 concise tags (tools, methods, or domains) per role. Omit empty fields or empty arrays.`;
  }

  return `Eres un extractor estructurado de currículums. Lee el CV / PDF de LinkedIn adjunto y transforma la trayectoria profesional en un único JSON válido siguiendo exactamente este esquema.

Si todas las fechas están claras o pueden inferirse sin ambigüedad a partir del contexto, devuelve ÚNICAMENTE el JSON válido (sin bloques markdown ni texto adicional). Si faltan fechas clave, hay ambigüedad o posibles traslapes artificiales (por ejemplo, dos estudios que comparten año sin mes indicado), haz primero 1 o 2 preguntas breves al usuario para aclararlas antes de generar el JSON final.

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
  ]
}

Reglas:
1. Formato estricto "YYYY-MM": Todas las fechas de inicio y fin deben usar "YYYY-MM" (nunca solo "YYYY"). Para puestos vigentes usa "end": "present".
2. Fechas solo con año o ambiguas: Cuando el CV indique únicamente el año, intenta inferir el mes real a partir del contexto (ciclos académicos habituales o continuidad con puestos y estudios adyacentes para evitar traslapes artificiales). Si persiste duda real o falta alguna fecha clave, pregúntale brevemente al usuario antes de emitir el JSON. Si no hay contexto adicional ni conflicto, asume enero ("YYYY-01") para el inicio y diciembre ("YYYY-12") para el fin.
3. Hitos puntuales de un mes: Para un evento de un solo mes, deja "end" igual que "start" o null.
4. Categorías libres: Usa "experience" y "education" como base, y agrega categorías adicionales (ej. "fellowships", "research", "teaching", "projects", "awards") solo si el CV tiene hitos relevantes de ese tipo — declara cada categoría usada en "categories".
5. Omite cursos en línea sueltos (Coursera, Udemy, etc.); conserva títulos formales, diplomados universitarios o bootcamps intensivos.
6. Mantén las descripciones claras y concisas (~140 caracteres), extrae 2-3 highlights breves cuando el CV tenga detalle de logros, e incluye 2-5 etiquetas (herramientas, metodologías o áreas) por rol. Omite campos vacíos.`;
}

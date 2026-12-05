import { NormalizeResult, normalizeDocument } from './migrate';

export interface ParseTimelineJsonResult extends NormalizeResult {}

/**
 * Strips markdown code fences and surrounding LLM chatter before parsing JSON.
 */
export function extractJsonCandidate(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function parseTimelineJson(rawText: string): ParseTimelineJsonResult {
  if (!rawText || !rawText.trim()) {
    throw new Error('El texto JSON está vacío.');
  }

  const candidate = extractJsonCandidate(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`JSON inválido: ${msg}`);
  }

  return normalizeDocument(parsed);
}

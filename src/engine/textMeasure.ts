let measureCtx: CanvasRenderingContext2D | null | undefined;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (measureCtx !== undefined) return measureCtx;
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      measureCtx = canvas.getContext('2d');
      return measureCtx;
    } catch {
      measureCtx = null;
      return null;
    }
  }
  measureCtx = null;
  return null;
}

const WIDE_CHARS = new Set(['W', 'M', 'm', 'w', 'G', 'O', 'Q', 'D', 'H', 'N', 'U']);
const NARROW_CHARS = new Set(['i', 'l', 'I', 'j', 't', 'f', 'r', '.', ',', ':', ';', '|', ' ', '-', '–', '·']);

/**
 * Measures approximate width of text in pixels using Canvas 2D when available,
 * falling back to deterministic glyph-width estimation in Node/Vitest.
 */
export function measureTextWidth(
  text: string,
  fontSize: number,
  fontWeight: number | string = 400,
  fontFamily: string = 'Plus Jakarta Sans, sans-serif'
): number {
  if (!text) return 0;
  const ctx = getMeasureContext();
  if (ctx) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const width = ctx.measureText(text).width;
    if (width > 0) return width;
  }

  // Deterministic character-width fallback
  const boldFactor = Number(fontWeight) >= 600 || fontWeight === 'bold' ? 1.05 : 1.0;
  let units = 0;
  for (const ch of text) {
    if (NARROW_CHARS.has(ch)) units += 0.3;
    else if (WIDE_CHARS.has(ch)) units += 0.76;
    else if (ch >= 'A' && ch <= 'Z') units += 0.66;
    else units += 0.54;
  }
  return units * fontSize * boldFactor;
}

export interface WrappedTextResult {
  lines: string[];
  truncated: boolean;
}

/**
 * Wraps text strictly at word boundaries (never splits words mid-token).
 * Appends an ellipsis cleanly if lines exceed maxLines.
 */
export function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  fontWeight: number | string = 400,
  fontFamily: string = 'Plus Jakarta Sans, sans-serif',
  maxLines: number = 10
): WrappedTextResult {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean || maxWidth <= 8 || maxLines <= 0) {
    return { lines: [], truncated: Boolean(clean) };
  }

  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (measureTextWidth(candidate, fontSize, fontWeight, fontFamily) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
      current = word;
    } else {
      // Single word wider than maxWidth: keep whole word if possible, or ellipsize cleanly
      let clipped = word;
      while (
        clipped.length > 2 &&
        measureTextWidth(`${clipped}…`, fontSize, fontWeight, fontFamily) > maxWidth
      ) {
        clipped = clipped.slice(0, -1);
      }
      lines.push(clipped.length < word.length ? `${clipped}…` : clipped);
      truncated = truncated || clipped.length < word.length;
      if (lines.length >= maxLines) {
        if (i < words.length - 1) truncated = true;
        current = '';
        break;
      }
      current = '';
    }
  }

  if (!truncated && current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else {
      truncated = true;
    }
  }

  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1].replace(/[.,;:\s]+$/, '');
    if (!last.endsWith('…')) {
      while (
        last.length > 1 &&
        measureTextWidth(`${last}…`, fontSize, fontWeight, fontFamily) > maxWidth
      ) {
        const lastSpace = last.lastIndexOf(' ');
        if (lastSpace > 0) {
          last = last.slice(0, lastSpace);
        } else {
          last = last.slice(0, -1);
        }
      }
      lines[lines.length - 1] = `${last}…`;
    }
  }

  return { lines, truncated };
}

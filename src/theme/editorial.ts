export const EDITORIAL_TOKENS = {
  paper: '#FAF8F4',
  paperWarm: '#F4EFE6',
  cardBg: '#FFFFFF',
  hairline: '#E6E1D8',
  hairlineStrong: '#D4CDC1',
  ink: '#1C1917',
  inkSecondary: '#57534E',
  inkMuted: '#8C857B',
  serifFont: "'Newsreader', Georgia, 'Times New Roman', serif",
  sansFont: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
} as const;

export const EDITORIAL_PALETTE = [
  '#2B4C7E', // Ink Navy
  '#9B3D2B', // Terracotta
  '#2E6B56', // Sage Forest
  '#A67526', // Warm Ochre
  '#6B4C7A', // Muted Plum
  '#4A5568', // Slate Charcoal
  '#2A6F7B', // Deep Teal
  '#7C4D3B', // Umber
] as const;

const SEMANTIC_CATEGORY_COLORS: Record<string, string> = {
  experience: '#2B4C7E',
  experiencia: '#2B4C7E',
  work: '#2B4C7E',
  job: '#2B4C7E',
  jobs: '#2B4C7E',
  career: '#2B4C7E',
  education: '#9B3D2B',
  educacion: '#9B3D2B',
  academic: '#9B3D2B',
  degrees: '#9B3D2B',
  fellowship: '#2E6B56',
  fellowships: '#2E6B56',
  scholarship: '#2E6B56',
  scholarships: '#2E6B56',
  becas: '#2E6B56',
  research: '#2E6B56',
  investigacion: '#2E6B56',
  projects: '#A67526',
  proyectos: '#A67526',
  awards: '#A67526',
  premios: '#A67526',
  teaching: '#6B4C7A',
  docencia: '#6B4C7A',
  publications: '#6B4C7A',
  publicaciones: '#6B4C7A',
  volunteering: '#2A6F7B',
  leadership: '#2A6F7B',
};

export interface CategoryColorSet {
  accent: string;
  cardFill: string;
  cardBorder: string;
  badgeFill: string;
  badgeText: string;
  pillDot: string;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [43, 76, 126];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Blend foreground hex color over background hex color with alpha in [0, 1].
 * Returns solid hex string so SVG and svg2pdf.js render identically without opacity quirks.
 */
export function blendHex(fgHex: string, bgHex: string, alpha: number): string {
  const [fr, fg, fb] = parseHex(fgHex);
  const [br, bg, bb] = parseHex(bgHex);
  return toHex(
    br + (fr - br) * alpha,
    bg + (fg - bg) * alpha,
    bb + (fb - bb) * alpha
  );
}

export function normalizeHex(hex: string): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r, g, b);
}

export function computeCategoryColors(accentHex: string): CategoryColorSet {
  const accent = normalizeHex(accentHex);
  return {
    accent,
    cardFill: blendHex(accent, '#FFFFFF', 0.055),
    cardBorder: blendHex(accent, '#E6E1D8', 0.28),
    badgeFill: blendHex(accent, '#FFFFFF', 0.12),
    badgeText: blendHex(accent, '#1C1917', 0.85),
    pillDot: accent,
  };
}

export function pickEditorialColor(categoryId: string, usedColors: Set<string>): string {
  const normalized = categoryId.toLowerCase().trim().replace(/[^a-z0-9]+/g, '');
  const semantic = SEMANTIC_CATEGORY_COLORS[normalized];
  if (semantic && !usedColors.has(semantic.toUpperCase())) {
    return semantic;
  }
  for (const paletteHex of EDITORIAL_PALETTE) {
    if (!usedColors.has(paletteHex.toUpperCase())) {
      return paletteHex;
    }
  }
  let hash = 0;
  for (let i = 0; i < categoryId.length; i++) {
    hash = (hash * 31 + categoryId.charCodeAt(i)) >>> 0;
  }
  return EDITORIAL_PALETTE[hash % EDITORIAL_PALETTE.length];
}

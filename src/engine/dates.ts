import { TimelineLocale } from '../types/timeline';

export type DateGranularity = 'month' | 'present';

export interface ParsedDatePoint {
  raw: string;
  year: number;
  month: number; // 1..12
  granularity: DateGranularity;
  isPresent: boolean;
}

export interface NumericInterval {
  startNum: number;
  endNum: number;
  startPoint: ParsedDatePoint;
  endPoint: ParsedDatePoint;
  isOngoing: boolean;
  isPointMilestone: boolean;
}

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseDatePoint(
  rawInput: string | null | undefined,
  referenceDate: Date = new Date(),
  boundary: 'start' | 'end' = 'start'
): ParsedDatePoint {
  const raw = (rawInput ?? '').trim();
  const lower = raw.toLowerCase();

  if (!raw || lower === 'present' || lower === 'presente' || lower === 'current') {
    return {
      raw: 'present',
      year: referenceDate.getFullYear(),
      month: referenceDate.getMonth() + 1,
      granularity: 'present',
      isPresent: true,
    };
  }

  const ym = raw.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (ym) {
    const year = parseInt(ym[1], 10);
    const month = Math.min(12, Math.max(1, parseInt(ym[2], 10)));
    return {
      raw: `${year}-${String(month).padStart(2, '0')}`,
      year,
      month,
      granularity: 'month',
      isPresent: false,
    };
  }

  // Safety-net fallback for bare 4-digit years ("YYYY" -> Jan for start, Dec for end)
  const fallbackMonth = boundary === 'start' ? 1 : 12;
  const anyYear = raw.match(/(\d{4})/);
  const year = anyYear ? parseInt(anyYear[1], 10) : referenceDate.getFullYear();
  return {
    raw: `${year}-${String(fallbackMonth).padStart(2, '0')}`,
    year,
    month: fallbackMonth,
    granularity: 'month',
    isPresent: false,
  };
}

export function resolveEventInterval(
  startRaw: string,
  endRaw: string | null | undefined,
  referenceDate: Date = new Date()
): NumericInterval {
  const startPoint = parseDatePoint(startRaw, referenceDate, 'start');
  const hasExplicitEnd = endRaw !== undefined && endRaw !== null && endRaw.trim() !== '';
  const endPoint = hasExplicitEnd
    ? parseDatePoint(endRaw, referenceDate, 'end')
    : startPoint;
  const isOngoing = endPoint.isPresent;

  const isSingleMonth =
    !isOngoing &&
    startPoint.year === endPoint.year &&
    startPoint.month === endPoint.month;

  const startNum = startPoint.year + (startPoint.month - 1) / 12;
  let endNum = endPoint.year + endPoint.month / 12;

  if (endNum < startNum) {
    endNum = startNum + 1 / 12;
  }

  return {
    startNum,
    endNum,
    startPoint,
    endPoint,
    isOngoing,
    isPointMilestone: isSingleMonth || !hasExplicitEnd,
  };
}

export function formatSingleDate(point: ParsedDatePoint, locale: TimelineLocale): string {
  if (point.isPresent) {
    return locale === 'es' ? 'Presente' : 'Present';
  }
  const months = locale === 'es' ? MONTHS_ES : MONTHS_EN;
  return `${months[point.month - 1]} ${point.year}`;
}

export function formatDateRange(
  startRaw: string,
  endRaw: string | null | undefined,
  locale: TimelineLocale,
  referenceDate: Date = new Date()
): string {
  const interval = resolveEventInterval(startRaw, endRaw, referenceDate);
  const startLabel = formatSingleDate(interval.startPoint, locale);
  const endLabel = formatSingleDate(interval.endPoint, locale);

  if (!interval.isOngoing && startLabel === endLabel) {
    return startLabel;
  }
  return `${startLabel} – ${endLabel}`;
}

export function formatDuration(
  startRaw: string,
  endRaw: string | null | undefined,
  locale: TimelineLocale,
  referenceDate: Date = new Date()
): string {
  const interval = resolveEventInterval(startRaw, endRaw, referenceDate);
  const { startPoint, endPoint } = interval;

  const startMonths = startPoint.year * 12 + (startPoint.month - 1);
  const endMonths = endPoint.year * 12 + endPoint.month;
  const totalMonths = Math.max(1, endMonths - startMonths);

  const yrs = Math.floor(totalMonths / 12);
  const mos = totalMonths % 12;

  if (locale === 'es') {
    const parts: string[] = [];
    if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'año' : 'años'}`);
    if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mes' : 'meses'}`);
    return parts.join(' ') || '1 mes';
  }

  const parts: string[] = [];
  if (yrs > 0) parts.push(`${yrs} ${yrs === 1 ? 'yr' : 'yrs'}`);
  if (mos > 0) parts.push(`${mos} ${mos === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ') || '1 mo';
}

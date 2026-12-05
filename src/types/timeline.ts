export type TimelineLocale = 'es' | 'en';
export type TimelineOrientation = 'vertical' | 'horizontal';
export type TimelineDensity = 'compact' | 'balanced' | 'spacious';
export type SortDirection = 'desc' | 'asc';

export interface ProfileLinks {
  email?: string;
  linkedin?: string;
  website?: string;
}

export interface ProfileLanguage {
  name: string;
  level?: string;
}

export interface TimelineProfile {
  name: string;
  headline?: string;
  summary?: string;
  location?: string;
  links?: ProfileLinks;
  languages?: ProfileLanguage[];
  contact?: string;
}

export interface CategoryConfig {
  id: string;
  label: string;
  color: string;
  visible: boolean;
  order: number;
}

export interface TimelineEvent {
  id: string;
  category: string;
  title: string;
  organization?: string;
  location?: string;
  start: string; // 'YYYY-MM'
  end?: string | null; // 'YYYY-MM', 'present', or null/omitted
  description?: string;
  highlights?: string[];
  tags?: string[];
  url?: string;
}

export interface TimelineDocument {
  schema_version: '2.0';
  locale: TimelineLocale;
  profile: TimelineProfile;
  categories: CategoryConfig[];
  events: TimelineEvent[];
}

export interface TimelineSettings {
  orientation: TimelineOrientation;
  density: TimelineDensity;
  sortDirection: SortDirection;
  compressGaps: boolean;
}

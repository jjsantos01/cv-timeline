export type UiLocale = 'es' | 'en';
export type ContentLocale = string;
export type TimelineLocale = ContentLocale;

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

export interface ProfileTranslation {
  name?: string;
  headline?: string;
  summary?: string;
  location?: string;
  languages?: ProfileLanguage[];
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

export interface EventTranslation {
  title?: string;
  organization?: string;
  location?: string;
  description?: string;
  highlights?: string[];
  tags?: string[];
}

export interface DocumentTranslation {
  profile?: ProfileTranslation;
  categories?: Record<string, string>;
  events?: Record<string, EventTranslation>;
}

export interface TimelineDocument {
  schema_version: '2.0';
  locale: ContentLocale;
  profile: TimelineProfile;
  categories: CategoryConfig[];
  events: TimelineEvent[];
  translations?: Record<ContentLocale, DocumentTranslation>;
}

export interface TimelineSettings {
  orientation: TimelineOrientation;
  density: TimelineDensity;
  sortDirection: SortDirection;
  compressGaps: boolean;
  uiLocale?: UiLocale;
}

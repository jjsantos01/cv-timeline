import React, { useEffect, useState } from 'react';
import { Globe, Plus, RotateCcw, X } from 'lucide-react';
import {
  ContentLocale,
  ProfileLanguage,
  ProfileLinks,
  TimelineDocument,
  TimelineProfile,
  UiLocale,
} from '../types/timeline';
import {
  COMMON_CV_LANGUAGES,
  getContentStrings,
  getLanguageNativeName,
  normalizeLocaleCode,
  resolveDocumentForLanguage,
} from '../i18n/contentLocale';
import { getUiStrings } from '../i18n/ui';

function formatLanguagesInput(langs?: ProfileLanguage[]): string {
  if (!langs || langs.length === 0) return '';
  return langs.map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ');
}

function parseLanguagesInput(raw: string): ProfileLanguage[] | undefined {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return undefined;
  return parts.map((p) => {
    const m = p.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
    if (m && m[1].trim()) {
      return { name: m[1].trim(), level: m[2]?.trim() || undefined };
    }
    return { name: p };
  });
}

interface ProfileModalProps {
  isOpen: boolean;
  doc: TimelineDocument;
  uiLocale: UiLocale;
  availableLanguages: ContentLocale[];
  activeContentLocale: ContentLocale;
  onClose: () => void;
  onSelectContentLocale: (locale: ContentLocale) => void;
  onSaveProfile: (profile: TimelineProfile, targetLocale: ContentLocale) => void;
  onChangeBaseLocale: (locale: ContentLocale) => void;
  onAddContentLanguage: (code: ContentLocale) => ContentLocale | null;
  onRemoveContentLanguage: (code: ContentLocale) => void;
  onResetExample: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  doc,
  uiLocale,
  availableLanguages,
  activeContentLocale,
  onClose,
  onSelectContentLocale,
  onSaveProfile,
  onChangeBaseLocale,
  onAddContentLanguage,
  onRemoveContentLanguage,
  onResetExample,
}) => {
  const t = getUiStrings(uiLocale).profileModal;
  const baseLocale = normalizeLocaleCode(doc.locale) ?? 'es';
  const resolved = resolveDocumentForLanguage(doc, activeContentLocale);
  const profile = resolved.profile;

  const [name, setName] = useState(profile.name);
  const [headline, setHeadline] = useState(profile.headline ?? '');
  const [location, setLocation] = useState(profile.location ?? '');
  const [summary, setSummary] = useState(profile.summary ?? '');
  const [email, setEmail] = useState(doc.profile.links?.email ?? '');
  const [linkedin, setLinkedin] = useState(doc.profile.links?.linkedin ?? '');
  const [website, setWebsite] = useState(doc.profile.links?.website ?? '');
  const [languagesText, setLanguagesText] = useState(formatLanguagesInput(profile.languages));
  const [showAddLang, setShowAddLang] = useState(false);
  const [customLangCode, setCustomLangCode] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const current = resolveDocumentForLanguage(doc, activeContentLocale).profile;
    setName(current.name);
    setHeadline(current.headline ?? '');
    setLocation(current.location ?? '');
    setSummary(current.summary ?? '');
    setEmail(doc.profile.links?.email ?? '');
    setLinkedin(doc.profile.links?.linkedin ?? '');
    setWebsite(doc.profile.links?.website ?? '');
    setLanguagesText(formatLanguagesInput(current.languages));
    setShowAddLang(false);
    setCustomLangCode('');
  }, [isOpen, doc, activeContentLocale]);

  if (!isOpen) return null;

  const isBase = activeContentLocale === baseLocale;
  const suggestedLanguages = COMMON_CV_LANGUAGES.filter(
    (l) => !availableLanguages.includes(l.code)
  );

  const handleAddCustomLang = () => {
    const added = onAddContentLanguage(customLangCode);
    if (added) {
      setCustomLangCode('');
      setShowAddLang(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const links: ProfileLinks = {
      email: email.trim() || undefined,
      linkedin: linkedin.trim() || undefined,
      website: website.trim() || undefined,
    };
    const hasLinks = Boolean(links.email || links.linkedin || links.website);
    const defaultTitle = getContentStrings(activeContentLocale).defaultTimelineTitle;

    onSaveProfile(
      {
        name: name.trim() || defaultTitle,
        headline: headline.trim() || undefined,
        location: location.trim() || undefined,
        summary: summary.trim() || undefined,
        links: hasLinks ? links : undefined,
        languages: parseLanguagesInput(languagesText),
      },
      activeContentLocale
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[540px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">{t.title}</h2>
            <p className="text-[12px] text-[#8C857B]">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* CV Content Languages Manager */}
          <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D8] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1C1917]">
                <Globe className="w-3.5 h-3.5 text-[#2B4C7E]" />
                {t.cvLanguagesSectionLabel}
              </span>
              <button
                type="button"
                onClick={() => setShowAddLang((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-[#2B4C7E] hover:bg-[#2B4C7E]/10 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{t.addLanguageButton}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {availableLanguages.map((lang) => {
                const active = lang === activeContentLocale;
                const isLangBase = lang === baseLocale;
                return (
                  <div
                    key={lang}
                    className={`inline-flex items-center rounded-lg border text-[12px] transition-colors ${
                      active
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#57534E] border-[#E6E1D8] hover:border-[#D4CDC1]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectContentLocale(lang)}
                      className="px-2.5 py-1 inline-flex items-center gap-1.5 font-medium cursor-pointer"
                    >
                      <span>{getLanguageNativeName(lang)}</span>
                      <span
                        className={`text-[10px] uppercase ${
                          active ? 'text-white/70' : 'text-[#8C857B]'
                        }`}
                      >
                        {lang}
                      </span>
                      {isLangBase && availableLanguages.length > 1 && (
                        <span
                          className={`text-[9.5px] px-1 py-0.2 rounded ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#F4EFE6] text-[#57534E]'
                          }`}
                        >
                          {t.primaryBadge}
                        </span>
                      )}
                    </button>
                    {!isLangBase && (
                      <button
                        type="button"
                        onClick={() => onRemoveContentLanguage(lang)}
                        title={t.removeLanguageTitle}
                        className={`pr-2 pl-0.5 py-1 cursor-pointer ${
                          active
                            ? 'text-white/70 hover:text-white'
                            : 'text-[#8C857B] hover:text-[#9B3D2B]'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {showAddLang && (
              <div className="pt-2 border-t border-[#E6E1D8] space-y-2">
                {suggestedLanguages.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedLanguages.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          onAddContentLanguage(lang.code);
                          setShowAddLang(false);
                        }}
                        className="px-2 py-1 rounded-md text-[11.5px] bg-white border border-[#E6E1D8] text-[#1C1917] hover:border-[#2B4C7E] hover:text-[#2B4C7E] cursor-pointer"
                      >
                        + {lang.nativeName} ({lang.code.toUpperCase()})
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customLangCode}
                    onChange={(e) => setCustomLangCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomLang();
                      }
                    }}
                    placeholder={t.addLanguagePlaceholder}
                    className="flex-1 text-[12px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomLang}
                    disabled={!normalizeLocaleCode(customLangCode)}
                    className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#2B4C7E] text-white disabled:opacity-40 cursor-pointer"
                  >
                    {t.addLanguageConfirm}
                  </button>
                </div>
              </div>
            )}

            {availableLanguages.length === 1 && (
              <div className="pt-1 flex items-center gap-2 text-[11.5px] text-[#57534E]">
                <span>{t.baseLocaleLabel}:</span>
                <select
                  value={baseLocale}
                  onChange={(e) => onChangeBaseLocale(e.target.value)}
                  className="bg-white border border-[#E6E1D8] rounded-md px-2 py-0.5 text-[11.5px] text-[#1C1917]"
                >
                  {COMMON_CV_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.code.toUpperCase()})
                    </option>
                  ))}
                  {!COMMON_CV_LANGUAGES.some((l) => l.code === baseLocale) && (
                    <option value={baseLocale}>
                      {getLanguageNativeName(baseLocale)} ({baseLocale.toUpperCase()})
                    </option>
                  )}
                </select>
              </div>
            )}

            <p className="text-[11px] text-[#8C857B]">
              {t.editingLanguageHint(getLanguageNativeName(activeContentLocale), isBase)}
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.nameLabel}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-[13.5px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.headlineLabel}
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={t.headlinePlaceholder}
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.locationPlaceholder}
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.summaryLabel}
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t.summaryPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.emailLabel}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.linkedinLabel}
              </label>
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder={t.linkedinPlaceholder}
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                {t.websiteLabel}
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder={t.websitePlaceholder}
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              {t.languagesLabel}
            </label>
            <input
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder={t.languagesPlaceholder}
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div className="pt-3 border-t border-[#E6E1D8] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onResetExample();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-[12px] text-[#8C857B] hover:text-[#1C1917] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.resetExample}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#57534E] hover:bg-[#F4EFE6] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

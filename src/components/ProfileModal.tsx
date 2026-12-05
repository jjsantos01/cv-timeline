import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { ProfileLanguage, ProfileLinks, TimelineLocale, TimelineProfile } from '../types/timeline';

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
  profile: TimelineProfile;
  locale: TimelineLocale;
  onClose: () => void;
  onSave: (profile: TimelineProfile, locale: TimelineLocale) => void;
  onResetExample: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  locale,
  onClose,
  onSave,
  onResetExample,
}) => {
  const [name, setName] = useState(profile.name);
  const [headline, setHeadline] = useState(profile.headline ?? '');
  const [location, setLocation] = useState(profile.location ?? '');
  const [summary, setSummary] = useState(profile.summary ?? '');
  const [email, setEmail] = useState(profile.links?.email ?? '');
  const [linkedin, setLinkedin] = useState(profile.links?.linkedin ?? '');
  const [website, setWebsite] = useState(profile.links?.website ?? '');
  const [languagesText, setLanguagesText] = useState(formatLanguagesInput(profile.languages));
  const [selectedLocale, setSelectedLocale] = useState<TimelineLocale>(locale);

  useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setHeadline(profile.headline ?? '');
    setLocation(profile.location ?? '');
    setSummary(profile.summary ?? '');
    setEmail(profile.links?.email ?? '');
    setLinkedin(profile.links?.linkedin ?? '');
    setWebsite(profile.links?.website ?? '');
    setLanguagesText(formatLanguagesInput(profile.languages));
    setSelectedLocale(locale);
  }, [isOpen, profile, locale]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const links: ProfileLinks = {
      email: email.trim() || undefined,
      linkedin: linkedin.trim() || undefined,
      website: website.trim() || undefined,
    };
    const hasLinks = Boolean(links.email || links.linkedin || links.website);

    onSave(
      {
        name: name.trim() || 'Trayectoria Profesional',
        headline: headline.trim() || undefined,
        location: location.trim() || undefined,
        summary: summary.trim() || undefined,
        links: hasLinks ? links : undefined,
        languages: parseLanguagesInput(languagesText),
      },
      selectedLocale
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[520px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">
              Encabezado del Timeline
            </h2>
            <p className="text-[12px] text-[#8C857B]">
              Título principal, subtítulo, descripción breve e idioma de fechas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              Nombre / Título del Timeline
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
                Titular breve (opcional)
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Ej. Data Scientist · Educator"
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                Ubicación (opcional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ciudad de México"
                className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              Descripción del perfil
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Breve resumen profesional..."
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                Email (opcional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                LinkedIn (opcional)
              </label>
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="linkedin.com/in/..."
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
                Sitio web (opcional)
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full text-[12.5px] bg-white border border-[#E6E1D8] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2B4C7E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              Idiomas (separados por coma, opcional)
            </label>
            <input
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder="Español (Nativo), Inglés (Profesional)"
              className="w-full text-[13px] bg-white border border-[#E6E1D8] rounded-lg px-3 py-2 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              Idioma de fechas y etiquetas
            </label>
            <div className="inline-flex rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]">
              <button
                type="button"
                onClick={() => setSelectedLocale('es')}
                className={`px-3 py-1 rounded-md text-[12.5px] font-medium cursor-pointer ${
                  selectedLocale === 'es'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E]'
                }`}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setSelectedLocale('en')}
                className={`px-3 py-1 rounded-md text-[12.5px] font-medium cursor-pointer ${
                  selectedLocale === 'en'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E]'
                }`}
              >
                English
              </button>
            </div>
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
              <span>Restaurar ejemplo</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#57534E] hover:bg-[#F4EFE6] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

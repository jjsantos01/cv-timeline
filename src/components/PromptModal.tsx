import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { buildLlmPrompt } from '../schema/llmPrompt';
import { TimelineLocale } from '../types/timeline';

interface PromptModalProps {
  isOpen: boolean;
  defaultLocale: TimelineLocale;
  onClose: () => void;
}

export const PromptModal: React.FC<PromptModalProps> = ({ isOpen, defaultLocale, onClose }) => {
  const [locale, setLocale] = useState<TimelineLocale>(defaultLocale);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const promptText = buildLlmPrompt(locale);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(promptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[680px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">
              Prompt para generar el JSON desde tu CV
            </h2>
            <p className="text-[12px] text-[#8C857B]">
              1. Copia este prompt → 2. Pégalo junto a tu PDF de LinkedIn en cualquier LLM → 3.
              Importa el resultado aquí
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

        <div className="p-5 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]">
              <button
                type="button"
                onClick={() => setLocale('es')}
                className={`px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                  locale === 'es' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                  locale === 'en' ? 'bg-white text-[#1C1917] shadow-xs' : 'text-[#57534E]'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar prompt'}</span>
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6E1D8] text-[12px] leading-relaxed text-[#1C1917] font-mono whitespace-pre-wrap overflow-x-auto max-h-[420px]">
            {promptText}
          </pre>
        </div>
      </div>
    </div>
  );
};

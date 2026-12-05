import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, X } from 'lucide-react';
import { parseTimelineJson } from '../schema/parser';
import { TimelineDocument } from '../types/timeline';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (doc: TimelineDocument) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [rawText, setRawText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    try {
      return { ok: true as const, result: parseTimelineJson(rawText) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Error al leer el JSON.',
      };
    }
  }, [rawText]);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    const text = await file.text();
    try {
      const parsed = parseTimelineJson(text);
      if (parsed.warnings.length === 0) {
        onImport(parsed.document);
        setRawText('');
        onClose();
        return;
      }
    } catch {
      // Keep modal open and let the preview display the exact error below
    }
    setRawText(text);
  };

  const handleClose = () => {
    setRawText('');
    onClose();
  };

  const handleApply = () => {
    if (!preview || !preview.ok) return;
    onImport(preview.result.document);
    setRawText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[640px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">
              Importar JSON del Timeline
            </h2>
            <p className="text-[12px] text-[#8C857B]">
              Sube o pega un JSON generado con el Prompt LLM (esquema v2)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-[#8C857B] hover:text-[#1C1917] hover:bg-[#F4EFE6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[#2B4C7E] bg-[#2B4C7E]/5'
                : 'border-[#D4CDC1] bg-[#FAF8F4] hover:border-[#8C857B]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            <FileUp className="w-6 h-6 mx-auto text-[#57534E] mb-1.5" />
            <p className="text-[13px] font-medium text-[#1C1917]">
              Arrastra un archivo <code className="text-[#2B4C7E]">.json</code> aquí o haz clic
              para seleccionarlo
            </p>
            <p className="text-[11.5px] text-[#8C857B] mt-0.5">
              Se cargará automáticamente si no tiene errores · o pega la respuesta del LLM abajo
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1C1917] mb-1">
              O pega el JSON aquí
            </label>
            <textarea
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder='{ "schema_version": "2.0", "profile": { "name": "..." }, "events": [...] }'
              className="w-full font-mono text-[12px] bg-[#FAF8F4] border border-[#E6E1D8] rounded-xl p-3 focus:outline-none focus:border-[#2B4C7E]"
            />
          </div>

          {preview && (
            <div>
              {preview.ok ? (
                <div className="p-3 rounded-xl bg-[#2E6B56]/8 border border-[#2E6B56]/25 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2E6B56] shrink-0 mt-0.5" />
                  <div className="text-[12.5px] text-[#1C1917] space-y-1">
                    <div className="font-semibold">
                      <span>{preview.result.document.profile.name}</span>
                    </div>
                    <p className="text-[#57534E]">
                      {preview.result.document.events.length} hitos ·{' '}
                      {preview.result.document.categories.length} categorías (
                      {preview.result.document.categories.map((c) => c.label).join(', ')})
                    </p>
                    {preview.result.warnings.length > 0 && (
                      <p className="text-[11.5px] text-[#A67526]">
                        {preview.result.warnings.length} avisos:{' '}
                        {preview.result.warnings.slice(0, 2).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#9B3D2B]/10 border border-[#9B3D2B]/30 flex items-start gap-2.5 text-[12.5px] text-[#9B3D2B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{preview.error}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#57534E] hover:bg-[#F4EFE6] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!preview || !preview.ok}
            className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            Cargar Timeline
          </button>
        </div>
      </div>
    </div>
  );
};

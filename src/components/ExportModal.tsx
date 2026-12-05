import React, { useState } from 'react';
import { Code2, Download, FileCode2, FileText, Globe, X } from 'lucide-react';
import { TimelineDocument } from '../types/timeline';
import { TimelineLayout } from '../engine/layout';
import { buildStandaloneHtml } from '../export/htmlExporter';
import {
  exportTimelinePdf,
  PdfPageMode,
  PdfPaperOrientation,
  PdfPaperSize,
} from '../export/pdfExporter';
import { buildTimelineSvgString } from '../render/svgBuilder';
import { slugifyFilename, triggerTextDownload } from '../export/download';

interface ExportModalProps {
  isOpen: boolean;
  layout: TimelineLayout;
  doc: TimelineDocument;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  layout,
  doc,
  onClose,
  onNotify,
}) => {
  const [pdfMode, setPdfMode] = useState<PdfPageMode>('continuous');
  const [paperSize, setPaperSize] = useState<PdfPaperSize>('letter');
  const [paperOrientation, setPaperOrientation] = useState<PdfPaperOrientation>('auto');
  const [includeDetails, setIncludeDetails] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  if (!isOpen) return null;

  const baseSlug = slugifyFilename(doc.profile.name);

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml(layout, doc);
    triggerTextDownload(html, 'text/html;charset=utf-8', `${baseSlug}-timeline.html`);
    onNotify('HTML interactivo descargado.');
    onClose();
  };

  const handleDownloadSvg = () => {
    const svg = buildTimelineSvgString(layout, doc, {
      interactive: false,
      includeBackground: true,
      forPdf: false,
    });
    triggerTextDownload(svg, 'image/svg+xml;charset=utf-8', `${baseSlug}-timeline.svg`);
    onNotify('SVG vectorial descargado.');
    onClose();
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    setPdfError(null);
    try {
      await exportTimelinePdf(layout, doc, {
        pageMode: pdfMode,
        paperSize,
        paperOrientation,
        includeDetails,
      });
      onNotify('PDF vectorizado descargado.');
      onClose();
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Error al generar PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[580px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E1D8] bg-[#FAF8F4] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-[20px] font-medium text-[#1C1917]">
              Exportar Timeline
            </h2>
            <p className="text-[12px] text-[#8C857B]">
              Gráficos vectoriales nítidos generados directamente desde tus datos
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

        <div className="p-5 space-y-4">
          {/* HTML Autocontenido */}
          <div className="p-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4]/70 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#2B4C7E]" />
                <h3 className="text-[14px] font-semibold text-[#1C1917]">
                  HTML Autocontenido Interactivo
                </h3>
              </div>
              <p className="text-[12.5px] text-[#57534E] leading-relaxed">
                Un solo archivo <code className="text-[#1C1917]">.html</code> sin dependencias. Al
                pasar el cursor o hacer clic sobre cualquier tarjeta abre un pop-up estructurado con
                categoría, duración, fechas y descripción, además de filtros por categoría.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>
          </div>

          {/* PDF Vectorizado */}
          <div className="p-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4]/70 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#9B3D2B]" />
                  <h3 className="text-[14px] font-semibold text-[#1C1917]">PDF 100% Vectorizado</h3>
                </div>
                <p className="text-[12.5px] text-[#57534E]">
                  Texto seleccionable, tipografía editorial embebida y líneas nítidas a cualquier
                  zoom.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleDownloadPdf()}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold bg-[#9B3D2B] text-white hover:bg-[#823223] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingPdf ? 'Generando...' : 'PDF'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPdfMode('continuous')}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  pdfMode === 'continuous'
                    ? 'bg-white border-[#1C1917] shadow-xs'
                    : 'bg-white/60 border-[#E6E1D8] hover:border-[#D4CDC1]'
                }`}
              >
                <div className="text-[12.5px] font-semibold text-[#1C1917]">
                  Página única continua
                </div>
                <div className="text-[11px] text-[#8C857B]">
                  Sin cortes; tamaño exacto del lienzo
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPdfMode('standard')}
                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  pdfMode === 'standard'
                    ? 'bg-white border-[#1C1917] shadow-xs'
                    : 'bg-white/60 border-[#E6E1D8] hover:border-[#D4CDC1]'
                }`}
              >
                <div className="text-[12.5px] font-semibold text-[#1C1917]">
                  Carta / A4 (impresión)
                </div>
                <div className="text-[11px] text-[#8C857B]">
                  Escalado limpio a hoja estándar
                </div>
              </button>
            </div>

            {pdfMode === 'standard' && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[12px]">
                <label className="inline-flex items-center gap-1.5 text-[#57534E]">
                  <span>Formato:</span>
                  <select
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as PdfPaperSize)}
                    className="bg-white border border-[#E6E1D8] rounded-md px-2 py-1 text-[#1C1917]"
                  >
                    <option value="letter">Carta (Letter)</option>
                    <option value="a4">A4</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 text-[#57534E]">
                  <span>Orientación:</span>
                  <select
                    value={paperOrientation}
                    onChange={(e) => setPaperOrientation(e.target.value as PdfPaperOrientation)}
                    className="bg-white border border-[#E6E1D8] rounded-md px-2 py-1 text-[#1C1917]"
                  >
                    <option value="auto">Automática</option>
                    <option value="portrait">Vertical</option>
                    <option value="landscape">Horizontal</option>
                  </select>
                </label>
              </div>
            )}

            <label className="flex items-start gap-2.5 pt-1.5 border-t border-[#E6E1D8]/80 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDetails}
                onChange={(e) => setIncludeDetails(e.target.checked)}
                className="mt-0.5 rounded border-[#D4CDC1] accent-[#9B3D2B]"
              />
              <span className="leading-snug">
                <span className="block text-[12.5px] font-medium text-[#1C1917]">
                  Incluir secciones de detalle por categoría
                </span>
                <span className="block text-[11px] text-[#8C857B]">
                  {pdfMode === 'continuous'
                    ? 'Fichas en una sola columna (ATS-friendly) debajo del timeline, con enlaces desde cada bloque'
                    : 'Páginas en una sola columna (ATS-friendly) con enlaces clicables desde cada bloque del timeline'}
                </span>
              </span>
            </label>

            {pdfError && (
              <div className="text-[12px] text-[#9B3D2B] bg-[#9B3D2B]/10 rounded-lg px-3 py-2">
                {pdfError}
              </div>
            )}
          </div>

          {/* SVG Vectorial */}
          <div className="p-3.5 rounded-xl border border-[#E6E1D8] bg-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <FileCode2 className="w-4 h-4 text-[#2E6B56]" />
              <div>
                <div className="text-[13px] font-semibold text-[#1C1917]">SVG Vectorial</div>
                <div className="text-[11.5px] text-[#8C857B]">
                  Para editar en Figma, Illustrator o Inkscape
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#F4EFE6] text-[#1C1917] hover:bg-[#E6E1D8] cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Descargar SVG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

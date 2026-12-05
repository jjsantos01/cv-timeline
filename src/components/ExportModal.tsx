import React, { useEffect, useMemo, useState } from 'react';
import { Code2, Download, FileCode2, FileText, Globe, X } from 'lucide-react';
import {
  ContentLocale,
  TimelineDocument,
  TimelineSettings,
  UiLocale,
} from '../types/timeline';
import { computeTimelineLayout, TimelineLayout } from '../engine/layout';
import { buildStandaloneHtml } from '../export/htmlExporter';
import {
  exportTimelinePdf,
  PdfPageMode,
  PdfPaperOrientation,
  PdfPaperSize,
} from '../export/pdfExporter';
import { buildTimelineSvgString } from '../render/svgBuilder';
import { slugifyFilename, triggerTextDownload } from '../export/download';
import { getLanguageNativeName, resolveDocumentForLanguage } from '../i18n/contentLocale';
import { getUiStrings } from '../i18n/ui';

interface ExportModalProps {
  isOpen: boolean;
  layout: TimelineLayout;
  doc: TimelineDocument;
  settings: TimelineSettings;
  uiLocale: UiLocale;
  availableLanguages: ContentLocale[];
  activeContentLocale: ContentLocale;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  layout,
  doc,
  settings,
  uiLocale,
  availableLanguages,
  activeContentLocale,
  onClose,
  onNotify,
}) => {
  const [pdfMode, setPdfMode] = useState<PdfPageMode>('continuous');
  const [paperSize, setPaperSize] = useState<PdfPaperSize>('letter');
  const [paperOrientation, setPaperOrientation] = useState<PdfPaperOrientation>('auto');
  const [includeDetails, setIncludeDetails] = useState(true);
  const [exportLocale, setExportLocale] = useState<ContentLocale>(activeContentLocale);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setExportLocale(activeContentLocale);
      setPdfError(null);
    }
  }, [isOpen, activeContentLocale]);

  const resolvedExportDoc = useMemo(
    () => resolveDocumentForLanguage(doc, exportLocale),
    [doc, exportLocale]
  );

  const exportLayout = useMemo(() => {
    if (exportLocale === activeContentLocale) return layout;
    return computeTimelineLayout(resolvedExportDoc, settings);
  }, [exportLocale, activeContentLocale, layout, resolvedExportDoc, settings]);

  if (!isOpen) return null;

  const ui = getUiStrings(uiLocale);
  const t = ui.exportModal;
  const hasMultipleLanguages = availableLanguages.length > 1;
  const baseSlug = slugifyFilename(resolvedExportDoc.profile.name);
  const langSuffix = hasMultipleLanguages ? `-${exportLocale}` : '';

  const handleDownloadHtml = () => {
    const html = buildStandaloneHtml(exportLayout, doc, new Date(), {
      activeLocale: exportLocale,
      settings,
    });
    triggerTextDownload(html, 'text/html;charset=utf-8', `${baseSlug}-timeline.html`);
    onNotify(ui.toasts.htmlDownloaded);
    onClose();
  };

  const handleDownloadSvg = () => {
    const svg = buildTimelineSvgString(exportLayout, resolvedExportDoc, {
      interactive: false,
      includeBackground: true,
      forPdf: false,
    });
    triggerTextDownload(svg, 'image/svg+xml;charset=utf-8', `${baseSlug}-timeline${langSuffix}.svg`);
    onNotify(ui.toasts.svgDownloaded);
    onClose();
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    setPdfError(null);
    try {
      await exportTimelinePdf(exportLayout, resolvedExportDoc, {
        pageMode: pdfMode,
        paperSize,
        paperOrientation,
        includeDetails,
        filenameSuffix: hasMultipleLanguages ? exportLocale : undefined,
        uiLocale,
      });
      onNotify(ui.toasts.pdfDownloaded);
      onClose();
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : t.pdfErrorFallback);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/25 backdrop-blur-[1px]">
      <div className="w-full max-w-[580px] rounded-2xl bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden">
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

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* CV Content Language Selector (when multi-language) */}
          {hasMultipleLanguages && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D8]">
              <span className="text-[12px] font-semibold text-[#1C1917]">{t.cvLanguageLabel}</span>
              <div className="inline-flex flex-wrap items-center rounded-lg bg-[#F4EFE6] p-0.5 border border-[#E6E1D8]">
                {availableLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setExportLocale(lang)}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                      exportLocale === lang
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {getLanguageNativeName(lang)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Standalone Interactive HTML */}
          <div className="p-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4]/70 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#2B4C7E]" />
                <h3 className="text-[14px] font-semibold text-[#1C1917]">{t.htmlTitle}</h3>
              </div>
              <p className="text-[12.5px] text-[#57534E] leading-relaxed">
                {hasMultipleLanguages
                  ? t.htmlDescriptionMulti(availableLanguages.length)
                  : t.htmlDescriptionSingle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold bg-[#1C1917] text-white hover:bg-[#2F2A27] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.htmlButton}</span>
            </button>
          </div>

          {/* 100% Vectorized PDF */}
          <div className="p-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4]/70 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#9B3D2B]" />
                  <h3 className="text-[14px] font-semibold text-[#1C1917]">{t.pdfTitle}</h3>
                </div>
                <p className="text-[12.5px] text-[#57534E]">{t.pdfDescription}</p>
              </div>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleDownloadPdf()}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold bg-[#9B3D2B] text-white hover:bg-[#823223] disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingPdf ? t.pdfGenerating : t.pdfButton}</span>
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
                  {t.pdfContinuousTitle}
                </div>
                <div className="text-[11px] text-[#8C857B]">{t.pdfContinuousSubtitle}</div>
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
                  {t.pdfStandardTitle}
                </div>
                <div className="text-[11px] text-[#8C857B]">{t.pdfStandardSubtitle}</div>
              </button>
            </div>

            {pdfMode === 'standard' && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[12px]">
                <label className="inline-flex items-center gap-1.5 text-[#57534E]">
                  <span>{t.paperFormatLabel}</span>
                  <select
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as PdfPaperSize)}
                    className="bg-white border border-[#E6E1D8] rounded-md px-2 py-1 text-[#1C1917]"
                  >
                    <option value="letter">{t.paperLetter}</option>
                    <option value="a4">{t.paperA4}</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 text-[#57534E]">
                  <span>{t.paperOrientationLabel}</span>
                  <select
                    value={paperOrientation}
                    onChange={(e) => setPaperOrientation(e.target.value as PdfPaperOrientation)}
                    className="bg-white border border-[#E6E1D8] rounded-md px-2 py-1 text-[#1C1917]"
                  >
                    <option value="auto">{t.orientationAuto}</option>
                    <option value="portrait">{t.orientationPortrait}</option>
                    <option value="landscape">{t.orientationLandscape}</option>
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
                  {t.includeDetailsTitle}
                </span>
                <span className="block text-[11px] text-[#8C857B]">
                  {pdfMode === 'continuous'
                    ? t.includeDetailsContinuousHelp
                    : t.includeDetailsStandardHelp}
                </span>
              </span>
            </label>

            {pdfError && (
              <div className="text-[12px] text-[#9B3D2B] bg-[#9B3D2B]/10 rounded-lg px-3 py-2">
                {pdfError}
              </div>
            )}
          </div>

          {/* Vector SVG */}
          <div className="p-3.5 rounded-xl border border-[#E6E1D8] bg-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <FileCode2 className="w-4 h-4 text-[#2E6B56]" />
              <div>
                <div className="text-[13px] font-semibold text-[#1C1917]">{t.svgTitle}</div>
                <div className="text-[11.5px] text-[#8C857B]">{t.svgSubtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#F4EFE6] text-[#1C1917] hover:bg-[#E6E1D8] cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{t.svgButton}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

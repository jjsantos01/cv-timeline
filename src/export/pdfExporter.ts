import { jsPDF } from 'jspdf';
import 'svg2pdf.js';
import { TimelineDocument, UiLocale } from '../types/timeline';
import { TimelineLayout } from '../engine/layout';
import { buildTimelineSvgString } from '../render/svgBuilder';
import { slugifyFilename } from './download';
import { getUiStrings } from '../i18n/ui';
import {
  appendPaginatedDetailPages,
  attachTimelineCardLinks,
  buildDetailSections,
  CONTINUOUS_DETAILS_INTRO_H,
  createJsPdfTextMeasurer,
  measureDetailLayout,
  renderContinuousDetailSections,
} from './pdfDetails';

export type PdfPageMode = 'continuous' | 'standard';
export type PdfPaperSize = 'letter' | 'a4';
export type PdfPaperOrientation = 'auto' | 'portrait' | 'landscape';

export interface PdfExportOptions {
  pageMode: PdfPageMode;
  paperSize: PdfPaperSize;
  paperOrientation: PdfPaperOrientation;
  includeDetails?: boolean;
  filenameSuffix?: string;
  uiLocale?: UiLocale;
}

interface FontAssetSpec {
  url: string;
  vfsName: string;
  family: string;
  style: 'normal' | 'bold';
}

const FONT_ASSETS: FontAssetSpec[] = [
  {
    url: '/fonts/Newsreader-Medium.ttf',
    vfsName: 'Newsreader-Medium.ttf',
    family: 'Newsreader',
    style: 'normal',
  },
  {
    url: '/fonts/Newsreader-Medium.ttf',
    vfsName: 'Newsreader-Medium-Bold.ttf',
    family: 'Newsreader',
    style: 'bold',
  },
  {
    url: '/fonts/PlusJakartaSans-Regular.ttf',
    vfsName: 'PlusJakartaSans-Regular.ttf',
    family: 'Plus Jakarta Sans',
    style: 'normal',
  },
  {
    url: '/fonts/PlusJakartaSans-SemiBold.ttf',
    vfsName: 'PlusJakartaSans-SemiBold.ttf',
    family: 'Plus Jakarta Sans',
    style: 'bold',
  },
];

const cachedFontBase64 = new Map<string, string>();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function loadFontBase64(url: string, uiLocale: UiLocale = 'es'): Promise<string> {
  const existing = cachedFontBase64.get(url);
  if (existing) return existing;

  const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
  const fullUrl = `${base}${url}`;
  const resp = await fetch(fullUrl);
  if (!resp.ok) {
    throw new Error(getUiStrings(uiLocale).schemaErrors.fontLoadError(fullUrl, resp.status));
  }
  const buf = await resp.arrayBuffer();
  const b64 = arrayBufferToBase64(buf);
  cachedFontBase64.set(url, b64);
  return b64;
}

async function registerEditorialFonts(pdf: jsPDF, uiLocale: UiLocale = 'es'): Promise<void> {
  for (const font of FONT_ASSETS) {
    const b64 = await loadFontBase64(font.url, uiLocale);
    pdf.addFileToVFS(font.vfsName, b64);
    pdf.addFont(font.vfsName, font.family, font.style);
  }
}

export async function exportTimelinePdf(
  layout: TimelineLayout,
  doc: TimelineDocument,
  options: PdfExportOptions
): Promise<void> {
  const includeDetails = options.includeDetails ?? true;
  const uiLocale = options.uiLocale ?? 'es';
  const detailSections = includeDetails ? buildDetailSections(doc) : [];

  const svgString = buildTimelineSvgString(layout, doc, {
    interactive: false,
    includeBackground: true,
    forPdf: true,
  });

  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(svgString, 'image/svg+xml');
  const svgEl = parsedDoc.documentElement as unknown as SVGSVGElement;

  // Mount temporarily off-screen so svg2pdf.js can resolve layout/styles cleanly
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.visibility = 'hidden';
  host.appendChild(svgEl);
  document.body.appendChild(host);

  try {
    // 1 CSS px = 0.75 pt
    const svgWidthPt = layout.width * 0.75;
    const svgHeightPt = layout.height * 0.75;

    let pdf: jsPDF;
    let drawX = 0;
    let drawY = 0;
    let drawW = svgWidthPt;
    let drawH = svgHeightPt;

    if (options.pageMode === 'continuous') {
      const marginPt = 18;
      const pageW = svgWidthPt + marginPt * 2;
      // Align detail section margins directly with the timeline's 40px (=30pt) inner margin
      const innerInsetPt = 30;
      const detailX = marginPt + innerInsetPt;
      const detailUsableW = Math.max(280, svgWidthPt - innerInsetPt * 2);

      let measuredDetails: ReturnType<typeof measureDetailLayout> | null = null;
      let extraDetailsHeight = 0;

      if (detailSections.length > 0) {
        const scratchPdf = new jsPDF({ unit: 'pt', format: [pageW, 1000] });
        await registerEditorialFonts(scratchPdf, uiLocale);
        measuredDetails = measureDetailLayout(
          detailSections,
          detailUsableW,
          doc.locale,
          createJsPdfTextMeasurer(scratchPdf)
        );
        extraDetailsHeight = CONTINUOUS_DETAILS_INTRO_H + measuredDetails.totalBodyHeight + 24;
      }

      const pageH = svgHeightPt + marginPt * 2 + extraDetailsHeight;
      pdf = new jsPDF({
        orientation: pageW >= pageH ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [pageW, pageH],
        compress: true,
      });
      pdf.setFillColor('#FAF8F4');
      pdf.rect(0, 0, pageW, pageH, 'F');
      drawX = marginPt;
      drawY = marginPt;

      await registerEditorialFonts(pdf, uiLocale);

      await pdf.svg(svgEl, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
        loadExternalStyleSheets: false,
      });

      if (measuredDetails && detailSections.length > 0) {
        const detailStartY = drawY + drawH + 4;
        const anchors = renderContinuousDetailSections(
          pdf,
          doc,
          measuredDetails,
          detailX,
          detailStartY,
          detailUsableW
        );
        attachTimelineCardLinks(pdf, layout.cards, anchors, {
          svgWidth: layout.width,
          svgHeight: layout.height,
          drawX,
          drawY,
          drawW,
          drawH,
        });
      }
    } else {
      const orientation =
        options.paperOrientation === 'auto'
          ? layout.orientation === 'horizontal' || layout.width > layout.height
            ? 'landscape'
            : 'portrait'
          : options.paperOrientation;

      pdf = new jsPDF({
        orientation,
        unit: 'pt',
        format: options.paperSize,
        compress: true,
      });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const marginPt = 24;
      const availW = pageW - marginPt * 2;
      const availH = pageH - marginPt * 2;
      const scale = Math.min(availW / svgWidthPt, availH / svgHeightPt);

      drawW = svgWidthPt * scale;
      drawH = svgHeightPt * scale;
      drawX = (pageW - drawW) / 2;
      drawY = (pageH - drawH) / 2;

      pdf.setFillColor('#FAF8F4');
      pdf.rect(0, 0, pageW, pageH, 'F');

      await registerEditorialFonts(pdf, uiLocale);

      await pdf.svg(svgEl, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
        loadExternalStyleSheets: false,
      });

      if (detailSections.length > 0) {
        const { anchors } = appendPaginatedDetailPages(
          pdf,
          doc,
          detailSections,
          options.paperSize,
          orientation
        );
        attachTimelineCardLinks(pdf, layout.cards, anchors, {
          svgWidth: layout.width,
          svgHeight: layout.height,
          drawX,
          drawY,
          drawW,
          drawH,
        });
      }
    }

    const suffix = options.filenameSuffix ? `-${options.filenameSuffix}` : '';
    const filename = `${slugifyFilename(doc.profile.name)}-timeline${suffix}.pdf`;
    pdf.save(filename);
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

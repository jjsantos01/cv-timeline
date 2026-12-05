import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  formatDateRange,
  formatDuration,
  parseDatePoint,
  resolveEventInterval,
} from '../dates';
import { wrapText } from '../textMeasure';
import { computeTimelineLayout, LayoutCard } from '../layout';
import { parseTimelineJson } from '../../schema/parser';
import { buildTimelineSvgString } from '../../render/svgBuilder';
import { buildStandaloneHtml } from '../../export/htmlExporter';
import {
  appendPaginatedDetailPages,
  attachTimelineCardLinks,
  buildDetailSections,
  CONTINUOUS_DETAILS_INTRO_H,
  createJsPdfTextMeasurer,
  measureDetailLayout,
  renderContinuousDetailSections,
} from '../../export/pdfDetails';
import { jsPDF } from 'jspdf';
import { DEFAULT_TIMELINE_DOCUMENT } from '../../data/defaultTimeline';
import { TimelineSettings } from '../../types/timeline';
import {
  getAvailableLanguages,
  resolveDocumentForLanguage,
} from '../../i18n/contentLocale';
import { UI_STRINGS } from '../../i18n/ui';
import { buildLlmPrompt } from '../../schema/llmPrompt';

function cardsOverlap2D(a: LayoutCard, b: LayoutCard): boolean {
  const pad = 0.5;
  const xOverlap = a.x + pad < b.x + b.width && b.x + pad < a.x + a.width;
  const yOverlap = a.y + pad < b.y + b.height && b.y + pad < a.y + a.height;
  return xOverlap && yOverlap;
}

describe('Date engine', () => {
  const refDate = new Date(2026, 11, 4); // Dec 2026

  it('handles YYYY-MM, present, and bare-year safety-net fallback tokens cleanly', () => {
    const pMonth = parseDatePoint('2024-05', refDate);
    expect(pMonth.granularity).toBe('month');
    expect(pMonth.year).toBe(2024);
    expect(pMonth.month).toBe(5);
    expect(pMonth.raw).toBe('2024-05');

    const pPresent = parseDatePoint('present', refDate);
    expect(pPresent.isPresent).toBe(true);
    expect(pPresent.granularity).toBe('present');
    expect(pPresent.year).toBe(2026);
    expect(pPresent.month).toBe(12);

    const pYearStart = parseDatePoint('2010', refDate, 'start');
    expect(pYearStart.granularity).toBe('month');
    expect(pYearStart.raw).toBe('2010-01');

    const pYearEnd = parseDatePoint('2014', refDate, 'end');
    expect(pYearEnd.granularity).toBe('month');
    expect(pYearEnd.raw).toBe('2014-12');
  });

  it('silently normalizes bare YYYY tokens in imported JSON to YYYY-01 (start) and YYYY-12 (end)', () => {
    const parsed = parseTimelineJson(
      JSON.stringify({
        schema_version: '2.0',
        locale: 'en',
        profile: { name: 'Test' },
        events: [
          { id: 'deg', category: 'education', title: 'BS', start: '2010', end: '2014' },
          { id: 'dip', category: 'education', title: 'Diploma', start: '2019', end: '2019' },
        ],
      })
    );
    expect(parsed.warnings).toEqual([]);
    expect(parsed.document.events[0].start).toBe('2010-01');
    expect(parsed.document.events[0].end).toBe('2014-12');
    expect(parsed.document.events[1].start).toBe('2019-01');
    expect(parsed.document.events[1].end).toBe('2019-12');

    const span = resolveEventInterval('2010-01', '2014-12', refDate);
    expect(span.startNum).toBe(2010);
    expect(span.endNum).toBe(2015);

    const singleYear = resolveEventInterval('2019-01', '2019-12', refDate);
    expect(singleYear.startNum).toBe(2019);
    expect(singleYear.endNum).toBe(2020);
  });

  it('formats date ranges and durations in Spanish and English', () => {
    expect(formatDateRange('2024-05', '2025-07', 'es', refDate)).toBe('May 2024 – Jul 2025');
    expect(formatDateRange('2019-03', '2019-03', 'es', refDate)).toBe('Mar 2019');
    expect(formatDateRange('2019-03', null, 'en', refDate)).toBe('Mar 2019');
    expect(formatDateRange('2023-01', 'present', 'es', refDate)).toBe('Ene 2023 – Presente');

    expect(formatDuration('2024-05', '2025-07', 'es', refDate)).toBe('1 año 3 meses');
    expect(formatDuration('2010-01', '2013-12', 'en', refDate)).toBe('4 yrs');
    expect(formatDuration('2019-03', null, 'es', refDate)).toBe('1 mes');
  });
});

describe('Text wrapping', () => {
  it('never splits words mid-token when wrapping normally', () => {
    const res = wrapText(
      'Data Science & Web Development Independent Consultant',
      130,
      12.5,
      600,
      'Plus Jakarta Sans, sans-serif',
      3
    );
    expect(res.lines.length).toBeGreaterThan(0);
    expect(res.lines.length).toBeLessThanOrEqual(3);
    for (const line of res.lines) {
      expect(line).not.toMatch(/Developmen$/);
    }
  });
});

describe('Schema validation & layout invariants on v2 datasets', () => {
  const sampleDir = process.env.CV_SAMPLE_DATA_DIR ?? '';
  const hasSamples = Boolean(sampleDir && fs.existsSync(sampleDir));

  it('lays out default timeline with zero visual overlaps in vertical and horizontal', () => {
    const strictYm = /^\d{4}-(0[1-9]|1[0-2])$/;
    for (const ev of DEFAULT_TIMELINE_DOCUMENT.events) {
      expect(ev.start, `Default event ${ev.id} start`).toMatch(strictYm);
      if (ev.end !== null && ev.end !== undefined && ev.end !== 'present') {
        expect(ev.end, `Default event ${ev.id} end`).toMatch(strictYm);
      }
    }

    const settingsList: TimelineSettings[] = [
      { orientation: 'vertical', density: 'balanced', sortDirection: 'desc', compressGaps: true },
      { orientation: 'horizontal', density: 'balanced', sortDirection: 'asc', compressGaps: true },
      { orientation: 'vertical', density: 'compact', sortDirection: 'asc', compressGaps: false },
      { orientation: 'horizontal', density: 'spacious', sortDirection: 'asc', compressGaps: false },
    ];

    for (const settings of settingsList) {
      const layout = computeTimelineLayout(DEFAULT_TIMELINE_DOCUMENT, settings);
      expect(layout.cards.length).toBe(DEFAULT_TIMELINE_DOCUMENT.events.length);

      for (let i = 0; i < layout.cards.length; i++) {
        for (let j = i + 1; j < layout.cards.length; j++) {
          expect(cardsOverlap2D(layout.cards[i], layout.cards[j])).toBe(false);
        }
      }

      const svg = buildTimelineSvgString(layout, DEFAULT_TIMELINE_DOCUMENT);
      expect(svg).toContain('<svg');
      expect(svg).not.toContain('<foreignObject');
      expect(svg).not.toContain('var(--');
    }
  });

  it.skipIf(!hasSamples)('validates optional local v2 JSON datasets with strict YYYY-MM dates, zero warnings, and zero card overlaps', () => {
    const files = fs.readdirSync(sampleDir).filter((f: string) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThan(0);
    const strictYm = /^\d{4}-(0[1-9]|1[0-2])$/;

    for (const file of files) {
      const raw = fs.readFileSync(path.join(sampleDir, file), 'utf-8');
      const rawObj = JSON.parse(raw) as { events: Array<{ id?: string; start?: unknown; end?: unknown }> };
      for (const ev of rawObj.events) {
        expect(String(ev.start ?? ''), `${file} (${ev.id}) raw start`).toMatch(strictYm);
        if (ev.end !== null && ev.end !== undefined && ev.end !== 'present') {
          expect(String(ev.end), `${file} (${ev.id}) raw end`).toMatch(strictYm);
        }
      }

      const parsed = parseTimelineJson(raw);
      expect(parsed.warnings, `Warnings in ${file}`).toEqual([]);
      expect(parsed.document.schema_version).toBe('2.0');
      expect(parsed.document.profile.name.trim().length).toBeGreaterThan(0);
      expect((parsed.document.profile.summary ?? '').trim().length).toBeGreaterThan(0);
      expect(parsed.document.events.length).toBeGreaterThan(0);

      for (const orientation of ['vertical', 'horizontal'] as const) {
        const layout = computeTimelineLayout(parsed.document, {
          orientation,
          density: 'balanced',
          sortDirection: orientation === 'vertical' ? 'desc' : 'asc',
          compressGaps: true,
        });

        for (let i = 0; i < layout.cards.length; i++) {
          for (let j = i + 1; j < layout.cards.length; j++) {
            expect(
              cardsOverlap2D(layout.cards[i], layout.cards[j]),
              `Overlap in ${file} (${orientation}): "${layout.cards[i].event.title}" vs "${layout.cards[j].event.title}"`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('keeps consecutive non-overlapping events in the same sub-lane and accurately aligned with year ticks', () => {
    const jjsoFixture = parseTimelineJson(
      JSON.stringify({
        schema_version: '2.0',
        locale: 'en',
        profile: { name: 'Juan Javier Santos Ochoa' },
        events: [
          {
            id: 'lnpp',
            category: 'experience',
            title: 'Data Scientist',
            organization: 'National Laboratory of Public Policies',
            start: '2017-07',
            end: '2022-07',
          },
          {
            id: 'jr',
            category: 'experience',
            title: 'Jr Technical Consultant',
            organization: 'CLEAR-LAC',
            start: '2017-03',
            end: '2017-06',
          },
          {
            id: 'onds',
            category: 'experience',
            title: 'Data Scientist',
            organization: 'Office of the National Digital Strategy',
            start: '2016-10',
            end: '2017-02',
          },
          {
            id: 'schol',
            category: 'experience',
            title: 'Scholarship holder',
            organization: 'CLEAR',
            start: '2015-07',
            end: '2015-08',
          },
        ],
      })
    ).document;

    const vLayout = computeTimelineLayout(jjsoFixture, {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: false,
    });

    const tick2017 = vLayout.axis.ticks.find((t) => t.year === 2017)!;
    const tick2015 = vLayout.axis.ticks.find((t) => t.year === 2015)!;
    const tick2016 = vLayout.axis.ticks.find((t) => t.year === 2016)!;
    expect(tick2017).toBeDefined();
    expect(tick2015).toBeDefined();
    expect(tick2016).toBeDefined();

    const lnpp = vLayout.cards.find((c) => c.event.id === 'lnpp')!;
    const jr = vLayout.cards.find((c) => c.event.id === 'jr')!;
    const onds = vLayout.cards.find((c) => c.event.id === 'onds')!;
    const schol = vLayout.cards.find((c) => c.event.id === 'schol')!;

    // Consecutive jobs must share subLaneIndex 0 (no false overlap!)
    expect(lnpp.subLaneIndex).toBe(0);
    expect(jr.subLaneIndex).toBe(0);
    expect(onds.subLaneIndex).toBe(0);
    expect(schol.subLaneIndex).toBe(0);

    // Jr Technical Consultant (2017-03..2017-06) sits strictly above the 2017 tick (Jan 2017)
    expect(jr.y + jr.height).toBeLessThan(tick2017.pos);

    // Scholarship holder (2015-07..2015-08) stays centered in mid-2015, strictly above Jan 2015 and below Jan 2016
    expect(schol.y).toBeGreaterThan(tick2016.pos);
    expect(schol.y + schol.height).toBeLessThan(tick2015.pos - 15);

    // Horizontal mode renders all cards as styled boxes while keeping top accentBar strictly proportional
    const hLayout = computeTimelineLayout(jjsoFixture, {
      orientation: 'horizontal',
      density: 'balanced',
      sortDirection: 'asc',
      compressGaps: false,
    });
    const hJr = hLayout.cards.find((c) => c.event.id === 'jr')!;
    const hOnds = hLayout.cards.find((c) => c.event.id === 'onds')!;
    const hSchol = hLayout.cards.find((c) => c.event.id === 'schol')!;
    expect(hJr.cardStyle).toBe('box');
    expect(hOnds.cardStyle).toBe('box');
    expect(hSchol.cardStyle).toBe('box');
    expect(hJr.extensionBar).toBeDefined();
    expect(hOnds.extensionBar).toBeDefined();
    expect(hSchol.extensionBar).toBeDefined();
    expect(hJr.accentBar.width).toBeLessThan(40); // 4 months at 96px/yr ~ 32px
    expect(hOnds.accentBar.width).toBeLessThan(48); // 5 months at 96px/yr ~ 40px
    expect(hSchol.accentBar.width).toBeLessThan(24); // 2 months at 96px/yr ~ 16px

    // Hidden categories stay in legendItems (visible: false) so users can toggle them back on
    const hiddenDoc = {
      ...DEFAULT_TIMELINE_DOCUMENT,
      categories: DEFAULT_TIMELINE_DOCUMENT.categories.map((c) =>
        c.id === 'education' ? { ...c, visible: false } : c
      ),
    };
    const hiddenLayout = computeTimelineLayout(hiddenDoc, {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: true,
    });
    const eduLegend = hiddenLayout.header.legendItems.find((l) => l.categoryId === 'education');
    expect(eduLegend).toBeDefined();
    expect(eduLegend?.visible).toBe(false);
    expect(hiddenLayout.lanes.some((l) => l.category.id === 'education')).toBe(false);
  });

  it('treats same-month handoffs (end === next.start) as sequential rather than parallel', () => {
    const handoffFixture = parseTimelineJson(
      JSON.stringify({
        schema_version: '2.0',
        locale: 'en',
        profile: { name: 'Alex Rivera' },
        events: [
          {
            id: 'role-a',
            category: 'experience',
            title: 'Senior Analyst',
            organization: 'Agency Alpha',
            start: '2018-04',
            end: '2024-01',
          },
          {
            id: 'role-b',
            category: 'experience',
            title: 'Policy Analyst',
            organization: 'Department Beta',
            start: '2015-11',
            end: '2018-04',
          },
          {
            id: 'role-c',
            category: 'experience',
            title: 'Project Coordinator',
            organization: 'Organization Gamma',
            start: '2014-08',
            end: '2015-08',
          },
          {
            id: 'role-d',
            category: 'experience',
            title: 'Training Coordinator',
            organization: 'Organization Gamma',
            start: '2012-08',
            end: '2014-08',
          },
          {
            id: 'edu-a',
            category: 'education',
            title: 'Diploma in Data Science',
            organization: 'Tech Institute',
            start: '2024-04',
            end: '2024-09',
          },
          {
            id: 'edu-b',
            category: 'education',
            title: 'Data Science Bootcamp',
            organization: 'Academy Delta',
            start: '2024-01',
            end: '2024-04',
          },
        ],
      })
    ).document;

    const vLayout = computeTimelineLayout(handoffFixture, {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: false,
    });

    const roleA = vLayout.cards.find((c) => c.event.id === 'role-a')!;
    const roleB = vLayout.cards.find((c) => c.event.id === 'role-b')!;
    const roleC = vLayout.cards.find((c) => c.event.id === 'role-c')!;
    const roleD = vLayout.cards.find((c) => c.event.id === 'role-d')!;
    const eduA = vLayout.cards.find((c) => c.event.id === 'edu-a')!;
    const eduB = vLayout.cards.find((c) => c.event.id === 'edu-b')!;

    expect(roleA.subLaneIndex).toBe(0);
    expect(roleB.subLaneIndex).toBe(0);
    expect(roleC.subLaneIndex).toBe(0);
    expect(roleD.subLaneIndex).toBe(0);
    expect(eduA.subLaneIndex).toBe(0);
    expect(eduB.subLaneIndex).toBe(0);

    const eduLane = vLayout.lanes.find((l) => l.category.id === 'education')!;
    expect(eduLane.subLaneCount).toBe(1);

    // Date labels remain completely unchanged
    expect(roleB.dateLabel).toBe('Nov 2015 – Apr 2018');
    expect(roleA.dateLabel).toBe('Apr 2018 – Jan 2024');

    // Horizontal mode also keeps same-month transitions non-overlapping and on the same row when unblocked
    const hLayout = computeTimelineLayout(handoffFixture, {
      orientation: 'horizontal',
      density: 'balanced',
      sortDirection: 'asc',
      compressGaps: false,
    });
    const hRoleA = hLayout.cards.find((c) => c.event.id === 'role-a')!;
    const hRoleB = hLayout.cards.find((c) => c.event.id === 'role-b')!;
    expect(hRoleB.x + hRoleB.width).toBeLessThan(hRoleA.x);
    expect(cardsOverlap2D(hRoleA, hRoleB)).toBe(false);

    const twoJobDoc = {
      ...handoffFixture,
      events: handoffFixture.events.filter((e) => e.id === 'role-a' || e.id === 'role-b'),
    };
    const hTwoLayout = computeTimelineLayout(twoJobDoc, {
      orientation: 'horizontal',
      density: 'balanced',
      sortDirection: 'asc',
      compressGaps: false,
    });
    expect(hTwoLayout.cards.every((c) => c.subLaneIndex === 0)).toBe(true);
  });
});

describe('Standalone HTML export', () => {
  it('produces self-contained HTML with embedded SVG, JSON metadata, and structured hover pop-up', () => {
    const layout = computeTimelineLayout(DEFAULT_TIMELINE_DOCUMENT, {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: true,
    });
    const html = buildStandaloneHtml(layout, DEFAULT_TIMELINE_DOCUMENT);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('id="cv-popover"');
    expect(html).toContain('id="cv-timeline-data"');
    expect(html).toContain('class="cv-event-card cv-card-');
    expect(html).toContain('class="pop-cat-pill"');
    expect(html).toContain('class="pop-duration"');
    expect(html).toContain('id="pop-tags"');
    expect(html).toContain('jjsantoso.com');
    expect(html).toContain('Idiomas:');
    expect(html).not.toContain('Year precision');
    expect(html).not.toContain('Precisión anual');
    expect(html).not.toMatch(/<script[^>]+src=/i);
  });
});

describe('PDF detail sections (pop-up card style)', () => {
  function registerLocalFonts(pdf: jsPDF) {
    const fontsDir = path.resolve(__dirname, '../../../public/fonts');
    const specs: Array<[string, string, string, 'normal' | 'bold']> = [
      ['Newsreader-Medium.ttf', 'Newsreader-Medium.ttf', 'Newsreader', 'normal'],
      ['Newsreader-Medium.ttf', 'Newsreader-Medium-Bold.ttf', 'Newsreader', 'bold'],
      ['PlusJakartaSans-Regular.ttf', 'PlusJakartaSans-Regular.ttf', 'Plus Jakarta Sans', 'normal'],
      ['PlusJakartaSans-SemiBold.ttf', 'PlusJakartaSans-SemiBold.ttf', 'Plus Jakarta Sans', 'bold'],
    ];
    for (const [file, vfs, fam, style] of specs) {
      const b64 = fs.readFileSync(path.join(fontsDir, file)).toString('base64');
      pdf.addFileToVFS(vfs, b64);
      pdf.addFont(vfs, fam, style);
    }
  }

  it('groups visible events by category order, excludes hidden categories, and sorts reverse-chronologically', () => {
    const docWithHidden = {
      ...DEFAULT_TIMELINE_DOCUMENT,
      categories: DEFAULT_TIMELINE_DOCUMENT.categories.map((c) =>
        c.id === 'fellowship' ? { ...c, visible: false } : c
      ),
    };

    const sections = buildDetailSections(docWithHidden, new Date(2026, 11, 5));
    expect(sections.map((s) => s.category.id)).toEqual(['experience', 'education']);

    const exp = sections[0];
    expect(exp.items.length).toBeGreaterThan(3);
    // Ongoing roles come first
    expect(exp.items[0].isOngoing).toBe(true);
    // Non-ongoing roles appear after ongoing roles, newest end first
    const nonOngoing = exp.items.filter((i) => !i.isOngoing);
    for (let i = 1; i < nonOngoing.length; i++) {
      expect(nonOngoing[i - 1].endNum).toBeGreaterThanOrEqual(nonOngoing[i].endNum);
    }
    // Rich fields preserved
    const consultant = exp.items.find((i) => i.event.id === 'exp-consultor')!;
    expect(consultant.highlights.length).toBe(2);
    expect(consultant.tags).toContain('LLMs');
  });

  it('renders single-column ATS detail sections and internal timeline-to-detail PDF links', () => {
    const sections = buildDetailSections(DEFAULT_TIMELINE_DOCUMENT, new Date(2026, 11, 5));
    const layout = computeTimelineLayout(DEFAULT_TIMELINE_DOCUMENT, {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: true,
    });

    // Continuous single-page layout (1 column + internal jump links)
    const scratch = new jsPDF({ unit: 'pt', format: [700, 1000] });
    registerLocalFonts(scratch);
    const measured = measureDetailLayout(sections, 620, 'es', createJsPdfTextMeasurer(scratch));
    expect(measured.columns).toBe(1);
    expect(measured.cardWidth).toBe(620);
    expect(measured.totalBodyHeight).toBeGreaterThan(200);

    const contPdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: [700, 300 + CONTINUOUS_DETAILS_INTRO_H + measured.totalBodyHeight + 40],
      compress: false,
    });
    registerLocalFonts(contPdf);
    const contAnchors = renderContinuousDetailSections(
      contPdf,
      DEFAULT_TIMELINE_DOCUMENT,
      measured,
      40,
      260,
      620
    );
    expect(contAnchors.size).toBe(DEFAULT_TIMELINE_DOCUMENT.events.length);
    const contLinked = attachTimelineCardLinks(contPdf, layout.cards, contAnchors, {
      svgWidth: layout.width,
      svgHeight: layout.height,
      drawX: 18,
      drawY: 18,
      drawW: 660,
      drawH: 220,
    });
    expect(contLinked).toBe(layout.cards.length);
    expect(contPdf.getNumberOfPages()).toBe(1);
    const contRaw = contPdf.output();
    expect(contRaw).toContain('/Subtype /Link');
    expect(contRaw).toContain('/Dest [');
    expect(contRaw).toContain('/XYZ 0 ');

    // Standard paginated Letter layout (1 column + cross-page jump links)
    const stdPdf = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'letter',
      compress: false,
    });
    registerLocalFonts(stdPdf);
    const { pagesAdded, anchors: stdAnchors } = appendPaginatedDetailPages(
      stdPdf,
      DEFAULT_TIMELINE_DOCUMENT,
      sections,
      'letter',
      'portrait'
    );
    expect(pagesAdded).toBeGreaterThanOrEqual(1);
    expect(stdPdf.getNumberOfPages()).toBe(1 + pagesAdded);
    expect(stdAnchors.size).toBe(DEFAULT_TIMELINE_DOCUMENT.events.length);
    for (const anchor of stdAnchors.values()) {
      expect(anchor.page).toBeGreaterThanOrEqual(2);
      expect(anchor.page).toBeLessThanOrEqual(1 + pagesAdded);
    }

    const stdLinked = attachTimelineCardLinks(stdPdf, layout.cards, stdAnchors, {
      svgWidth: layout.width,
      svgHeight: layout.height,
      drawX: 24,
      drawY: 24,
      drawW: 564,
      drawH: 740,
    });
    expect(stdLinked).toBe(layout.cards.length);
    const stdRaw = stdPdf.output();
    const linkMatches = stdRaw.match(/\/Subtype \/Link/g) ?? [];
    // Every timeline card link + running header back-links on detail pages
    expect(linkMatches.length).toBeGreaterThanOrEqual(layout.cards.length);
  });
});

describe('Localization (UI ES/EN & multi-language CV content)', () => {
  const refDate = new Date(2026, 11, 5);

  it('normalizes multi-language v2 translations (object and array forms) and resolves per-language views', () => {
    const rawJson = JSON.stringify({
      schema_version: '2.0',
      locale: 'es-MX',
      profile: {
        name: 'Ana García',
        headline: 'Ingeniera de Software',
        location: 'Ciudad de México',
        links: { website: 'anagarcia.dev' },
        languages: [{ name: 'Español', level: 'Nativo' }],
      },
      categories: [
        { id: 'experience', label: 'Experiencia' },
        { id: 'education', label: 'Educación' },
      ],
      events: [
        {
          id: 'evt-1',
          category: 'experience',
          title: 'Ingeniera Senior',
          organization: 'Acme Corp',
          location: 'Remoto',
          start: '2022-03',
          end: 'present',
          description: 'Arquitectura de sistemas distribuidos.',
          highlights: ['Redujo latencia en 40%.'],
          tags: ['Go', 'Sistemas Distribuidos'],
          url: 'https://acme.example',
        },
      ],
      translations: {
        es: { profile: { headline: 'Should be ignored since es is base' } },
        'en-US': {
          profile: {
            headline: 'Software Engineer',
            location: 'Mexico City',
            languages: [{ name: 'Spanish', level: 'Native' }],
          },
          categories: { experience: 'Experience', education: 'Education' },
          events: {
            'evt-1': {
              title: 'Senior Engineer',
              location: 'Remote',
              description: 'Distributed systems architecture.',
              highlights: ['Reduced latency by 40%.'],
              tags: ['Go', 'Distributed Systems'],
            },
            'non-existent': { title: 'Ignored' },
          },
        },
        FR: {
          profile: { headline: 'Ingénieure Logiciel' },
          categories: [{ id: 'experience', label: 'Expérience' }],
          events: [{ id: 'evt-1', title: 'Ingénieure Senior', location: 'Télétravail' }],
        },
      },
    });

    const parsed = parseTimelineJson(rawJson, 'en');
    expect(parsed.warnings).toEqual([]);
    expect(parsed.document.locale).toBe('es');
    expect(getAvailableLanguages(parsed.document)).toEqual(['es', 'en', 'fr']);
    expect(parsed.document.translations?.es).toBeUndefined();
    expect(parsed.document.translations?.en?.events?.['non-existent']).toBeUndefined();

    // English resolution inherits shared fields (organization, start, end, links, url)
    const enDoc = resolveDocumentForLanguage(parsed.document, 'en');
    expect(enDoc.locale).toBe('en');
    expect(enDoc.profile.name).toBe('Ana García');
    expect(enDoc.profile.headline).toBe('Software Engineer');
    expect(enDoc.profile.links?.website).toBe('https://anagarcia.dev');
    expect(enDoc.categories.find((c) => c.id === 'experience')?.label).toBe('Experience');
    expect(enDoc.events[0].title).toBe('Senior Engineer');
    expect(enDoc.events[0].organization).toBe('Acme Corp');
    expect(enDoc.events[0].start).toBe('2022-03');
    expect(enDoc.events[0].end).toBe('present');
    expect(enDoc.events[0].url).toBe('https://acme.example');

    // French array-form translation normalized & inherits untranslated description/education
    const frDoc = resolveDocumentForLanguage(parsed.document, 'fr');
    expect(frDoc.locale).toBe('fr');
    expect(frDoc.categories.find((c) => c.id === 'experience')?.label).toBe('Expérience');
    expect(frDoc.events[0].title).toBe('Ingénieure Senior');
    expect(frDoc.events[0].description).toBe('Arquitectura de sistemas distribuidos.');

    // Unknown locale safely falls back to base
    const fallbackDoc = resolveDocumentForLanguage(parsed.document, 'ja');
    expect(fallbackDoc.locale).toBe('es');
  });

  it('lays out default timeline in English with zero 2D overlaps and localized SVG labels', () => {
    expect(getAvailableLanguages(DEFAULT_TIMELINE_DOCUMENT)).toEqual(['es', 'en']);
    const enDoc = resolveDocumentForLanguage(DEFAULT_TIMELINE_DOCUMENT, 'en');
    expect(enDoc.locale).toBe('en');
    expect(enDoc.profile.headline).toContain('Data Scientist');

    for (const orientation of ['vertical', 'horizontal'] as const) {
      const layout = computeTimelineLayout(enDoc, {
        orientation,
        density: 'balanced',
        sortDirection: orientation === 'vertical' ? 'desc' : 'asc',
        compressGaps: true,
      });
      expect(layout.cards.length).toBe(enDoc.events.length);
      for (let i = 0; i < layout.cards.length; i++) {
        for (let j = i + 1; j < layout.cards.length; j++) {
          expect(cardsOverlap2D(layout.cards[i], layout.cards[j])).toBe(false);
        }
      }
      const svg = buildTimelineSvgString(layout, enDoc);
      expect(svg).toContain('Languages:');
      expect(svg).toContain('Fellowships &amp; Programs');
      if (orientation === 'vertical') {
        expect(svg).toContain('FELLOWSHIPS &amp; PROGRAMS');
      }
      expect(svg).not.toContain('Idiomas:');
    }
  });

  it('formats dates and durations across multiple European locales and unknown fallback codes', () => {
    expect(formatDateRange('2023-02', 'present', 'fr', refDate)).toBe('Fév 2023 – Présent');
    expect(formatDuration('2024-05', '2025-07', 'fr', refDate)).toBe('1 an 3 mois');

    expect(formatDateRange('2023-03', 'present', 'de', refDate)).toBe('Mär 2023 – Heute');
    expect(formatDuration('2024-05', '2025-07', 'de', refDate)).toBe('1 J. 3 Mon.');

    expect(formatDateRange('2023-02', 'present', 'pt', refDate)).toBe('Fev 2023 – Presente');
    expect(formatDateRange('2023-01', 'present', 'it', refDate)).toBe('Gen 2023 – Presente');

    // Arbitrary ISO code falls back cleanly via Intl without throwing
    expect(formatDateRange('2023-01', '2023-06', 'sv', refDate)).toContain('2023');
  });

  it('exports multi-language standalone HTML with embedded switcher and omits it for single-language docs', () => {
    const settings: TimelineSettings = {
      orientation: 'vertical',
      density: 'balanced',
      sortDirection: 'desc',
      compressGaps: true,
    };
    const enDoc = resolveDocumentForLanguage(DEFAULT_TIMELINE_DOCUMENT, 'en');
    const enLayout = computeTimelineLayout(enDoc, settings);

    const multiHtml = buildStandaloneHtml(enLayout, DEFAULT_TIMELINE_DOCUMENT, refDate, {
      activeLocale: 'en',
      settings,
    });
    expect(multiHtml).toContain('<html lang="en">');
    expect(multiHtml).toContain('class="lang-switcher"');
    expect(multiHtml).toContain('data-lang="es"');
    expect(multiHtml).toContain('data-lang="en"');
    expect(multiHtml).toContain('Idiomas:');
    expect(multiHtml).toContain('Languages:');

    const singleDoc = { ...DEFAULT_TIMELINE_DOCUMENT, translations: undefined };
    const singleLayout = computeTimelineLayout(singleDoc, settings);
    const singleHtml = buildStandaloneHtml(singleLayout, singleDoc, refDate, { settings });
    expect(singleHtml).not.toContain('class="lang-switcher"');
  });

  it('renders localized PDF details for English and French CVs', () => {
    const enDoc = resolveDocumentForLanguage(DEFAULT_TIMELINE_DOCUMENT, 'en');
    const frDoc = { ...enDoc, locale: 'fr' };

    const enSections = buildDetailSections(enDoc, refDate);
    expect(enSections[0].items[0].dateLabel).toContain('Present');

    const frSections = buildDetailSections(frDoc, refDate);
    expect(frSections[0].items[0].dateLabel).toContain('Présent');
  });

  it('builds multilingual LLM prompts that ask for target languages and localizes parser errors', () => {
    const promptEs = buildLlmPrompt('es');
    const promptEn = buildLlmPrompt('en');
    expect(promptEs).toContain('"translations"');
    expect(promptEs.toLowerCase()).toContain('idioma');
    expect(promptEn).toContain('"translations"');
    expect(promptEn.toLowerCase()).toContain('which language');

    expect(() => parseTimelineJson('', 'es')).toThrow('vacío');
    expect(() => parseTimelineJson('', 'en')).toThrow('empty');
  });

  it('maintains strict key parity between Spanish and English UI string dictionaries', () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(obj)
        .flatMap(([k, v]) => {
          const pathKey = prefix ? `${prefix}.${k}` : k;
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            return collectKeys(v as Record<string, unknown>, pathKey);
          }
          return [pathKey];
        })
        .sort();

    expect(collectKeys(UI_STRINGS.es as unknown as Record<string, unknown>)).toEqual(
      collectKeys(UI_STRINGS.en as unknown as Record<string, unknown>)
    );
  });
});

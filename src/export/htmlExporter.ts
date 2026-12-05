import { ContentLocale, TimelineDocument, TimelineSettings } from '../types/timeline';
import { computeTimelineLayout, TimelineLayout } from '../engine/layout';
import { formatDuration } from '../engine/dates';
import { buildTimelineSvgString, escapeXml } from '../render/svgBuilder';
import {
  getAvailableLanguages,
  getContentStrings,
  getLanguageNativeName,
  normalizeLocaleCode,
  resolveDocumentForLanguage,
} from '../i18n/contentLocale';

interface ExportedEventMeta {
  id: string;
  categoryId: string;
  categoryLabel: string;
  accent: string;
  badgeFill: string;
  badgeText: string;
  title: string;
  organization: string;
  location: string;
  dateRange: string;
  duration: string;
  isOngoing: boolean;
  description: string;
  highlights: string[];
  tags: string[];
  url: string;
}

interface ExportedLocalePayload {
  locale: ContentLocale;
  nativeName: string;
  pageTitle: string;
  hint: string;
  ongoingLabel: string;
  closeAria: string;
  width: number;
  events: Record<string, ExportedEventMeta>;
}

export interface StandaloneHtmlOptions {
  activeLocale?: ContentLocale;
  settings?: TimelineSettings;
}

function buildEventsMeta(
  layout: TimelineLayout,
  doc: TimelineDocument,
  referenceDate: Date
): Record<string, ExportedEventMeta> {
  const eventsMeta: Record<string, ExportedEventMeta> = {};
  for (const card of layout.cards) {
    eventsMeta[card.event.id] = {
      id: card.event.id,
      categoryId: card.category.id,
      categoryLabel: card.category.label,
      accent: card.colors.accent,
      badgeFill: card.colors.badgeFill,
      badgeText: card.colors.badgeText,
      title: card.event.title,
      organization: card.event.organization ?? '',
      location: card.event.location ?? '',
      dateRange: card.dateLabel,
      duration: formatDuration(card.event.start, card.event.end, doc.locale, referenceDate),
      isOngoing: card.interval.isOngoing,
      description: card.event.description ?? '',
      highlights: card.event.highlights ?? [],
      tags: card.event.tags ?? [],
      url: card.event.url ?? '',
    };
  }
  return eventsMeta;
}

export function buildStandaloneHtml(
  layout: TimelineLayout,
  doc: TimelineDocument,
  referenceDate: Date = new Date(),
  options: StandaloneHtmlOptions = {}
): string {
  const availableLanguages = getAvailableLanguages(doc);
  const requestedInitial =
    normalizeLocaleCode(options.activeLocale) ??
    normalizeLocaleCode(doc.locale) ??
    availableLanguages[0];
  const initialLocale = availableLanguages.includes(requestedInitial)
    ? requestedInitial
    : availableLanguages[0];

  const effectiveSettings: TimelineSettings = options.settings ?? {
    orientation: layout.orientation,
    density: 'balanced',
    sortDirection: layout.orientation === 'horizontal' ? 'asc' : 'desc',
    compressGaps: true,
  };

  const localesPayload: Record<string, ExportedLocalePayload> = {};
  const svgPanes: string[] = [];
  let initialWidth = layout.width;

  for (const lang of availableLanguages) {
    const langDoc = resolveDocumentForLanguage(doc, lang);
    const langLayout =
      lang === initialLocale
        ? layout
        : computeTimelineLayout(langDoc, effectiveSettings, referenceDate);

    if (lang === initialLocale) {
      initialWidth = langLayout.width;
    }

    const svgMarkup = buildTimelineSvgString(langLayout, langDoc, {
      interactive: true,
      includeBackground: true,
      forPdf: false,
    });

    const contentStrings = getContentStrings(lang);
    localesPayload[lang] = {
      locale: lang,
      nativeName: getLanguageNativeName(lang),
      pageTitle: `${langDoc.profile.name || 'CV Timeline'} — Timeline`,
      hint: contentStrings.htmlHint,
      ongoingLabel: contentStrings.ongoing,
      closeAria: contentStrings.htmlCloseAria,
      width: Math.round(langLayout.width),
      events: buildEventsMeta(langLayout, langDoc, referenceDate),
    };

    const hiddenAttr = lang === initialLocale ? '' : ' hidden';
    svgPanes.push(
      `      <div class="timeline-pane" data-lang="${escapeXml(lang)}"${hiddenAttr}>\n${svgMarkup}\n      </div>`
    );
  }

  const initialPayload = localesPayload[initialLocale];
  const hasMultipleLanguages = availableLanguages.length > 1;

  const jsonPayload = JSON.stringify({
    activeLocale: initialLocale,
    locale: initialLocale,
    locales: localesPayload,
  }).replace(/</g, '\\u003c');

  const langSwitcherMarkup = hasMultipleLanguages
    ? `      <div class="lang-switcher" role="group" aria-label="${escapeXml(getContentStrings(initialLocale).htmlLanguageLabel)}">
${availableLanguages
  .map((lang) => {
    const activeCls = lang === initialLocale ? ' is-active' : '';
    const pressed = lang === initialLocale ? 'true' : 'false';
    return `        <button type="button" class="lang-btn${activeCls}" data-lang="${escapeXml(lang)}" aria-pressed="${pressed}">${escapeXml(getLanguageNativeName(lang))}</button>`;
  })
  .join('\n')}
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="${escapeXml(initialLocale)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(initialPayload.pageTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background-color: #F4EFE6;
      color: #1C1917;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .page-shell {
      min-height: 100vh;
      padding: 28px 20px 48px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .hint-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      width: 100%;
      max-width: ${Math.round(initialWidth)}px;
      font-size: 12px;
      color: #57534E;
      padding: 0 4px;
    }
    .hint-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #FAF8F4;
      border: 1px solid #E6E1D8;
      padding: 5px 11px;
      border-radius: 999px;
    }
    .lang-switcher {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      background: #FAF8F4;
      border: 1px solid #E6E1D8;
      padding: 3px;
      border-radius: 999px;
    }
    .lang-btn {
      border: none;
      background: transparent;
      color: #57534E;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .lang-btn:hover {
      color: #1C1917;
    }
    .lang-btn.is-active {
      background: #1C1917;
      color: #FFFFFF;
      font-weight: 600;
    }
    .timeline-frame {
      width: 100%;
      max-width: ${Math.round(initialWidth)}px;
      overflow-x: auto;
      background: #FAF8F4;
      border: 1px solid #E6E1D8;
      border-radius: 12px;
      box-shadow: 0 10px 36px -16px rgba(28, 25, 23, 0.14);
    }
    .timeline-pane[hidden] {
      display: none !important;
    }
    .timeline-frame svg {
      display: block;
      height: auto;
    }
    .cv-event-card {
      transition: opacity 150ms ease;
    }
    .cv-event-card .cv-card-bg {
      transition: fill 140ms ease, stroke 140ms ease, stroke-width 140ms ease;
    }
    .cv-event-card:hover .cv-card-bg,
    .cv-event-card.is-active .cv-card-bg {
      fill: #FFFFFF !important;
      stroke-width: 1.6 !important;
    }
    .cv-event-card.is-dimmed {
      opacity: 0.22;
    }
    .cv-legend-item {
      transition: opacity 140ms ease;
    }
    .cv-legend-item.is-off {
      opacity: 0.38;
    }

    /* Structured Editorial Hover Pop-up */
    #cv-popover {
      position: fixed;
      z-index: 9999;
      width: 344px;
      max-width: calc(100vw - 24px);
      background: #FFFFFF;
      border: 1px solid #E6E1D8;
      border-radius: 12px;
      box-shadow: 0 20px 44px -14px rgba(28, 25, 23, 0.22), 0 4px 14px -4px rgba(28, 25, 23, 0.08);
      overflow: hidden;
      opacity: 0;
      transform: translateY(4px);
      pointer-events: none;
      transition: opacity 140ms ease, transform 140ms ease;
    }
    #cv-popover.is-open {
      opacity: 1;
      transform: translateY(0);
      pointer-events: auto;
    }
    .pop-stripe {
      height: 3.5px;
      width: 100%;
    }
    .pop-body {
      padding: 15px 16px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pop-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .pop-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .pop-cat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.01em;
    }
    .pop-cat-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .pop-duration {
      font-size: 11px;
      font-weight: 500;
      color: #57534E;
      background: #F4EFE6;
      padding: 3px 8px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
    }
    .pop-close {
      display: none;
      background: transparent;
      border: none;
      color: #8C857B;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 6px;
      font-size: 16px;
      line-height: 1;
    }
    .pop-close:hover {
      background: #F4EFE6;
      color: #1C1917;
    }
    #cv-popover.is-pinned .pop-close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .pop-title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.32;
      color: #1C1917;
    }
    .pop-meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 12px;
      margin-top: 4px;
      font-size: 12.5px;
      color: #57534E;
    }
    .pop-meta-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .pop-meta-item svg {
      width: 13px;
      height: 13px;
      color: #8C857B;
      flex-shrink: 0;
    }
    .pop-date-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 7px;
      font-size: 12px;
      color: #57534E;
      font-variant-numeric: tabular-nums;
    }
    .pop-date-text {
      font-weight: 600;
      color: #1C1917;
    }
    .pop-ongoing {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .pop-divider {
      height: 1px;
      background: #E6E1D8;
      width: 100%;
    }
    .pop-desc {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.55;
      color: #57534E;
    }
    .pop-highlights {
      margin: 0;
      padding-left: 16px;
      font-size: 12px;
      line-height: 1.5;
      color: #57534E;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .pop-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .pop-tag {
      background: #F4EFE6;
      color: #57534E;
      font-size: 10.5px;
      font-weight: 500;
      padding: 2px 7px;
      border-radius: 6px;
    }
    .pop-link {
      font-size: 12px;
      font-weight: 500;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .pop-link:hover {
      text-decoration: underline;
    }

    @media print {
      body { background: #FFFFFF; }
      .page-shell { padding: 0; }
      .hint-bar, #cv-popover { display: none !important; }
      .timeline-pane[hidden] { display: none !important; }
      .timeline-frame {
        border: none;
        box-shadow: none;
        overflow: visible;
      }
      .timeline-frame svg {
        width: 100%;
        max-width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="page-shell">
    <div class="hint-bar" id="cv-hint-bar">
      <span class="hint-pill" id="cv-hint-text">${escapeXml(initialPayload.hint)}</span>
${langSwitcherMarkup}
    </div>
    <div class="timeline-frame" id="cv-timeline-frame">
${svgPanes.join('\n')}
    </div>
  </div>

  <div id="cv-popover" role="dialog" aria-hidden="true">
    <div class="pop-stripe" id="pop-stripe"></div>
    <div class="pop-body">
      <div class="pop-top">
        <div class="pop-badges">
          <span class="pop-cat-pill" id="pop-cat-pill">
            <span class="pop-cat-dot" id="pop-cat-dot"></span>
            <span id="pop-cat-label"></span>
          </span>
          <span class="pop-duration" id="pop-duration"></span>
        </div>
        <button class="pop-close" id="pop-close" type="button" aria-label="${escapeXml(initialPayload.closeAria)}">&times;</button>
      </div>
      <div>
        <h4 class="pop-title" id="pop-title"></h4>
        <div class="pop-meta-row" id="pop-meta-row"></div>
      </div>
      <div class="pop-date-row" id="pop-date-row"></div>
      <div class="pop-divider" id="pop-divider"></div>
      <p class="pop-desc" id="pop-desc"></p>
      <ul class="pop-highlights" id="pop-highlights"></ul>
      <div class="pop-tags" id="pop-tags"></div>
      <a class="pop-link" id="pop-link" target="_blank" rel="noopener noreferrer"></a>
    </div>
  </div>

  <script type="application/json" id="cv-timeline-data">${jsonPayload}</script>
  <script>
    (function () {
      var dataEl = document.getElementById('cv-timeline-data');
      if (!dataEl) return;
      var payload = JSON.parse(dataEl.textContent || '{}');
      var localesMap = payload.locales || {};
      var activeLocale = payload.activeLocale || payload.locale || 'es';

      var hintBar = document.getElementById('cv-hint-bar');
      var hintText = document.getElementById('cv-hint-text');
      var frameEl = document.getElementById('cv-timeline-frame');
      var popover = document.getElementById('cv-popover');
      var stripe = document.getElementById('pop-stripe');
      var catPill = document.getElementById('pop-cat-pill');
      var catDot = document.getElementById('pop-cat-dot');
      var catLabel = document.getElementById('pop-cat-label');
      var durationEl = document.getElementById('pop-duration');
      var closeBtn = document.getElementById('pop-close');
      var titleEl = document.getElementById('pop-title');
      var metaRow = document.getElementById('pop-meta-row');
      var dateRow = document.getElementById('pop-date-row');
      var dividerEl = document.getElementById('pop-divider');
      var descEl = document.getElementById('pop-desc');
      var highlightsEl = document.getElementById('pop-highlights');
      var tagsEl = document.getElementById('pop-tags');
      var linkEl = document.getElementById('pop-link');

      var pinnedId = null;
      var activeCard = null;
      var hideTimer = null;
      var hiddenCategories = new Set();

      function currentLocaleData() {
        return localesMap[activeLocale] || localesMap[Object.keys(localesMap)[0]] || { events: {}, ongoingLabel: 'Ongoing' };
      }

      function clearNode(el) {
        while (el.firstChild) el.removeChild(el.firstChild);
      }

      function makeIcon(pathD) {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        var path = document.createElementNS(ns, 'path');
        path.setAttribute('d', pathD);
        svg.appendChild(path);
        return svg;
      }

      function populatePopover(meta) {
        var locData = currentLocaleData();
        stripe.style.backgroundColor = meta.accent;
        catPill.style.backgroundColor = meta.badgeFill;
        catPill.style.color = meta.badgeText;
        catDot.style.backgroundColor = meta.accent;
        catLabel.textContent = meta.categoryLabel;
        durationEl.textContent = meta.duration;
        titleEl.textContent = meta.title;

        clearNode(metaRow);
        if (meta.organization) {
          var orgSpan = document.createElement('span');
          orgSpan.className = 'pop-meta-item';
          orgSpan.appendChild(makeIcon('M3 21h18M6 21V7l8-4v18M18 21V11l-4-2'));
          var orgText = document.createElement('span');
          orgText.textContent = meta.organization;
          orgSpan.appendChild(orgText);
          metaRow.appendChild(orgSpan);
        }
        if (meta.location) {
          var locSpan = document.createElement('span');
          locSpan.className = 'pop-meta-item';
          locSpan.appendChild(makeIcon('M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z'));
          var locText = document.createElement('span');
          locText.textContent = meta.location;
          locSpan.appendChild(locText);
          metaRow.appendChild(locSpan);
        }
        metaRow.style.display = metaRow.childNodes.length ? 'flex' : 'none';

        clearNode(dateRow);
        var calSpan = document.createElement('span');
        calSpan.className = 'pop-meta-item';
        calSpan.appendChild(makeIcon('M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'));
        var dateSpan = document.createElement('span');
        dateSpan.className = 'pop-date-text';
        dateSpan.textContent = meta.dateRange;
        calSpan.appendChild(dateSpan);
        dateRow.appendChild(calSpan);

        if (meta.isOngoing) {
          var ong = document.createElement('span');
          ong.className = 'pop-ongoing';
          ong.style.backgroundColor = meta.badgeFill;
          ong.style.color = meta.badgeText;
          var dot = document.createElement('span');
          dot.className = 'pop-cat-dot';
          dot.style.backgroundColor = meta.accent;
          ong.appendChild(dot);
          ong.appendChild(document.createTextNode(locData.ongoingLabel || 'Ongoing'));
          dateRow.appendChild(ong);
        }

        var hasDetails = Boolean(meta.description) || (meta.highlights && meta.highlights.length > 0) || (meta.tags && meta.tags.length > 0) || Boolean(meta.url);
        dividerEl.style.display = hasDetails ? 'block' : 'none';

        descEl.textContent = meta.description || '';
        descEl.style.display = meta.description ? 'block' : 'none';

        clearNode(highlightsEl);
        if (meta.highlights && meta.highlights.length > 0) {
          meta.highlights.forEach(function (h) {
            var li = document.createElement('li');
            li.textContent = h;
            highlightsEl.appendChild(li);
          });
          highlightsEl.style.display = 'flex';
        } else {
          highlightsEl.style.display = 'none';
        }

        clearNode(tagsEl);
        if (meta.tags && meta.tags.length > 0) {
          meta.tags.forEach(function (t) {
            var span = document.createElement('span');
            span.className = 'pop-tag';
            span.textContent = t;
            tagsEl.appendChild(span);
          });
          tagsEl.style.display = 'flex';
        } else {
          tagsEl.style.display = 'none';
        }

        if (meta.url) {
          linkEl.href = meta.url;
          linkEl.textContent = meta.url;
          linkEl.style.color = meta.accent;
          linkEl.style.display = 'inline-flex';
        } else {
          linkEl.style.display = 'none';
        }
      }

      function positionPopover(cardEl) {
        var rect = cardEl.getBoundingClientRect();
        var popW = Math.min(344, window.innerWidth - 24);
        var popH = popover.offsetHeight || 220;
        var gap = 10;

        var left = rect.right + gap;
        if (left + popW > window.innerWidth - 12) {
          left = rect.left - popW - gap;
        }
        if (left < 12) {
          left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.left));
        }

        var top = rect.top;
        if (top + popH > window.innerHeight - 12) {
          top = Math.max(12, window.innerHeight - popH - 12);
        }

        popover.style.left = Math.round(left) + 'px';
        popover.style.top = Math.round(top) + 'px';
      }

      function openPopoverForCard(cardEl, pin) {
        var id = cardEl.getAttribute('data-event-id');
        var eventsMap = currentLocaleData().events || {};
        var meta = eventsMap[id];
        if (!meta) return;

        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }

        if (activeCard && activeCard !== cardEl) {
          activeCard.classList.remove('is-active');
        }
        activeCard = cardEl;
        activeCard.classList.add('is-active');

        populatePopover(meta);
        if (pin) {
          pinnedId = id;
          popover.classList.add('is-pinned');
        } else if (!pinnedId) {
          popover.classList.remove('is-pinned');
        }
        popover.classList.add('is-open');
        popover.setAttribute('aria-hidden', 'false');
        positionPopover(cardEl);
      }

      function scheduleHide() {
        if (pinnedId) return;
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(function () {
          closePopover();
        }, 120);
      }

      function closePopover() {
        pinnedId = null;
        popover.classList.remove('is-open', 'is-pinned');
        popover.setAttribute('aria-hidden', 'true');
        if (activeCard) {
          activeCard.classList.remove('is-active');
          activeCard = null;
        }
      }

      function syncCategoryDimming() {
        var allLegendItems = document.querySelectorAll('.cv-legend-item');
        allLegendItems.forEach(function (item) {
          var cat = item.getAttribute('data-category');
          if (hiddenCategories.has(cat)) {
            item.classList.add('is-off');
          } else {
            item.classList.remove('is-off');
          }
        });
        var allCards = document.querySelectorAll('.cv-event-card');
        allCards.forEach(function (card) {
          var c = card.getAttribute('data-category');
          if (hiddenCategories.has(c)) {
            card.classList.add('is-dimmed');
          } else {
            card.classList.remove('is-dimmed');
          }
        });
      }

      var cards = document.querySelectorAll('.cv-event-card');
      cards.forEach(function (card) {
        card.addEventListener('mouseenter', function () {
          if (pinnedId && pinnedId !== card.getAttribute('data-event-id')) return;
          openPopoverForCard(card, false);
        });
        card.addEventListener('mouseleave', function () {
          scheduleHide();
        });
        card.addEventListener('click', function (e) {
          e.stopPropagation();
          var id = card.getAttribute('data-event-id');
          if (pinnedId === id) {
            closePopover();
          } else {
            openPopoverForCard(card, true);
          }
        });
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPopoverForCard(card, true);
          }
        });
      });

      popover.addEventListener('mouseenter', function () {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
      });
      popover.addEventListener('mouseleave', function () {
        scheduleHide();
      });
      popover.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      closeBtn.addEventListener('click', function () {
        closePopover();
      });
      document.addEventListener('click', function () {
        if (pinnedId) closePopover();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closePopover();
      });

      // Category Legend Filter Toggle
      var legendItems = document.querySelectorAll('.cv-legend-item');
      legendItems.forEach(function (item) {
        item.addEventListener('click', function () {
          var cat = item.getAttribute('data-category');
          if (!cat) return;
          if (hiddenCategories.has(cat)) {
            hiddenCategories.delete(cat);
          } else {
            hiddenCategories.add(cat);
          }
          syncCategoryDimming();
        });
      });

      // Multi-language CV Switcher
      var langButtons = document.querySelectorAll('.lang-btn');
      var panes = document.querySelectorAll('.timeline-pane');
      langButtons.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var targetLang = btn.getAttribute('data-lang');
          if (!targetLang || !localesMap[targetLang] || targetLang === activeLocale) return;
          activeLocale = targetLang;
          var locData = localesMap[activeLocale];

          document.documentElement.lang = activeLocale;
          document.title = locData.pageTitle || document.title;
          if (hintText && locData.hint) hintText.textContent = locData.hint;
          if (closeBtn && locData.closeAria) closeBtn.setAttribute('aria-label', locData.closeAria);
          if (locData.width) {
            if (hintBar) hintBar.style.maxWidth = locData.width + 'px';
            if (frameEl) frameEl.style.maxWidth = locData.width + 'px';
          }

          panes.forEach(function (pane) {
            pane.hidden = pane.getAttribute('data-lang') !== activeLocale;
          });
          langButtons.forEach(function (b) {
            var isAct = b.getAttribute('data-lang') === activeLocale;
            b.classList.toggle('is-active', isAct);
            b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
          });

          if (pinnedId) {
            var newPane = document.querySelector('.timeline-pane[data-lang="' + activeLocale + '"]');
            var matchingCard = newPane && newPane.querySelector('.cv-event-card[data-event-id="' + pinnedId + '"]');
            if (matchingCard) {
              openPopoverForCard(matchingCard, true);
            } else {
              closePopover();
            }
          }
          syncCategoryDimming();
        });
      });
    })();
  </script>
</body>
</html>`;
}

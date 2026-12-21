'use strict';
/* Exam results explorer: the panels' frame (cards, table views) and the shared charts (horizontal and stacked bars). */

const cards = {};

function buildCards() {
  const main = document.getElementById('main');
  const template = document.getElementById('card-template');
  for (const panel of PANELS) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.id = `panel-${panel.id}`;
    card.classList.add('advanced-only');
    const title = card.querySelector('[data-role="title"]');
    icon(panel.icon, 'icon', title);
    title.append(panel.title);
    const toggle = card.querySelector('[data-role="table-toggle"]');
    const infoToggle = card.querySelector('[data-role="info-toggle"]');
    const info = card.querySelector('[data-role="info"]');
    infoToggle.addEventListener('click', () => {
      if (openInfoPanels.has(panel.id)) openInfoPanels.delete(panel.id); else openInfoPanels.add(panel.id);
      infoToggle.setAttribute('aria-expanded', String(openInfoPanels.has(panel.id)));
      info.hidden = !openInfoPanels.has(panel.id);
    });
    toggle.addEventListener('click', () => {
      if (state.tableViews.has(panel.id)) state.tableViews.delete(panel.id); else state.tableViews.add(panel.id);
      renderAll();
    });
    cards[panel.id] = {
      element: card,
      subtitle: card.querySelector('[data-role="subtitle"]'),
      body: card.querySelector('[data-role="body"]'),
      headControls: card.querySelector('[data-role="head-controls"]'),
      note: card.querySelector('[data-role="note"]'),
      info,
      infoToggle,
      toggle,
    };
    main.appendChild(card);
  }
}

// note: short remark always shown; info: longer explanation, unfolded with the info button
// controls: optional settings of the panel itself, drawn above the chart or table;
// headControls: the main one of them, drawn in the header, next to the title
function renderCard(panelId, { subtitle, note, info, chart, table, empty, controls, headControls }) {
  const card = cards[panelId];
  card.element.hidden = isPanelHidden(panelId);
  if (card.element.hidden) return;
  const showTable = state.tableViews.has(panelId);
  const label = showTable ? 'Afficher le graphique' : 'Afficher le tableau';
  card.toggle.setAttribute('aria-pressed', String(showTable));
  card.toggle.setAttribute('aria-label', label);
  card.toggle.title = label;
  card.toggle.replaceChildren(icon(showTable ? 'bars' : 'table'));
  card.subtitle.textContent = subtitle || '';
  card.note.textContent = note || '';
  card.info.textContent = info || '';
  card.infoToggle.hidden = !info;
  card.infoToggle.setAttribute('aria-expanded', String(Boolean(info) && openInfoPanels.has(panelId)));
  card.info.hidden = !info || !openInfoPanels.has(panelId);
  // The body keeps its height while it is rebuilt: a chart measuring its width would otherwise lay out
  // a shorter page, and the browser would move the scroll position up
  card.body.style.minHeight = `${card.body.offsetHeight}px`;
  // A control of the panel that had focus (e.g. the timeline's measure menu) gets it back once rebuilt
  const controlSelector = 'select, input, button';
  const rebuiltControls = () => [card.headControls, card.body].flatMap(container => [...container.querySelectorAll(controlSelector)]);
  const focusedIndex = rebuiltControls().indexOf(document.activeElement);
  card.headControls.replaceChildren();
  card.body.replaceChildren();
  if (headControls) headControls(card.headControls);
  if (controls) controls(card.body);
  if (empty) htmlEl('p', { className: 'empty-state', text: empty }, card.body);
  else if (showTable && table) renderDataTable(card.body, table.columns, table.rows);
  else chart(card.body);
  card.body.style.minHeight = '';
  if (focusedIndex >= 0) rebuiltControls()[focusedIndex]?.focus({ preventScroll: true });
}

function isPanelHidden(panelId) {
  return state.hiddenPanels.has(panelId);
}

// Fades the right edge of a horizontal scroll area while part of its content is hidden there.
// Every resize renders the page again, so only scrolling needs a listener.
function markScrollMore(scroll) {
  const update = () => scroll.classList.toggle('scroll-more', scroll.scrollLeft + scroll.clientWidth < scroll.scrollWidth - 1);
  scroll.addEventListener('scroll', update, { passive: true });
  requestAnimationFrame(update);
}

function renderDataTable(container, columns, rows) {
  const scroll = htmlEl('div', { className: 'table-scroll' }, container);
  markScrollMore(scroll);
  const table = htmlEl('table', { className: 'data' }, scroll);
  const headRow = htmlEl('tr', {}, htmlEl('thead', {}, table));
  for (const column of columns) htmlEl('th', { className: column.numeric ? 'num' : '', text: column.label, attrs: { scope: 'col' } }, headRow);
  const body = htmlEl('tbody', {}, table);
  for (const row of rows) {
    const tableRow = htmlEl('tr', {}, body);
    row.forEach((cell, index) => htmlEl('td', { className: columns[index].numeric ? 'num' : '', text: cell }, tableRow));
  }
}

/* ---------- Horizontal bar chart (HTML) ---------- */

function renderHBars(container, items, { scaleMax, tickFormat, reference, integerTicks }) {
  const ticks = scaleMax === undefined ? niceTicks(Math.max(...items.map(item => item.value), 0), 4, integerTicks)
    : niceTicks(scaleMax, 4);
  const top = ticks[ticks.length - 1];
  const longestLabel = Math.max(...items.map(item => textWidth(item.label)), 60);
  const chart = htmlEl('div', { className: `hbars${reference ? ' has-ref' : ''}`, style: { '--label-w': `${Math.min(280, Math.ceil(longestLabel) + 10)}px` } }, container);
  const overlay = htmlEl('div', { className: 'hbar-overlay' }, chart);
  for (const tick of ticks) htmlEl('div', { className: `gridline${tick === 0 ? ' baseline' : ''}`, style: { left: `${(tick / top) * 100}%` } }, overlay);
  if (reference && reference.value !== null) {
    const line = htmlEl('div', { className: 'refline', style: { left: `${(reference.value / top) * 100}%` } }, overlay);
    htmlEl('span', { text: reference.label }, line);
  }
  for (const item of items) {
    const row = htmlEl('div', { className: 'hbar-row' }, chart);
    htmlEl('div', { className: 'hbar-label', text: item.label, attrs: { title: item.label } }, row);
    const track = htmlEl('div', { className: 'hbar-track' }, row);
    const plot = htmlEl('div', { className: 'hbar-plot' }, track);
    htmlEl('div', { className: 'hbar-spacer' }, track);
    const percent = Math.max(0, (item.value / top) * 100);
    htmlEl('div', { className: 'hbar', style: { width: `${percent}%`, background: item.color, 'min-width': item.value > 0 ? '2px' : '0' } }, plot);
    htmlEl('span', { className: 'hbar-value', text: item.valueText, style: { left: `calc(${percent}% + 6px)` } }, plot);
    setTip(row, { value: item.valueText, label: item.label, lines: item.tipLines, color: item.color });
  }
  const axis = htmlEl('div', { className: 'hbar-axis' }, chart);
  for (const tick of ticks) htmlEl('span', { text: tickFormat(tick), style: { left: `${(tick / top) * 100}%` } }, axis);
}

/* ---------- Stacked bar (HTML) ---------- */

// One bar over the full width, whatever its total, then a legend. parts: { label, count, fill, tipLabel?, legendCount? }:
// legendCount when the legend gives a larger count than the segment (« Au moins une ratée » includes the segment
// « dont épreuve manquée » after it). valueText(count) gives the text of a count, e.g. "11 (79 %)".
function renderStackedBar(container, { title, parts, valueText }) {
  const block = htmlEl('div', { className: 'segbar-block' }, container);
  if (title) htmlEl('p', { className: 'segbar-title', text: title }, block);
  const bar = htmlEl('div', { className: 'segbar', attrs: { role: 'group', 'aria-label': title || 'Répartition' } }, block);
  for (const part of parts) {
    if (!part.count) continue;
    const element = htmlEl('div', { className: 'part', style: { 'flex-grow': String(part.count), 'flex-basis': '0', background: part.fill } }, bar);
    setTip(element, { value: valueText(part.count), label: part.tipLabel || part.label, color: part.fill });
  }
  const legend = htmlEl('div', { className: 'legend' }, block);
  for (const part of parts) {
    const item = htmlEl('span', {}, legend);
    htmlEl('span', { className: 'key', style: { background: part.fill } }, item);
    item.append(`${part.label} `);
    htmlEl('b', { text: valueText(part.legendCount ?? part.count) }, item);
  }
}

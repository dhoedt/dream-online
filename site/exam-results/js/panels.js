'use strict';
/* Exam results explorer, detailed view: one render function per panel (PANELS), each from the filtered view. */

/* ---------- Overview ---------- */

function renderOverview(view) {
  const summary = view.summary;
  const total = summary.candidates;
  const { satEveryExamCount, satEveryExamPassedCount, satEveryExamDiplomaRate, absentOrZeroCount } = attendanceFigures(view.candidates);
  const shareOf = count => formatPercent(total ? count / total : null);
  const valueText = count => `${formatCount(count)} · ${shareOf(count)}`;
  // The candidates, split by attendance; then the jury's decisions
  const attendanceParts = [
    { label: ATTENDANCE_LABELS.satEveryExam, count: satEveryExamCount, fill: 'var(--series-1)' },
    { label: ATTENDANCE_LABELS.absentOrZero, count: absentOrZeroCount, fill: 'var(--absent)' },
  ];
  const decisionParts = [
    { label: 'Réussite', count: summary.passedCandidates, fill: 'var(--pass)' },
    { label: 'Ajournement', count: total - summary.passedCandidates, fill: 'var(--fail)' },
  ];
  const tiles = [
    { icon: 'user-check', label: 'Taux de diplômés (présents à tous les examens)', value: formatPercent(satEveryExamDiplomaRate), detail: `${formatCount(satEveryExamPassedCount)} sur ${formatCount(satEveryExamCount)}` },
    { icon: 'sigma', label: 'Note moyenne', value: formatGrade(summary.mean), detail: `médiane ${formatGrade(summary.median)}` },
    { icon: 'percent', label: 'Matières réussies', value: formatPercent(summary.subjectPass), detail: `${formatCount(summary.passes)} notes sur ${formatCount(summary.grades)} ≥ ${formatGrade(PASS_MARK)}` },
  ];
  renderCard('overview', {
    info: ABSENCE_RULE_TEXT,
    empty: total ? null : 'Aucun candidat ne correspond à ces filtres.',
    table: {
      columns: [{ label: 'Indicateur' }, { label: 'Valeur', numeric: true }, { label: 'Détail' }],
      rows: [
        ['Candidats', formatCount(total), `sur ${formatCount(dataset.candidates.length)}`],
        ['Taux de diplômés', formatPercent(summary.diplomaRate), `${formatCount(summary.passedCandidates)} sur ${formatCount(total)}`],
        ...[...attendanceParts, ...decisionParts].map(part => [part.label, formatCount(part.count), shareOf(part.count)]),
        ...tiles.map(tile => [tile.label, tile.value, tile.detail]),
      ],
    },
    chart: body => {
      const hero = htmlEl('div', { className: 'hero' }, body);
      htmlEl('span', { className: 'hero-value', text: formatPercent(summary.diplomaRate) }, hero);
      htmlEl('span', { className: 'secondary', text: `ont obtenu le diplôme (${formatCount(summary.passedCandidates)} sur ${formatCount(total)})` }, hero);
      const tileGrid = htmlEl('div', { className: 'tiles' }, body);
      for (const tile of tiles) {
        const element = htmlEl('div', { className: 'tile' }, tileGrid);
        const label = htmlEl('div', { className: 'label' }, element);
        icon(tile.icon, 'icon', label);
        label.append(tile.label);
        htmlEl('div', { className: 'value', text: tile.value }, element);
        htmlEl('div', { className: 'detail', text: tile.detail }, element);
      }
      renderStackedBar(body, { title: `Candidats (${formatCount(total)})`, parts: attendanceParts, valueText });
      renderStackedBar(body, { title: 'Décisions du jury', parts: decisionParts, valueText });
    },
  });
}

/* ---------- Timeline (every session, current filters) ---------- */

// Sessions as consecutive slots: cycle 1 (results in December) then cycle 2 (June) of each school year
function sessionSlot(label) {
  const match = label.match(/^(\d{4})-\d{4}\/([12])$/);
  return match ? Number(match[1]) * 2 + Number(match[2]) - 1 : null;
}
function slotLabel(slot) {
  const startYear = Math.floor(slot / 2);
  return `${startYear}-${startYear + 1}/${(slot % 2) + 1}`;
}

// Summary and attendance figures for the candidates and grades of one section (null: all of them),
// plus the figures of the general courses alone and of the trade courses alone
function sectionFigures(sessionView, section) {
  const inSection = item => section === null || item.section === section;
  const candidates = sessionView.candidates.filter(inSection);
  const graded = sessionView.graded.filter(inSection);
  const general = summarize(graded.filter(row => row.general), candidates);
  const trade = summarize(graded.filter(row => !row.general), candidates);
  return {
    ...summarize(graded, candidates), ...attendanceFigures(candidates),
    generalGrades: general.grades, generalSubjectPass: general.subjectPass,
    tradeGrades: trade.grades, tradeSubjectPass: trade.subjectPass,
  };
}

// The lines of a split timeline: the keys with a point at one session at least (countsOf(sessionView): key → group
// size, at least the min group size), the largest over every session first; drawn: the first `limit`, leftOut: the others
function rankLines(sessionViews, countsOf, limit) {
  const totals = new Map();
  const plotted = new Set();
  for (const sessionView of sessionViews) {
    for (const [key, count] of countsOf(sessionView)) {
      totals.set(key, (totals.get(key) || 0) + count);
      if (count >= state.minGroup) plotted.add(key);
    }
  }
  const ranked = [...plotted].sort((a, b) => totals.get(b) - totals.get(a) || a.localeCompare(b, 'fr'));
  return { drawn: ranked.slice(0, limit), leftOut: ranked.slice(limit) };
}

// Sections drawn by « Option » when the section filter does not choose them: the largest ones, few enough to read
const TIMELINE_AUTO_SECTIONS = 5;

// The sections drawn as separate lines for a measure whose group size is `denominator`: the 2 to 8 options of the
// section filter, else the largest ones. Focus sections first, so they keep the first colours.
// overallName: the dashed line; leftOut: the options with a point that are not drawn
function timelineSections(sessionViews, denominator) {
  const focusFirst = sections => [...FOCUS_SECTIONS.filter(section => sections.includes(section)),
    ...sections.filter(section => !FOCUS_SECTIONS.includes(section))];
  const selectedName = 'Toutes les options sélectionnées';
  if (state.sections && state.sections.size < 2) return { drawn: [], leftOut: [], overallName: selectedName };
  if (state.sections && state.sections.size <= SERIES_COLORS.length) {
    return { drawn: focusFirst([...state.sections].sort((a, b) => a.localeCompare(b, 'fr'))), leftOut: [], overallName: selectedName };
  }
  const sizesOf = sessionView => new Map([...new Set(sessionView.candidates.map(candidate => candidate.section))]
    .map(section => [section, sectionFigures(sessionView, section)[denominator]]));
  const ranked = rankLines(sessionViews, sizesOf, TIMELINE_AUTO_SECTIONS);
  return { drawn: focusFirst(ranked.drawn), leftOut: ranked.leftOut, overallName: state.sections ? selectedName : 'Toutes les options' };
}

// The timeline's breakdowns by course: one line per course of one kind, for the pass rate of that kind.
// general: which rows are that kind's; kind: the prefix of its keys in sectionFigures
const COURSE_BREAKDOWNS = {
  generalCourses: { general: true, kind: 'general', measureKey: 'generalSubjectPass', overallName: 'Tous les cours généraux', column: 'Cours' },
  tradeCourses: { general: false, kind: 'trade', measureKey: 'tradeSubjectPass', overallName: 'Toutes les épreuves d’option', column: 'Épreuve' },
};

// The figures of one course alone, under the keys of its kind (COURSE_BREAKDOWNS), as in sectionFigures
function courseFigures(sessionView, course, kind) {
  const summary = summarize(sessionView.graded.filter(row => row.subject === course), []);
  return { [`${kind}Grades`]: summary.grades, [`${kind}SubjectPass`]: summary.subjectPass };
}

// Width a course name may take in the legend: its column less the key and the padding
const LEGEND_NAME_MAX_WIDTH = 170;
// Abbreviation applied to every course name, so that all the modern-language courses read alike
const ALWAYS_ABBREVIATED = [/^Langue moderne I - /, 'LM I '];
// Abbreviations of course names, applied one after the other until the name fits
const COURSE_ABBREVIATIONS = [
  [/sociale/, 'soc.'],
  [/économique/, 'éco.'],
  [/scientifique/, 'scient.'],
  [/historique/, 'hist.'],
  [/géographique/, 'géo.'],
];

// The name for the legend and the tooltip: modern languages always abbreviated, the rest only when it does not fit; the table keeps the full name
function shortCourseName(name) {
  const fits = text => textWidth(text, '13px system-ui, -apple-system, "Segoe UI", sans-serif') <= LEGEND_NAME_MAX_WIDTH;
  let shortName = name.replace(...ALWAYS_ABBREVIATED);
  for (const [pattern, abbreviation] of COURSE_ABBREVIATIONS) {
    if (fits(shortName)) break;
    shortName = shortName.replace(pattern, abbreviation);
  }
  return shortName;
}

// From this panel width, the timeline's legend is a column left of the chart; under it below
const TIMELINE_SIDE_LEGEND_MIN_WIDTH = 640;

// Lines of the timeline the user has hidden from its legend, by name; kept while the page is open
const hiddenTimelineLines = new Set();

// The general courses (general: true) or trade courses drawn as separate lines: the most graded first, at most one per
// colour; leftOut: the others with a point
function timelineCourses(sessionViews, general) {
  return rankLines(sessionViews, sessionView => countBy(sessionView.graded.filter(row => row.general === general), row => row.subject), SERIES_COLORS.length);
}

// Room left above the highest point of the timeline, as a share of the axis range: a point never sits on the top line
const TIMELINE_HEADROOM = 0.05;

// The timeline chart: the session slots, the value axis and the lines. lines: { valueAt(entry), color?, dashed? }, solid
// lines with markers, a dashed one as a reference; a single solid line has its latest value labelled.
// tipFor(entry): a session's tooltip. Returns highlight(lineIndex), which fades the other lines (null: none faded)
function drawTimelineChart(container, { slots, width, height, margin, ticks, tickFormat, format, lines, tipFor, ariaLabel }) {
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const band = plotWidth / slots.length;
  const xFor = index => margin.left + band * (index + 0.5);
  const top = ticks[ticks.length - 1];
  const yFor = value => margin.top + plotHeight - (value / top) * plotHeight;
  const svg = svgEl('svg', { width, height, role: 'img', 'aria-label': ariaLabel }, container);

  slots.forEach((entry, index) => {
    if (entry.current) svgEl('rect', { class: 'slot-band', x: margin.left + band * index, y: margin.top, width: band, height: plotHeight, rx: 6 }, svg);
  });
  for (const tick of ticks) {
    svgEl('line', { class: tick === 0 ? 'baseline' : 'gridline', x1: margin.left, x2: width - margin.right, y1: yFor(tick), y2: yFor(tick) }, svg);
    svgEl('text', { x: margin.left - 6, y: yFor(tick) + 4, 'text-anchor': 'end' }, svg).textContent = tickFormat(tick);
  }
  // Session names on two lines; shortened when the slots are narrow
  const narrow = band < 64;
  slots.forEach((entry, index) => {
    const startYear = Math.floor(entry.slot / 2);
    const yearText = narrow ? `${String(startYear).slice(2)}-${String(startYear + 1).slice(2)}` : `${startYear}-${String(startYear + 1).slice(2)}`;
    const cycleText = entry.status === 'missing' ? (narrow ? 'aucun' : 'pas de données') : narrow ? `/${(entry.slot % 2) + 1}` : `cycle ${(entry.slot % 2) + 1}`;
    const className = entry.current ? 'tick-current' : entry.status === 'ok' ? '' : 'tick-missing';
    const text = svgEl('text', { x: xFor(index), y: height - 24, 'text-anchor': 'middle', class: className }, svg);
    svgEl('tspan', { x: xFor(index), dy: 0 }, text).textContent = yearText;
    svgEl('tspan', { x: xFor(index), dy: 15 }, text).textContent = cycleText;
  });

  // Hover layer: one target per session, each followed by its crosshair (shown by CSS on hover or focus)
  const hits = slots.map((entry, index) => {
    const hit = svgEl('rect', { class: 'hit', x: margin.left + band * index, y: margin.top, width: band, height: plotHeight }, svg);
    svgEl('line', { class: 'crosshair', x1: xFor(index), x2: xFor(index), y1: margin.top, y2: margin.top + plotHeight }, svg);
    if (entry.status === 'ok') {
      setTip(hit, tipFor(entry));
    } else {
      const reason = { missing: 'Pas de données pour cette session', failed: 'Le fichier de données n’a pas pu être lu', loading: 'Chargement…' }[entry.status];
      setTip(hit, { value: sessionName(entry.label), label: reason });
    }
    return hit;
  });

  // Lines break where a session has no point; markers mark every point of a solid line, even an isolated one
  const valuesOf = line => slots.map(entry => entry.status === 'ok' ? line.valueAt(entry) : null);
  const labelLatest = lines.filter(item => !item.dashed).length === 1;
  const lineGroups = new Map();
  for (const line of [...lines.filter(item => item.dashed), ...lines.filter(item => !item.dashed)]) {
    const values = valuesOf(line);
    const group = svgEl('g', { class: 'line-group' }, svg);
    lineGroups.set(line, group);
    let path = '';
    let penDown = false;
    values.forEach((value, index) => {
      if (value === null) { penDown = false; return; }
      path += `${penDown ? 'L' : 'M'}${xFor(index)},${yFor(value)}`;
      penDown = true;
    });
    if (path) svgEl('path', { class: line.dashed ? 'overall-line' : 'series-line', d: path, ...(line.dashed ? {} : { stroke: line.color }) }, group);
    if (line.dashed) continue;
    values.forEach((value, index) => {
      if (value !== null) svgEl('circle', { class: 'marker', cx: xFor(index), cy: yFor(value), r: 4.5, fill: line.color }, group);
    });
    if (!labelLatest) continue;
    const lastIndex = values.map((value, index) => value === null ? -1 : index).filter(index => index >= 0).pop();
    if (lastIndex !== undefined) {
      const labelText = format(values[lastIndex]);
      const nearEdge = xFor(lastIndex) + textWidth(labelText, '600 12px system-ui') / 2 > width;
      svgEl('text', { class: 'value-label', x: nearEdge ? width : xFor(lastIndex), y: yFor(values[lastIndex]) - 10, 'text-anchor': nearEdge ? 'end' : 'middle' }, group).textContent = labelText;
    }
  }
  const highlight = lineIndex => {
    svg.classList.toggle('has-focus', lineIndex !== null);
    lines.forEach((line, index) => lineGroups.get(line).classList.toggle('focused', index === lineIndex));
  };

  // Several solid lines: hovering or focusing a session writes each point's value next to it, in a label bordered
  // with the line's colour;
  // on a touch screen, a tap shows them (the tooltip is left out there)
  if (labelLatest) return highlight;
  const labelGroups = [];
  // Labels: their height, the space between two, and their padding on each side of the text
  const labelHeight = 17;
  const labelGap = labelHeight + 2;
  const labelPadding = 5;
  slots.forEach((entry, index) => {
    if (entry.status !== 'ok') return;
    const points = lines.filter(line => !line.dashed)
      .map(line => ({ line, value: line.valueAt(entry) }))
      .filter(point => point.value !== null)
      .map(point => ({ ...point, y: yFor(point.value) }))
      .sort((first, second) => first.y - second.y);
    if (!points.length) return;
    // Label centres pushed apart downwards, then the whole stack moved up if it runs past the plot
    points.forEach((point, pointIndex) => { if (pointIndex) point.y = Math.max(point.y, points[pointIndex - 1].y + labelGap); });
    const overflow = points[points.length - 1].y + labelHeight / 2 - (margin.top + plotHeight);
    if (overflow > 0) points.forEach(point => { point.y -= overflow; });
    // Right of the points, or left of them in the right half of the chart
    const onLeft = xFor(index) > width / 2;
    const group = svgEl('g', { class: 'point-labels' }, svg);
    for (const point of points) {
      const text = format(point.value);
      const labelWidth = textWidth(text, '650 12px system-ui') + labelPadding * 2;
      const left = onLeft ? xFor(index) - 9 - labelWidth : xFor(index) + 9;
      svgEl('rect', { x: left, y: point.y - labelHeight / 2, width: labelWidth, height: labelHeight, rx: 4, stroke: point.line.color }, group);
      svgEl('text', { x: left + labelPadding, y: point.y + 4 }, group).textContent = text;
    }
    labelGroups.push(group);
    const show = shown => group.classList.toggle('shown', shown);
    hits[index].addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') show(true); });
    hits[index].addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') show(false); });
    hits[index].addEventListener('focus', () => show(true));
    hits[index].addEventListener('blur', () => show(false));
    hits[index].addEventListener('click', () => {
      const wasShown = group.classList.contains('shown');
      for (const other of labelGroups) other.classList.remove('shown');
      show(!wasShown);
    });
  });
  return highlight;
}

// A timeline measure's colour, the same wherever it is drawn
const measureColor = measureKey => SERIES_COLORS[Object.keys(TIMELINE_MEASURES).indexOf(measureKey)];

function renderTimeline(view) {
  // The measures chosen, in the order of TIMELINE_MEASURES; all rates, so one format and one axis
  const measureKeys = Object.keys(TIMELINE_MEASURES).filter(key => state.timelineMeasures.has(key));
  const format = formatPercent;

  // Every slot from the first to the last session, including sessions with no data file
  const knownSlots = SESSIONS.map(session => sessionSlot(session.label)).filter(slot => slot !== null);
  const firstSlot = Math.min(...knownSlots);
  const lastSlot = Math.max(...knownSlots);
  const slots = [];
  for (let slot = firstSlot; slot <= lastSlot; slot++) {
    const label = slotLabel(slot);
    const data = sessionDatasets.get(label);
    const status = data ? 'ok' : !SESSIONS.some(session => session.label === label) ? 'missing'
      : data === null ? 'failed' : 'loading';
    const entry = { slot, label, status, current: label === loadedSessionLabel, sessionView: null, figures: null, overall: null };
    if (data) entry.sessionView = data === dataset ? view : computeView(data);
    slots.push(entry);
  }
  const loadedSlots = slots.filter(entry => entry.status === 'ok');
  const sessionViews = loadedSlots.map(entry => entry.sessionView);

  // Lines: one per measure shown (« Global »), or one measure broken down: « Option », one line per section,
  // for the one measure chosen; « Cours généraux » and « Épreuves d’option », one line per course of that kind, for
  // that kind's pass rate, whatever measures « Global » shows. A breakdown without data is not offered; the stored
  // one then waits, drawn again once it applies
  const sectionLines = timelineSections(sessionViews, TIMELINE_MEASURES[measureKeys[0]].denominator);
  const courseLines = { generalCourses: timelineCourses(sessionViews, true), tradeCourses: timelineCourses(sessionViews, false) };
  const breakdownAvailable = {
    none: true,
    sections: sectionLines.drawn.length >= 2,
    generalCourses: courseLines.generalCourses.drawn.length > 0,
    // Each option has its own trade exams: they are compared within one option only
    tradeCourses: state.sections?.size === 1 && courseLines.tradeCourses.drawn.length >= 2,
  };
  const splitMode = breakdownAvailable[state.timelineBreakdown] ? state.timelineBreakdown : 'none';
  const split = splitMode !== 'none';
  const courseBreakdown = COURSE_BREAKDOWNS[splitMode] || null;
  const splitMeasureKey = courseBreakdown ? courseBreakdown.measureKey : split ? measureKeys[0] : null;
  const shownMeasureKeys = split ? [splitMeasureKey] : measureKeys;
  const seriesList = splitMode === 'sections'
    ? sectionLines.drawn.map((section, index) => ({ name: section, color: SERIES_COLORS[index], measureKey: splitMeasureKey, figuresFor: sessionView => sectionFigures(sessionView, section) }))
    : courseBreakdown
      ? courseLines[splitMode].drawn.map((course, index) => ({ name: course, shortName: shortCourseName(course), color: SERIES_COLORS[index], measureKey: splitMeasureKey, figuresFor: sessionView => courseFigures(sessionView, course, courseBreakdown.kind) }))
      : measureKeys.map(key => ({ name: TIMELINE_MEASURES[key].label, color: measureColor(key), measureKey: key, figuresFor: null }));
  // Several lines that can be hidden from the legend: a split; several measures are hidden from their chips
  const hideable = split;
  // The dashed line of a split chart, and the size of each line's group in the tooltip, counted as its measure counts
  const overallName = courseBreakdown ? courseBreakdown.overallName : sectionLines.overallName;
  const groupSize = figures => {
    const denominator = TIMELINE_MEASURES[splitMeasureKey].denominator;
    const [singular, pluralForm] = DENOMINATOR_UNITS[denominator];
    return `${formatCount(figures[denominator])} ${plural(figures[denominator], singular, pluralForm)}`;
  };
  for (const entry of loadedSlots) {
    entry.overall = sectionFigures(entry.sessionView, null);
    entry.figures = seriesList.map(series => series.figuresFor ? series.figuresFor(entry.sessionView) : entry.overall);
  }
  // A point needs enough candidates or grades behind it (the "Min. group size" setting)
  const pointValue = (figures, measureKey) => figures && figures[TIMELINE_MEASURES[measureKey].denominator] >= state.minGroup ? figures[measureKey] : null;
  const seriesValue = (entry, seriesIndex) => pointValue(entry.figures[seriesIndex], seriesList[seriesIndex].measureKey);
  const hasPoint = loadedSlots.some(entry => seriesList.some((series, seriesIndex) => seriesValue(entry, seriesIndex) !== null));

  const failedLabels = slots.filter(entry => entry.status === 'failed').map(entry => entry.label);
  const notes = [];
  // The asterisk of a measure's label, for the measures shown or for the table, which shows every measure
  const footnotes = Object.entries(TIMELINE_MEASURES)
    .filter(([key, item]) => item.footnote && (shownMeasureKeys.includes(key) || state.tableViews.has('timeline')));
  for (const [, item] of footnotes) notes.push(`* ${item.footnote}`);
  if (failedLabels.length) notes.push(`Impossible de lire ${failedLabels.map(sessionName).join(', ')} (ouvrez la page via un serveur web local).`);
  // Without a point the empty message says it is loading
  if (otherSessionsLoading && hasPoint) notes.push('Chargement des autres sessions…');
  const denominators = [...new Set(shownMeasureKeys.map(key => TIMELINE_MEASURES[key].denominator))];
  if (denominators.includes('generalGrades') && !state.showGeneral) notes.push('Les cours généraux sont masqués dans les réglages avancés.');
  if (courseBreakdown && courseLines[splitMode].leftOut.length) {
    notes.push(`Cours non tracés, faute de couleurs : ${courseLines[splitMode].leftOut.join(', ')}.`);
  }
  const leftOutSections = splitMode === 'sections' ? sectionLines.leftOut.length : 0;
  if (leftOutSections === 1) notes.push('1 autre option non tracée : choisissez-la dans le filtre des options.');
  if (leftOutSections > 1) notes.push(`${leftOutSections} autres options non tracées : choisissez-les dans le filtre des options.`);
  notes.push(`Les points avec moins de ${state.minGroup} ${denominators.map(denominator => DENOMINATOR_LABELS[denominator]).join(' ou ')} sont omis.`);

  // Every measure, with its group size first; per course, only the figures of its kind exist
  const tableMeasures = Object.entries(TIMELINE_MEASURES)
    .filter(([key]) => !courseBreakdown || key === courseBreakdown.measureKey);
  const sizeColumn = courseBreakdown ? { label: 'Notes', key: TIMELINE_MEASURES[courseBreakdown.measureKey].denominator } : { label: 'Candidats', key: 'candidates' };
  const figureColumns = [
    { label: sizeColumn.label, numeric: true },
    ...tableMeasures.map(([, item]) => ({ label: item.label, numeric: true })),
  ];
  const figureCells = figures => [
    formatCount(figures[sizeColumn.key]),
    ...tableMeasures.map(([key, item]) => formatByKind(item.kind, figures[key])),
  ];

  renderCard('timeline', {
    note: notes.join(' '),
    empty: hasPoint ? null : otherSessionsLoading ? 'Chargement des autres sessions…' : 'Aucune session n’a assez de données pour ces filtres.',
    // The breakdown, in the header since it decides what the chart and the measure chips show; a breakdown without
    // data is left out, and the switch too when only « Global » remains
    headControls: head => {
      const breakdownChoices = [
        { mode: 'none', text: 'Global', hint: 'Une courbe par mesure' },
        { mode: 'sections', text: 'Option', hint: 'Une courbe par option, pour une mesure' },
        { mode: 'generalCourses', text: 'Cours généraux', hint: 'Une courbe par cours général, pour les cours généraux réussis' },
        { mode: 'tradeCourses', text: 'Épreuves d’option', hint: 'Une courbe par épreuve d’option, pour les épreuves d’option réussies' },
      ].filter(choice => breakdownAvailable[choice.mode]);
      if (breakdownChoices.length < 2) return;
      const splitSwitch = htmlEl('div', { className: 'section-switch', attrs: { role: 'group', 'aria-label': 'Ventiler l’évolution' } }, head);
      for (const choice of breakdownChoices) {
        const button = htmlEl('button', { text: choice.text, attrs: { type: 'button', title: choice.hint, 'aria-pressed': String(choice.mode === splitMode) } }, splitSwitch);
        button.addEventListener('click', () => {
          state.timelineBreakdown = choice.mode;
          // « Option » shows one measure: the first one shown
          if (choice.mode === 'sections') state.timelineMeasures = new Set([measureKeys[0]]);
          renderAll();
        });
      }
    },
    controls: body => {
      // A breakdown by course has a single measure: no chips
      if (courseBreakdown) return;
      const row = htmlEl('div', { className: 'card-controls' }, body);
      // « Global »: one toggle per measure, keyed with the colour of its line; the last one shown cannot be turned off.
      // « Option »: a single choice, the measure broken down
      const measureChips = htmlEl('div', {
        className: 'chips',
        attrs: split ? { role: 'radiogroup', 'aria-label': 'Mesure ventilée par option' } : { role: 'group', 'aria-label': 'Mesures affichées sur l’évolution' },
      }, row);
      if (split) htmlEl('span', { className: 'chips-caption', text: 'Mesure :' }, measureChips);
      for (const [key, item] of Object.entries(TIMELINE_MEASURES)) {
        const pressed = shownMeasureKeys.includes(key);
        const chip = htmlEl('button', {
          className: 'chip measure-chip',
          attrs: split ? { type: 'button', role: 'radio', 'aria-checked': String(pressed) } : { type: 'button', 'aria-pressed': String(pressed) },
        }, measureChips);
        if (pressed && !split) htmlEl('span', { className: 'series-key', style: { background: measureColor(key) } }, chip);
        chip.append(item.label);
        const isLast = !split && pressed && measureKeys.length === 1;
        chip.setAttribute('aria-disabled', String(isLast));
        if (isLast) chip.title = 'Au moins une mesure reste affichée.';
        chip.addEventListener('click', () => {
          if (isLast) return;
          if (split) {
            state.timelineMeasures = new Set([key]);
          } else {
            if (pressed) state.timelineMeasures.delete(key); else state.timelineMeasures.add(key);
            // A breakdown waiting to apply is dropped: the measures are now chosen for « Global »
            state.timelineBreakdown = 'none';
          }
          renderAll();
        });
      }
    },
    table: {
      columns: [{ label: 'Session' }, ...(split ? [{ label: courseBreakdown ? courseBreakdown.column : 'Option' }] : []), ...figureColumns],
      rows: loadedSlots.flatMap(entry => split
        ? [...seriesList.map((series, index) => [sessionName(entry.label), series.name, ...figureCells(entry.figures[index])]),
          [sessionName(entry.label), overallName, ...figureCells(entry.overall)]]
        : [[sessionName(entry.label), ...figureCells(entry.overall)]]),
    },
    chart: body => {
      const values = loadedSlots.flatMap(entry => [
        ...seriesList.map((series, seriesIndex) => seriesValue(entry, seriesIndex)),
        ...(split ? [pointValue(entry.overall, splitMeasureKey)] : []),
      ]).filter(value => value !== null);
      let ticks = niceTicks(Math.max(...values, 0) * (1 + TIMELINE_HEADROOM), 4);
      if (ticks[ticks.length - 1] > 1) ticks = [0, 0.25, 0.5, 0.75, 1];
      const singleTip = entry => {
        const figures = entry.overall;
        return {
          value: format(seriesValue(entry, 0)), label: `${seriesList[0].name} · ${sessionName(entry.label)}`, color: seriesList[0].color,
          lines: [
            `${formatCount(figures.candidates)} candidats`,
            `Présents à tous les examens : ${formatCount(figures.satEveryExamPassedCount)} diplômés sur ${formatCount(figures.satEveryExamCount)} (${formatPercent(figures.satEveryExamDiplomaRate)})`,
            `Absents à au moins un examen : ${formatCount(figures.absentOrZeroCount)} (${formatPercent(figures.absentOrZeroShare)})`,
            `Épreuves d’option réussies ${formatPercent(figures.tradeSubjectPass)} · cours généraux réussis ${formatPercent(figures.generalSubjectPass)}`,
          ],
        };
      };
      // Several lines: highest value first, as the lines lie on the chart, lines with no point last;
      // a split adds its group sizes and the dashed line
      const rowsTip = entry => {
        const seriesRows = seriesList.map((series, seriesIndex) => ({ series, figures: entry.figures[seriesIndex], value: seriesValue(entry, seriesIndex) }))
          .filter(row => !hideable || !hiddenTimelineLines.has(row.series.name))
          .sort((first, second) => (second.value ?? -Infinity) - (first.value ?? -Infinity));
        return {
          value: sessionName(entry.label), label: split ? TIMELINE_MEASURES[splitMeasureKey].label : '', hoverOnly: true,
          rows: [
            ...seriesRows.map(row => ({ name: row.series.shortName || row.series.name, value: format(row.value), detail: split ? groupSize(row.figures) : '', color: row.series.color })),
            ...(split ? [{ name: overallName, value: format(pointValue(entry.overall, splitMeasureKey)), dashed: true }] : []),
          ],
        };
      };
      // A line hidden from the legend is not drawn; the axis stays the same, so the other lines do not move
      const isShown = series => !hideable || !hiddenTimelineLines.has(series.name);
      const drawnSeries = seriesList.filter(isShown);
      // The legend is built first, so the chart gets the width left beside it; its entries use the chart once drawn
      const sideLegend = body.clientWidth >= TIMELINE_SIDE_LEGEND_MIN_WIDTH;
      const layout = htmlEl('div', { className: `timeline-layout${sideLegend ? ' side-legend' : ''}` }, body);
      const legend = htmlEl('div', { className: 'legend' }, layout);
      const chartArea = htmlEl('div', { className: 'timeline-chart' }, layout);
      let highlight = () => {};

      // The legend names every line, even a single one. Several lines: hovering or focusing an entry fades the
      // other lines; in a split, clicking it hides or shows its line
      const firstLineIndex = split ? 1 : 0;   // the dashed line comes first in the lines given to the chart
      for (const series of seriesList) {
        const shown = isShown(series);
        const item = hideable
          ? htmlEl('button', { className: 'legend-item', attrs: { type: 'button', 'aria-pressed': String(shown), title: `${series.name} : ${shown ? 'masquer' : 'afficher'} la courbe` } }, legend)
          : htmlEl('span', {}, legend);
        htmlEl('span', { className: 'series-key', style: { background: series.color } }, item);
        item.append(series.shortName || series.name);
        if (seriesList.length < 2) continue;
        const lineIndex = shown ? drawnSeries.indexOf(series) + firstLineIndex : null;
        const focusLine = focused => highlight(focused ? lineIndex : null);
        item.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') focusLine(true); });
        item.addEventListener('pointerleave', () => focusLine(false));
        if (!hideable) continue;
        item.addEventListener('focus', () => focusLine(true));
        item.addEventListener('blur', () => focusLine(false));
        item.addEventListener('click', () => {
          if (hiddenTimelineLines.has(series.name)) hiddenTimelineLines.delete(series.name); else hiddenTimelineLines.add(series.name);
          renderAll();
        });
      }
      // The dashed reference line, set apart from the entries that can be clicked
      if (split) {
        const overallItem = htmlEl('span', { className: 'legend-reference' }, legend);
        htmlEl('span', { className: 'line-key' }, overallItem);
        overallItem.append(overallName);
      }

      highlight = drawTimelineChart(chartArea, {
        slots, ticks, tickFormat: formatTickPercent, format,
        width: Math.max(260, chartArea.clientWidth), height: 280, margin: { top: 24, right: 12, bottom: 44, left: 48 },
        ariaLabel: `${shownMeasureKeys.map(key => TIMELINE_MEASURES[key].label).join(', ')} par session d’examen`,
        lines: [
          ...(split ? [{ valueAt: entry => pointValue(entry.overall, splitMeasureKey), dashed: true }] : []),
          ...drawnSeries.map(series => ({ valueAt: entry => seriesValue(entry, seriesList.indexOf(series)), color: series.color })),
        ],
        tipFor: seriesList.length > 1 || split ? rowsTip : singleTip,
      });
    },
  });
}

/* ---------- Grade distribution ---------- */

function renderHistogram(view) {
  const bins = Array.from({ length: 21 }, (_, grade) => ({ grade, count: 0, passes: 0 }));
  for (const row of view.graded) {
    const bin = bins[Math.max(0, Math.min(20, Math.floor(row.note)))];
    bin.count++;
    if (row.note >= PASS_MARK) bin.passes++;
  }
  const total = view.graded.length;
  const binLabel = bin => bin.grade === 20 ? '20' : `de ${bin.grade} à moins de ${bin.grade + 1}`;
  const binFill = bin => bin.grade >= PASS_MARK ? 'var(--pass)' : 'var(--fail)';
  renderCard('histogram', {
    info: 'Les absences et les notes de 0 ne sont pas comptées : chaque 0 compte comme une absence, la notification encodant la plupart des absences par un 0. ' +
      'Le panneau « Absences par examen » les compte.',
    empty: total ? null : 'Aucune note ne correspond à ces filtres.',
    table: {
      columns: [{ label: 'Note' }, { label: 'Notes', numeric: true }, { label: 'Proportion', numeric: true }, { label: `${formatGrade(PASS_MARK)} ou plus`, numeric: true }],
      rows: bins.map(bin => [binLabel(bin), formatCount(bin.count), formatPercent(total ? bin.count / total : null), formatCount(bin.passes)]),
    },
    chart: body => {
      const width = Math.max(240, body.clientWidth);
      const height = 274;
      // Top margin holds two rows: the pass mark label, then the value label of the tallest column
      const passLabelY = 12;
      const margin = { top: 40, right: 8, bottom: 26, left: 40 };
      const plotWidth = width - margin.left - margin.right;
      const plotHeight = height - margin.top - margin.bottom;
      const ticks = niceTicks(Math.max(...bins.map(bin => bin.count)), 4, true);
      const top = ticks[ticks.length - 1];
      const band = plotWidth / bins.length;
      const columnWidth = Math.min(24, band * 0.72);
      const yFor = value => margin.top + plotHeight - (value / top) * plotHeight;
      const svg = svgEl('svg', { width, height, role: 'img', 'aria-label': 'Histogramme des notes' }, body);
      for (const tick of ticks) {
        svgEl('line', { class: tick === 0 ? 'baseline' : 'gridline', x1: margin.left, x2: width - margin.right, y1: yFor(tick), y2: yFor(tick) }, svg);
        svgEl('text', { x: margin.left - 6, y: yFor(tick) + 4, 'text-anchor': 'end' }, svg).textContent = formatCount(tick);
      }
      const tallest = bins.reduce((best, bin) => bin.count > best.count ? bin : best, bins[0]);
      const labelEvery = band < 22 ? 2 : 1;
      bins.forEach((bin, index) => {
        const x = margin.left + index * band;
        const columnX = x + (band - columnWidth) / 2;
        const columnHeight = (bin.count / top) * plotHeight;
        const hit = svgEl('rect', { class: 'hit', x, y: margin.top, width: band, height: plotHeight }, svg);
        if (columnHeight > 0) {
          const radius = Math.min(4, columnHeight, columnWidth / 2);
          const baseY = margin.top + plotHeight;
          const topY = baseY - columnHeight;
          svgEl('path', {
            class: 'column', fill: binFill(bin),
            d: `M${columnX},${baseY}V${topY + radius}Q${columnX},${topY} ${columnX + radius},${topY}H${columnX + columnWidth - radius}Q${columnX + columnWidth},${topY} ${columnX + columnWidth},${topY + radius}V${baseY}Z`,
          }, svg);
        }
        setTip(hit, {
          value: formatCount(bin.count), label: `Note ${binLabel(bin)}`, color: binFill(bin),
          lines: [`${formatPercent(total ? bin.count / total : null)} des notes comptées`, `${formatCount(bin.passes)} au seuil de réussite ou plus`],
        });
        if (index % labelEvery === 0) svgEl('text', { x: x + band / 2, y: height - 8, 'text-anchor': 'middle' }, svg).textContent = String(bin.grade);
        if (bin === tallest && bin.count > 0) {
          svgEl('text', { class: 'value-label', x: x + band / 2, y: yFor(bin.count) - 6, 'text-anchor': 'middle' }, svg).textContent = formatCount(bin.count);
        }
      });
      const passX = margin.left + (Math.min(PASS_MARK, 20.999) / 21) * plotWidth;
      svgEl('line', { class: 'refline', x1: passX, x2: passX, y1: passLabelY - 9, y2: margin.top + plotHeight }, svg);
      // Near the right edge the label goes to the left of the line so it is not cut off
      const labelOnLeft = passX > width - margin.right - 90;
      const passLabel = svgEl('text', { x: labelOnLeft ? passX - 5 : passX + 5, y: passLabelY, 'text-anchor': labelOnLeft ? 'end' : 'start' }, svg);
      passLabel.textContent = `Seuil de réussite ${formatGrade(PASS_MARK)}`;
      const legend = htmlEl('div', { className: 'legend' }, body);
      for (const [fill, text] of [['var(--fail)', `Moins de ${formatGrade(PASS_MARK)}`], ['var(--pass)', `${formatGrade(PASS_MARK)} ou plus`]]) {
        const item = htmlEl('span', {}, legend);
        htmlEl('span', { className: 'key', style: { background: fill } }, item);
        item.append(text);
      }
    },
  });
}

/* ---------- Sections and subjects ---------- */

// The reference line is the selected metric computed over every filtered result. When the groups split
// the counted items (each grade or candidate in exactly one group), it equals the average of the groups
// weighted by their size, hidden groups included. Not for the median, nor for candidates per subject
// (a candidate takes several subjects).
const WEIGHTED_AVERAGE_LABEL = 'Moyenne pondérée';
const isWeightedAverage = (metricKey, isSection) => metricKey !== 'median' && (isSection || METRICS[metricKey].denominator === 'grades');

function referenceLabel(metricKey, isSection) {
  if (metricKey === 'median') return 'Médiane de toutes les notes';
  return isWeightedAverage(metricKey, isSection) ? WEIGHTED_AVERAGE_LABEL : 'Tous les candidats';
}

function referenceText(metricKey, isSection) {
  if (metricKey === 'median') return 'La ligne de référence est la médiane de toutes les notes, groupes masqués compris.';
  if (!isWeightedAverage(metricKey, isSection)) return 'La ligne de référence est le taux de diplômés de tous les candidats filtrés, chacun compté une fois.';
  return `La ligne de référence est la moyenne des barres pondérée par leur nombre de ${DENOMINATOR_LABELS[METRICS[metricKey].denominator]}, groupes masqués compris.`;
}

function renderGroupPanel(panelId, view, groups, groupName) {
  const metricKey = state.metric;
  const metric = METRICS[metricKey];
  const shown = groups.filter(qualifies).sort((a, b) => b[metricKey] - a[metricKey] || a.key.localeCompare(b.key, 'fr'));
  const hiddenCount = groups.length - shown.length;
  const overall = view.summary[metricKey];
  const scaleMax = metric.kind === 'rate' ? 1 : 20;
  const tickFormat = metric.kind === 'rate' ? formatTickPercent : tick => formatCount(tick);
  const isSection = panelId === 'sections';
  // The selected metric already has its own column right after the name, so its fixed column is left out
  const extraColumns = [
    { label: 'Candidats', format: group => formatCount(group.candidates) },
    { label: 'Notes', format: group => formatCount(group.grades) },
    { metricKey: 'subjectPass', label: 'Taux de réussite des matières', format: group => formatPercent(group.subjectPass) },
    { metricKey: 'mean', label: 'Moyenne', format: group => formatGrade(group.mean) },
    { metricKey: 'median', label: 'Médiane', format: group => formatGrade(group.median) },
    ...(isSection ? [] : [{ label: nearMissLabel(), format: group => formatCount(group.nearMisses) }]),
    { metricKey: 'diplomaRate', label: 'Taux de diplômés', format: group => formatPercent(group.diplomaRate) },
  ].filter(column => column.metricKey !== metricKey);
  renderCard(panelId, {
    // The setting « Comparer les groupes par » picks the measure: the subtitle names it
    subtitle: metric.label,
    info: 'Les absences et les notes de 0 ne sont pas comptées dans les notes. ' +
      (isSection ? '' : 'Un cours technique donné dans plusieurs options est un examen différent dans chacune : il est compté par option. ') +
      referenceText(metricKey, isSection),
    note: hiddenCount ? `${hiddenCount} ${isSection ? plural(hiddenCount, 'option masquée', 'options masquées') : plural(hiddenCount, 'matière masquée', 'matières masquées')} : ` +
      `moins de ${state.minGroup} ${DENOMINATOR_LABELS[metric.denominator]}, ou aucune valeur.` : '',
    empty: shown.length ? null : `Aucune ${groupName} n’atteint la taille minimale de groupe (${state.minGroup}).`,
    table: {
      columns: [{ label: isSection ? 'Option' : 'Matière' }, { label: metric.label, numeric: true },
        ...extraColumns.map(column => ({ label: column.label, numeric: true }))],
      rows: shown.map(group => [group.key, formatMetric(metricKey, group[metricKey]), ...extraColumns.map(column => column.format(group))]),
    },
    chart: body => renderHBars(body, shown.map(group => ({
      label: group.key,
      value: group[metricKey],
      valueText: formatMetric(metricKey, group[metricKey]),
      color: 'var(--series-1)',
      tipLines: summaryTipLines(group, !isSection),
    })), {
      scaleMax, tickFormat,
      reference: { value: overall, label: `${referenceLabel(metricKey, isSection)} : ${formatMetric(metricKey, overall)}` },
    }),
  });
}

function renderHeatmap(view) {
  const metricKey = state.metric;
  const metric = METRICS[metricKey];
  const cells = groupSummaries(view, row => `${row.subject}\u0000${row.section}`).filter(qualifies)
    .map(cell => { const [subject, section] = cell.key.split('\u0000'); return { ...cell, subject, section }; });
  const sectionsBySubject = new Map();
  for (const cell of cells) sectionsBySubject.set(cell.subject, (sectionsBySubject.get(cell.subject) || 0) + 1);
  const sharedCells = cells.filter(cell => sectionsBySubject.get(cell.subject) >= 2);
  const subjectOrder = dataset.subjects.map(item => item.value).filter(subject => sharedCells.some(cell => cell.subject === subject));
  const sectionOrder = dataset.sections.map(item => item.value).filter(section => sharedCells.some(cell => cell.section === section));
  const cellMap = new Map(sharedCells.map(cell => [`${cell.subject}\u0000${cell.section}`, cell]));

  const colorFor = value => {
    if (metric.kind === 'grade') {
      const mid = cssVar('--div-mid');
      if (value >= PASS_MARK) return mixColors(mid, cssVar('--div-pos'), (value - PASS_MARK) / (20 - PASS_MARK));
      return mixColors(mid, cssVar('--div-neg'), (PASS_MARK - value) / PASS_MARK);
    }
    return mixColors(cssVar('--seq-lo'), cssVar('--seq-hi'), value);
  };

  renderCard('heatmap', {
    subtitle: metric.label,
    empty: sharedCells.length ? null : 'Aucune matière n’atteint la taille minimale de groupe dans deux options ou plus. Diminuez la taille minimale ou élargissez les filtres.',
    table: {
      columns: [{ label: 'Matière' }, { label: 'Option' }, { label: metric.label, numeric: true }, { label: 'Candidats', numeric: true }, { label: 'Notes', numeric: true }],
      rows: subjectOrder.flatMap(subject => sectionOrder.filter(section => cellMap.has(`${subject}\u0000${section}`)).map(section => {
        const cell = cellMap.get(`${subject}\u0000${section}`);
        return [subject, section, formatMetric(metricKey, cell[metricKey]), formatCount(cell.candidates), formatCount(cell.grades)];
      })),
    },
    chart: body => {
      const scroll = htmlEl('div', { className: 'heat-scroll' }, body);
      markScrollMore(scroll);
      const table = htmlEl('table', { className: 'heat' }, scroll);
      const headRow = htmlEl('tr', {}, htmlEl('thead', {}, table));
      htmlEl('th', {}, headRow);
      for (const section of sectionOrder) htmlEl('div', { text: section, attrs: { title: section } }, htmlEl('th', { attrs: { scope: 'col' } }, headRow));
      const tableBody = htmlEl('tbody', {}, table);
      for (const subject of subjectOrder) {
        const row = htmlEl('tr', {}, tableBody);
        htmlEl('th', { text: subject, attrs: { scope: 'row', title: subject } }, row);
        for (const section of sectionOrder) {
          const cell = cellMap.get(`${subject}\u0000${section}`);
          if (!cell) { htmlEl('td', { className: 'empty' }, row); continue; }
          const fill = colorFor(cell[metricKey]);
          const element = htmlEl('td', { className: 'cell', style: { background: fill } }, row);
          setTip(element, { value: formatMetric(metricKey, cell[metricKey]), label: `${subject} · ${section}`, lines: summaryTipLines(cell), color: fill });
        }
      }
      const legend = htmlEl('div', { className: 'scale-legend' }, body);
      if (metric.kind === 'grade') {
        htmlEl('span', { text: '0' }, legend);
        htmlEl('span', { className: 'scale-bar', style: { background: `linear-gradient(to right, ${cssVar('--div-neg')}, ${cssVar('--div-mid')} ${(PASS_MARK / 20) * 100}%, ${cssVar('--div-pos')})` } }, legend);
        htmlEl('span', { text: `20 · milieu de l’échelle = seuil de réussite (${formatGrade(PASS_MARK)})` }, legend);
      } else {
        htmlEl('span', { text: '0' }, legend);
        htmlEl('span', { className: 'scale-bar', style: { background: `linear-gradient(to right, ${cssVar('--seq-lo')}, ${cssVar('--seq-hi')})` } }, legend);
        htmlEl('span', { text: formatTickPercent(1) }, legend);
      }
      const emptyKey = htmlEl('span', {}, legend);
      htmlEl('span', { className: 'key', style: { background: 'var(--empty-cell)', display: 'inline-block', width: '10px', height: '10px', 'border-radius': '3px', 'margin-right': '6px' } }, emptyKey);
      emptyKey.append('pas de données ou sous la taille minimale de groupe');
    },
  });
}

/* ---------- Absences per exam ---------- */

// Per exam of this session: the candidates registered (sat or « Ne présente pas ») and how many of them are absent or have a 0
function renderAbsences(view) {
  const registeredRows = view.scopedRows.filter(isRegistered);
  const keyOf = subjectGroupKey(registeredRows);
  const groups = new Map();
  for (const row of registeredRows) {
    const key = keyOf(row);
    if (!groups.has(key)) groups.set(key, { key, registered: 0, absent: 0 });
    const group = groups.get(key);
    group.registered++;
    if (row.absentOrZero) group.absent++;
  }
  const allGroups = [...groups.values()].map(group => ({ ...group, share: group.absent / group.registered }));
  const shown = allGroups.filter(group => group.registered >= state.minGroup)
    .sort((a, b) => b.share - a.share || b.absent - a.absent || a.key.localeCompare(b.key, 'fr'));
  const hiddenCount = allGroups.length - shown.length;
  const totalAbsent = registeredRows.filter(row => row.absentOrZero).length;
  const overallShare = registeredRows.length ? totalAbsent / registeredRows.length : null;
  const valueText = group => `${formatPercent(group.share)} (${formatCount(group.absent)})`;
  renderCard('absences', {
    subtitle: 'Part des inscrits absents ou avec un 0.',
    info: `${ABSENCE_RULE_TEXT} Un cours technique donné dans plusieurs options est compté par option. Les examens dispensés ne sont pas comptés. Ce panneau ne dépend pas des types d’inscription comptés. ` +
      'La ligne de référence est la moyenne des barres pondérée par leur nombre d’inscrits, examens masqués compris.',
    note: hiddenCount ? `${hiddenCount} ${plural(hiddenCount, 'examen masqué', 'examens masqués')} : moins de ${state.minGroup} inscrits.` : '',
    empty: shown.length ? null : `Aucun examen n’a ${state.minGroup} inscrits ou plus avec ces filtres.`,
    table: {
      columns: [{ label: 'Examen' }, { label: 'Inscrits', numeric: true }, { label: 'Absents ou 0', numeric: true }, { label: 'Proportion', numeric: true }],
      rows: shown.map(group => [group.key, formatCount(group.registered), formatCount(group.absent), formatPercent(group.share)]),
    },
    chart: body => renderHBars(body, shown.map(group => ({
      label: group.key,
      value: group.share,
      valueText: valueText(group),
      color: 'var(--absent)',
      tipLines: [`${formatCount(group.absent)} sur ${formatCount(group.registered)} inscrits`],
    })), {
      scaleMax: 1, tickFormat: formatTickPercent,
      reference: { value: overallShare, label: `${WEIGHTED_AVERAGE_LABEL} : ${formatPercent(overallShare)}` },
    }),
  });
}

/* ---------- Subjects that block the diploma ---------- */

// Per subject: how many adjourned candidates have not passed it (absent, a 0, or under the jury's pass mark; an exemption counts as passed)
function renderBlocking(view) {
  const failedMatricules = new Set(view.candidates.filter(candidate => candidate.decision !== PASSED).map(candidate => candidate.matricule));
  const failedRows = view.scopedRows.filter(row => failedMatricules.has(row.matricule));
  const keyOf = subjectGroupKey(failedRows);
  const counts = countBy(failedRows.filter(row => !isAcquired(row)), keyOf);
  const failedCount = failedMatricules.size;
  const items = [...counts.entries()].map(([key, count]) => ({ key, count, share: count / failedCount }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key, 'fr'));
  renderCard('blocking', {
    subtitle: `Parmi les ${formatCount(failedCount)} ${plural(failedCount, 'candidat ajourné', 'candidats ajournés')}, combien n’ont pas réussi chaque matière.`,
    info: `Une matière n’est pas réussie quand le candidat est absent, a obtenu 0, ou moins de ${PASS_MARK}/20. ` +
      'Une dispense compte comme réussie. Ce panneau ne dépend pas des types d’inscription comptés.',
    empty: items.length ? null : 'Aucun candidat ajourné ne correspond à ces filtres.',
    table: {
      columns: [{ label: 'Matière' }, { label: 'Ajournés qui ne l’ont pas réussie', numeric: true }, { label: 'Proportion des ajournés', numeric: true }],
      rows: items.map(item => [item.key, formatCount(item.count), formatPercent(item.share)]),
    },
    chart: body => renderHBars(body, items.map(item => ({
      label: item.key,
      value: item.count,
      valueText: formatCount(item.count),
      color: 'var(--fail)',
      tipLines: [`${formatPercent(item.share)} des candidats ajournés`],
    })), { tickFormat: tick => formatCount(tick), integerTicks: true }),
  });
}

/* ---------- Option exams ---------- */

// The option exams (trade courses) of the filtered candidates at this session: figures, against the diploma, and
// passed or failed by group (registered for every option exam, or exempted from some)
function renderOption(view) {
  const statuses = view.candidates.map(candidate => ({ candidate, status: optionStatus(candidate) }));
  const withOption = statuses.filter(item => item.status);
  // Exempted from every option exam: nothing sat this session
  const leftOut = statuses.filter(item => !item.status && item.candidate.rows.some(row => !row.general)).length;
  const missedCount = withOption.filter(item => item.status.missed).length;
  const passedCount = withOption.filter(item => item.status.passed).length;
  const figures = [
    { label: 'Inscrits à au moins une épreuve', value: withOption.length },
    { label: 'Absents ou 0 à au moins une épreuve', value: missedCount },
    { label: 'Présents à toutes leurs épreuves', value: withOption.length - missedCount },
    { label: 'Toutes leurs épreuves réussies', value: passedCount },
  ];
  const countWhere = (optionPassed, diploma) => withOption.filter(item =>
    item.status.passed === optionPassed && (item.candidate.decision === PASSED) === diploma).length;
  const cross = [
    { label: 'Option réussie', cells: [countWhere(true, true), countWhere(true, false)] },
    { label: 'Option non réussie', cells: [countWhere(false, true), countWhere(false, false)] },
  ];
  const groups = [
    { label: 'Toutes les épreuves présentées', members: withOption.filter(item => item.status.allRegistered) },
    { label: 'Avec des dispenses, pour les épreuves présentées', members: withOption.filter(item => !item.status.allRegistered) },
  ].map(group => {
    const passed = group.members.filter(item => item.status.passed).length;
    const missed = group.members.filter(item => !item.status.passed && item.status.missed).length;
    const failed = group.members.length - passed;
    return { ...group, size: group.members.length, passed, failed, missed };
  });
  // A group under 10 candidates shows counts only: its shares would mean little
  const groupValueText = group => count => group.size < 10 ? formatCount(count) : `${formatCount(count)} (${formatTickPercent(count / group.size)})`;
  const leftOutLine = leftOut
    ? `${formatCount(leftOut)} ${plural(leftOut, 'candidat dispensé', 'candidats dispensés')} de toutes les épreuves d’option ${plural(leftOut, 'n’est pas compté', 'ne sont pas comptés')}.`
    : '';
  renderCard('option', {
    info: 'Les épreuves d’option sont les cours du métier, pas les cours généraux ; une épreuve fusionnée compte pour une. ' +
      `Une épreuve est réussie avec ${PASS_MARK}/20 ou plus ; une absence ou un 0 compte comme ratée. ` +
      'Ce panneau ne dépend ni des filtres de matières ni des types d’inscription comptés.',
    empty: withOption.length ? null : 'Aucun candidat filtré n’est inscrit à une épreuve d’option à cette session.',
    table: {
      columns: [{ label: 'Indicateur' }, { label: 'Candidats', numeric: true }],
      rows: [
        ...figures.map(item => [item.label, formatCount(item.value)]),
        ...cross.flatMap(row => [[`${row.label}, diplôme obtenu`, formatCount(row.cells[0])], [`${row.label}, diplôme non obtenu`, formatCount(row.cells[1])]]),
        ...groups.flatMap(group => [
          [`${group.label} : toutes réussies`, formatCount(group.passed)],
          [`${group.label} : au moins une ratée`, formatCount(group.failed)],
          [`${group.label} : dont épreuve manquée`, formatCount(group.missed)],
        ]),
      ],
    },
    chart: body => {
      const figuresSection = htmlEl('section', { className: 'panel-section' }, body);
      htmlEl('h3', { text: 'Inscrits, présents et réussites' }, figuresSection);
      renderHBars(figuresSection, figures.map(item => ({
        label: item.label, value: item.value, valueText: formatCount(item.value), color: 'var(--series-1)',
        tipLines: [`${formatPercent(item.value / withOption.length)} des inscrits`],
      })), { tickFormat: tick => formatCount(tick), integerTicks: true });

      const crossSection = htmlEl('section', { className: 'panel-section' }, body);
      htmlEl('h3', { text: 'Option et diplôme' }, crossSection);
      const scroll = htmlEl('div', { className: 'table-scroll' }, crossSection);
      const table = htmlEl('table', { className: 'data cross' }, scroll);
      const headRow = htmlEl('tr', {}, htmlEl('thead', {}, table));
      htmlEl('td', {}, headRow);
      for (const label of ['Diplôme obtenu', 'Diplôme non obtenu']) htmlEl('th', { className: 'num', text: label, attrs: { scope: 'col' } }, headRow);
      const tableBody = htmlEl('tbody', {}, table);
      for (const row of cross) {
        const line = htmlEl('tr', {}, tableBody);
        htmlEl('th', { text: row.label, attrs: { scope: 'row' } }, line);
        for (const count of row.cells) htmlEl('td', { className: 'num', text: formatCount(count) }, line);
      }

      const groupSection = htmlEl('section', { className: 'panel-section' }, body);
      htmlEl('h3', { text: 'Option réussie à cette session' }, groupSection);
      for (const group of groups) {
        if (!group.size) {
          htmlEl('p', { className: 'card-note', text: `Aucun candidat dans le groupe « ${group.label} ».` }, groupSection);
          continue;
        }
        renderStackedBar(groupSection, {
          title: `${group.label} (n = ${formatCount(group.size)})`,
          valueText: groupValueText(group),
          parts: [
            { label: 'Toutes réussies', count: group.passed, fill: 'var(--pass)' },
            { label: 'Au moins une ratée', tipLabel: 'Au moins une ratée, sans épreuve manquée', count: group.failed - group.missed, legendCount: group.failed, fill: 'var(--fail)' },
            { label: 'dont épreuve manquée', count: group.missed, fill: 'var(--not-present)' },
          ],
        });
      }
      if (leftOutLine) htmlEl('p', { className: 'card-note', text: leftOutLine }, groupSection);
    },
  });
}

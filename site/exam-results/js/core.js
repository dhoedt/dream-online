'use strict';
/* Exam results explorer, loaded first: constants, state, helpers, the data, the filters and the URL hash.
   The other scripts (charts.js, student.js, panels.js, main.js) use these globals. */

/* ---------- Constants ---------- */

// One data file per session, data/<id>.json next to this page, written by data/exam-results/scripts/prepare.py.
// Newest first: the first is the default.
const SESSIONS = [
  { id: '2026-2027-1', label: '2026-2027/1' },
  { id: '2025-2026-2', label: '2025-2026/2' },
  { id: '2025-2026-1', label: '2025-2026/1' },
  { id: '2024-2025-2', label: '2024-2025/2' },
  { id: '2023-2024-2', label: '2023-2024/2' },
];
const requestedSession = new URLSearchParams(location.hash.slice(1)).get('session');
const currentSession = SESSIONS.find(session => session.id === requestedSession) || SESSIONS[0];
const dataUrl = session => `data/${session.id}.json`;
// Sections this explorer focuses on: listed first in the section filter
const FOCUS_SECTIONS = ['Assistant en maintenance PC-réseaux', 'Cuisinier de collectivité'];
const PASSED = 'Réussite';
const NOT_PRESENT = 'Ne présente pas';
// The jury's pass mark, out of 20: every figure of the page uses it
const PASS_MARK = 10;
// Near misses: grades from this many points under the pass mark up to just under it
const NEAR_MISS_RANGE = 2;
const MATRICULE_LENGTH = 13;
// Sections offered in the student view, in this order: key used in the URL (#section=...) and short name on the buttons
const LANDING_SECTIONS = [
  { name: 'Cuisinier de collectivité', key: 'cuisine', short: 'Cuisine' },
  { name: 'Assistant en maintenance PC-réseaux', key: 'ampcr', short: 'AMPCR' },
];
// Above this number of sections the pill switch of the student view no longer fits the header row
const MAX_PILL_SECTIONS = 3;
const HEADING_CORRECTION_DISCLAIMER = 'Correction faite par cette page d’après les cours des candidats ; elle n’est pas confirmée par la Direction des jurys.';
// Matricule typed before switching session, put back in the field after the page reloads
const CARRIED_MATRICULE_KEY = 'explorer-carried-matricule';
const SAT_TYPES = ['Inscrit', 'Inscrit oral', 'Inscrit écrit'];
const TYPE_ORDER = ['Inscrit', 'Inscrit oral', 'Inscrit écrit', 'Dispensé', 'Dispensé HJ', 'Ne présente pas'];

// The absence rule, as the page explains it (the same rule as prepare.py and stats.py)
const ABSENCE_RULE_TEXT = 'Un candidat est « absent à au moins un examen » quand il a un « Ne présente pas », ou un 0 à un examen présenté à cette session : ' +
  'la plupart des absences sont encodées comme un 0. Chaque note de 0 compte donc comme une absence, si bien que ce chiffre peut dépasser ' +
  'de quelques candidats celui de la notification officielle. Une dispense ne compte jamais comme une absence.';

const PANELS = [
  { id: 'overview', label: 'Vue d’ensemble', title: 'Vue d’ensemble', icon: 'dashboard' },
  { id: 'timeline', label: 'Évolution', title: 'D’une session à l’autre', icon: 'trend' },
  { id: 'histogram', label: 'Répartition des notes', title: 'Répartition des notes', icon: 'chart' },
  { id: 'sections', label: 'Options', title: 'Options', icon: 'layers' },
  { id: 'subjects', label: 'Matières', title: 'Matières', icon: 'book' },
  { id: 'heatmap', label: 'Option × matière', title: 'Matières communes à plusieurs options', icon: 'grid' },
  { id: 'absences', label: 'Absences par examen', title: 'Absents à chaque examen', icon: 'user-x' },
  { id: 'blocking', label: 'Matières bloquantes', title: 'Matières qui bloquent le diplôme', icon: 'ban' },
  { id: 'option', label: 'Épreuves d’option', title: 'Épreuves d’option', icon: 'tag' },
];

// denominator: which count the minimum group size applies to
const METRICS = {
  subjectPass: { label: 'Taux de réussite des matières', kind: 'rate', denominator: 'grades' },
  diplomaRate: { label: 'Taux de diplômés', kind: 'rate', denominator: 'candidates' },
  mean: { label: 'Note moyenne', kind: 'grade', denominator: 'grades' },
  median: { label: 'Note médiane', kind: 'grade', denominator: 'grades' },
};
const DENOMINATOR_LABELS = { grades: 'notes', generalGrades: 'notes de cours généraux', tradeGrades: 'notes d’épreuves d’option', candidates: 'candidats', satEveryExamCount: 'candidats présents à tous les examens' };
// The short unit of each denominator, singular and plural, for a group size such as « 412 notes »
const DENOMINATOR_UNITS = {
  grades: ['note', 'notes'], generalGrades: ['note', 'notes'], tradeGrades: ['note', 'notes'],
  candidates: ['candidat', 'candidats'], satEveryExamCount: ['présent à tous les examens', 'présents à tous les examens'],
};

// Measures the timeline can plot, all rates so that several share one axis; denominator: which count the minimum
// group size applies to; footnote: what the asterisk of the label means, shown under the chart (as on the student view).
// Each measure keeps the colour of its place in this list
const TIMELINE_MEASURES = {
  satEveryExamDiplomaRate: { label: 'Taux de diplômés*', kind: 'rate', denominator: 'satEveryExamCount',
    footnote: 'Seuls les candidats présents à tous les examens sont comptés.' },
  absentOrZeroShare: { label: 'Absents à au moins un examen', kind: 'rate', denominator: 'candidates' },
  // Trade and general courses apart: blended, their pass rate follows the diploma rate and hides which of them moved
  tradeSubjectPass: { label: 'Épreuves d’option réussies', kind: 'rate', denominator: 'tradeGrades' },
  generalSubjectPass: { label: 'Cours généraux réussis', kind: 'rate', denominator: 'generalGrades' },
};
// The timeline's breakdowns other than 'none', with their value in the URL hash (`split`)
const TIMELINE_BREAKDOWN_KEYS = { sections: 'sections', generalCourses: 'courses', tradeCourses: 'exams' };
// One line per section or general course: categorical slots in their fixed order, so at most this many lines
const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', 'var(--series-5)', 'var(--series-6)', 'var(--series-7)', 'var(--series-8)'];

// The attendance filter: every candidate, those present at every exam, those absent from at least one (or with a 0)
const ATTENDANCE_LABELS = {
  all: 'Tous les candidats',
  satEveryExam: 'Présents à tous les examens',
  absentOrZero: 'Absents à au moins un examen',
};

// Settings beyond the main filters (sections, subjects, decision, attendance)
const ADVANCED_SETTINGS = ['showGeneral', 'types', 'metric', 'minGroup'];
// Header button: label and hint for the view it switches to
const VIEW_BUTTON = {
  student: { text: 'Vue détaillée', hint: 'Afficher tous les filtres et graphiques.' },
  advanced: { text: 'Vue simple', hint: 'Revenir aux chiffres de votre option et à votre résultat par matricule.' },
};

/* ---------- State ---------- */

let dataset = null;
// Every session's dataset by session label, for the timeline: null when its file could not be read
const sessionDatasets = new Map();
let otherSessionsLoading = false;
let loadedSessionLabel = null;   // label of the session shown, e.g. "2026-2027/1"

// Equality of two selections, where null means everything
function sameSelection(first, second) {
  if (!first || !second) return first === second;
  return first.size === second.size && [...first].every(value => second.has(value));
}

// The detailed view opens with the overview only; the other panels are shown from the panel bar
function defaultHiddenPanels() {
  return new Set(PANELS.map(panel => panel.id).filter(panelId => panelId !== 'overview'));
}

function defaultState() {
  return {
    sections: null,          // null = all
    subjects: null,          // null = all
    decision: 'all',
    attendance: 'all',          // ATTENDANCE_LABELS keys
    types: new Set(SAT_TYPES),
    minGroup: 5,
    showGeneral: true,          // general courses
    metric: 'subjectPass',
    timelineMeasures: new Set(['satEveryExamDiplomaRate']),   // TIMELINE_MEASURES keys, one at least
    timelineBreakdown: 'none',  // timeline: 'none', 'sections' (one line per section) or 'generalCourses' (per general course)
    hiddenPanels: defaultHiddenPanels(),
    tableViews: new Set(),
  };
}

let state = defaultState();
let viewMode = initialViewMode();   // 'student' (default) or 'advanced'
// Student view: key of the chosen section (LANDING_SECTIONS), and the candidate whose result is shown
const landing = { section: null, candidate: null };
const openInfoPanels = new Set();   // panels whose explanation is unfolded
const multiSelects = {};

// The view named in the URL, else the last one chosen on this browser, else the student view
function initialViewMode() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get('view') === 'advanced') return 'advanced';
  // A link to a section of the student view is meant for the student view
  if (params.has('section')) return 'student';
  try { if (localStorage.getItem('explorer-view') === 'advanced') return 'advanced'; } catch (error) { /* storage unavailable */ }
  return 'student';
}

/* ---------- Small helpers ---------- */

function htmlEl(tag, options = {}, parent) {
  const element = document.createElement(tag);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs || {})) element.setAttribute(name, value);
  for (const [name, value] of Object.entries(options.style || {})) element.style.setProperty(name, value);
  if (parent) parent.appendChild(element);
  return element;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, parent) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  if (parent) parent.appendChild(element);
  return element;
}

// An icon from the sprite at the top of the body (decorative: the text next to it or an aria-label carries the meaning)
function icon(name, className = 'icon', parent) {
  const element = svgEl('svg', { class: className, 'aria-hidden': 'true', focusable: 'false' }, parent);
  svgEl('use', { href: `#i-${name}` }, element);
  return element;
}

// French number formats: "2 382", "13,9 %", "12,5"
const numberFormat = new Intl.NumberFormat('fr');
const oneDecimalFormat = new Intl.NumberFormat('fr', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const gradeFormat = new Intl.NumberFormat('fr', { maximumFractionDigits: 2 });
const twoDecimalFormat = new Intl.NumberFormat('fr', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const meanFormat = new Intl.NumberFormat('fr', { maximumFractionDigits: 1 });
const formatCount = value => numberFormat.format(value);
const formatPercent = value => value === null ? '–' : `${oneDecimalFormat.format(value * 100)}\u00a0%`;
const formatTickPercent = value => `${Math.round(value * 100)}\u00a0%`;
const formatGrade = value => value === null ? '–' : gradeFormat.format(value);
// kind: 'rate', 'grade' or 'count' (see METRICS and TIMELINE_MEASURES)
function formatByKind(kind, value) {
  if (value === null || value === undefined) return '–';
  if (kind === 'rate') return formatPercent(value);
  if (kind === 'grade') return twoDecimalFormat.format(value);
  return formatCount(value);
}
const formatMetric = (metricKey, value) => formatByKind(METRICS[metricKey].kind, value);
// French plural: 0 and 1 take the singular
const plural = (count, singular, pluralForm) => Math.abs(count) < 2 ? singular : pluralForm;
// "2026-2027/1" as shown to users: "2026-2027 · cycle 1"
function sessionName(label) {
  const match = label.match(/^(\d{4}-\d{4})\/([12])$/);
  return match ? `${match[1]} · cycle ${match[2]}` : label;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function niceTicks(maxValue, targetCount = 4, integerOnly = false) {
  if (!(maxValue > 0)) return [0, 1];
  const rawStep = maxValue / targetCount;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  let step = [1, 2, 2.5, 5, 10].map(multiplier => multiplier * magnitude).find(candidate => candidate >= rawStep);
  if (integerOnly) step = Math.max(1, Math.round(step));
  const top = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let tick = 0; tick <= top + step / 1000; tick += step) ticks.push(Math.round(tick * 1000) / 1000);
  return ticks;
}

const measureCanvas = document.createElement('canvas').getContext('2d');
function textWidth(text, font = '14px system-ui, -apple-system, "Segoe UI", sans-serif') {
  measureCanvas.font = font;
  return measureCanvas.measureText(text).width;
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map(offset => parseInt(value.slice(offset, offset + 2), 16));
}
function mixColors(fromHex, toHex, amount) {
  const from = hexToRgb(fromHex);
  const to = hexToRgb(toHex);
  const mixed = from.map((channel, index) => Math.round(channel + (to[index] - channel) * Math.max(0, Math.min(1, amount))));
  return `rgb(${mixed.join(',')})`;
}

// Lower case without accents, so "francais" matches "Français"
function foldText(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function debounce(callback, delay) {
  let timer = null;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => callback(...args), delay); };
}

function countBy(items, keyFn) {
  const counts = new Map();
  for (const item of items) counts.set(keyFn(item), (counts.get(keyFn(item)) || 0) + 1);
  return counts;
}

/* ---------- Tooltip (enhances, never gates: every value is also in the table views) ---------- */

const tooltip = document.getElementById('tooltip');
const tipData = new WeakMap();

// tip: { value, label?, color?, lines?, rows?, hoverOnly? }; rows: one per line of a chart, { name, value, detail?, color?, dashed? },
// shown as a table under the label; hoverOnly: not shown on a touch screen, where the chart shows the same values
function setTip(element, tip) {
  tipData.set(element, tip);
  element.setAttribute('data-tip', '');
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '0');
  const rowTexts = (tip.rows || []).map(row => [`${row.name} : ${row.value}`, row.detail].filter(Boolean).join(' '));
  element.setAttribute('aria-label', [tip.value, tip.label, ...rowTexts, ...(tip.lines || [])].filter(Boolean).join(', '));
}

function showTip(element, x, y) {
  const tip = tipData.get(element);
  if (!tip) return;
  tooltip.replaceChildren();
  const valueRow = htmlEl('div', { className: 'tip-value' }, tooltip);
  if (tip.color) htmlEl('span', { className: 'tip-key', style: { 'border-color': tip.color } }, valueRow);
  htmlEl('span', { text: tip.value }, valueRow);
  if (tip.label) htmlEl('div', { className: 'tip-label', text: tip.label }, tooltip);
  tooltip.classList.toggle('tip-wide', Boolean(tip.rows));
  if (tip.rows) {
    const table = htmlEl('div', { className: 'tip-rows' }, tooltip);
    for (const row of tip.rows) {
      // A dashed row (a chart's reference line) is set apart from the rows above it
      const extra = row.dashed ? ' tip-reference' : '';
      htmlEl('span', { className: `tip-key${extra}`, style: row.color ? { 'border-color': row.color } : {} }, table);
      htmlEl('span', { className: `tip-name${extra}`, text: row.name }, table);
      htmlEl('span', { className: `tip-number${extra}`, text: row.value }, table);
      htmlEl('span', { className: `tip-detail${extra}`, text: row.detail || '' }, table);
    }
  }
  for (const line of tip.lines || []) htmlEl('div', { className: 'tip-line', text: line }, tooltip);
  // Measured at the top left corner, at its natural width: left where it was, near an edge, it would shrink to fit
  tooltip.style.left = '0px';
  tooltip.style.top = '0px';
  tooltip.hidden = false;
  const box = tooltip.getBoundingClientRect();
  // Right of the pointer, or left of it when it does not fit, so it never covers the point hovered
  const left = x + 14 + box.width <= window.innerWidth - 8 ? x + 14 : x - 14 - box.width;
  const top = y + 14 + box.height > window.innerHeight ? y - box.height - 10 : y + 14;
  tooltip.style.left = `${Math.max(8, left)}px`;
  tooltip.style.top = `${Math.max(8, top)}px`;
}
function hideTip() { tooltip.hidden = true; }

document.addEventListener('pointermove', event => {
  const target = event.target.closest ? event.target.closest('[data-tip]') : null;
  if (target && !(event.pointerType === 'touch' && tipData.get(target)?.hoverOnly)) showTip(target, event.clientX, event.clientY);
  else hideTip();
});
document.addEventListener('focusin', event => {
  const target = event.target.closest ? event.target.closest('[data-tip]') : null;
  if (!target) return;
  const rect = target.getBoundingClientRect();
  showTip(target, rect.left + Math.min(rect.width / 2, 120), rect.top);
});
document.addEventListener('focusout', hideTip);
window.addEventListener('scroll', hideTip, { passive: true });

/* ---------- Data ---------- */

// One session's file (prepare.py), already cleaned and merged, turned into candidates and their exam rows.
// A row: subject, type, grade (null: none), cycle, absentOrZero, general course or not, and the parts of a merged exam.
function buildDataset(data) {
  const generalSubjects = new Set(data.generalSubjects.map(index => data.subjects[index]));
  const rows = [];
  const candidates = data.candidates.map(([matricule, sectionIndex, decisionIndex, encodedRows]) => {
    const section = data.sections[sectionIndex];
    const candidate = { matricule, section, decision: data.decisions[decisionIndex] };
    candidate.rows = encodedRows.map(([subjectIndex, typeIndex, note, cycle, absentOrZero, parts]) => {
      const subject = data.subjects[subjectIndex];
      return {
        matricule, section, subject, type: data.types[typeIndex], note, cycle,
        absentOrZero: absentOrZero === 1,
        general: generalSubjects.has(subject),
        parts: parts ? parts.map(([partIndex, partNote]) => ({ subject: data.subjects[partIndex], note: partNote })) : null,
      };
    });
    // Absent from at least one exam, or a 0 on one
    candidate.absentOrZero = candidate.rows.some(row => row.absentOrZero);
    rows.push(...candidate.rows);
    return candidate;
  });
  const sortedCounts = counts => [...counts.entries()].map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fr'));
  const typeCounts = countBy(rows, row => row.type);
  const types = [...typeCounts.keys()]
    .sort((a, b) => (TYPE_ORDER.indexOf(a) + 1 || 99) - (TYPE_ORDER.indexOf(b) + 1 || 99))
    .map(value => ({ value, count: typeCounts.get(value) }));
  return {
    session: data.session,
    rows,
    candidates,
    candidateMap: new Map(candidates.map(candidate => [candidate.matricule, candidate])),
    sections: sortedCounts(countBy(candidates, candidate => candidate.section)),
    subjects: sortedCounts(countBy(rows, row => row.subject)),
    generalSubjects,
    decisions: sortedCounts(countBy(candidates, candidate => candidate.decision)),
    types,
    sortedCounts,
    // The student view's figures per section, computed by prepare.py
    sectionFigures: data.sectionFigures,
    // Section headings misprinted in this session's notification, already corrected in the data
    headingCorrections: data.headingCorrections,
  };
}

// The page names a heading as printed, so a student who knows only the official PDF recognises their section
function headingCorrectionNote(section) {
  const correction = dataset.headingCorrections.find(item => item.section === section);
  return correction ? `intitulée par erreur « ${correction.printed} » dans la notification officielle` : '';
}

/* ---------- Filtering ---------- */

const isRegistered = row => SAT_TYPES.includes(row.type) || row.type === NOT_PRESENT;
// Passed this session at the jury's pass mark, or exempted (an exemption « Dispensé HJ » has no grade)
const isAcquired = row => row.type.startsWith('Dispensé') || (!row.absentOrZero && row.note !== null && row.note >= PASS_MARK);

function summarize(gradedRows, candidateList) {
  const grades = gradedRows.map(row => row.note);
  const passes = grades.filter(grade => grade >= PASS_MARK).length;
  const nearMisses = grades.filter(grade => grade >= PASS_MARK - NEAR_MISS_RANGE && grade < PASS_MARK).length;
  const passedCandidates = candidateList.filter(candidate => candidate.decision === PASSED).length;
  return {
    candidates: candidateList.length,
    passedCandidates,
    grades: grades.length,
    passes,
    nearMisses,
    diplomaRate: candidateList.length ? passedCandidates / candidateList.length : null,
    subjectPass: grades.length ? passes / grades.length : null,
    mean: grades.length ? grades.reduce((total, grade) => total + grade, 0) / grades.length : null,
    median: median(grades),
  };
}

// Candidates present at every exam (no « Ne présente pas », no 0), how many of them passed, and the others
function attendanceFigures(candidateList) {
  const satEveryExam = candidateList.filter(candidate => !candidate.absentOrZero);
  const satEveryExamPassedCount = satEveryExam.filter(candidate => candidate.decision === PASSED).length;
  const absentOrZeroCount = candidateList.length - satEveryExam.length;
  return {
    satEveryExamCount: satEveryExam.length,
    satEveryExamPassedCount,
    satEveryExamDiplomaRate: satEveryExam.length ? satEveryExamPassedCount / satEveryExam.length : null,
    absentOrZeroCount,
    absentOrZeroShare: candidateList.length ? absentOrZeroCount / candidateList.length : null,
  };
}

function matchesAttendance(candidate) {
  if (state.attendance === 'satEveryExam') return !candidate.absentOrZero;
  if (state.attendance === 'absentOrZero') return candidate.absentOrZero;
  return true;
}

// The current filters applied to one session's data (the loaded session by default)
function computeView(data = dataset) {
  const subjectFilter = state.subjects;
  // Candidates matching every filter except attendance
  const baseCandidates = data.candidates.filter(candidate =>
    (!state.sections || state.sections.has(candidate.section)) &&
    (state.decision === 'all' || candidate.decision === state.decision) &&
    (!subjectFilter || candidate.rows.some(row => subjectFilter.has(row.subject))));
  const candidates = baseCandidates.filter(matchesAttendance);
  // Rows of the selected candidates and subjects, every type
  const scopedRows = candidates.flatMap(candidate => candidate.rows.filter(row =>
    (!subjectFilter || subjectFilter.has(row.subject)) && (state.showGeneral || !row.general)));
  const typedRows = scopedRows.filter(row => state.types.has(row.type));
  // Grade figures leave out the exams absent or zero: a 0 is most often an absence, not a grade
  const graded = typedRows.filter(row => row.note !== null && !row.absentOrZero);
  return {
    candidates, scopedRows, typedRows, graded,
    baseCandidateCount: baseCandidates.length, leftOutForAttendance: baseCandidates.length - candidates.length,
    summary: summarize(graded, candidates),
  };
}

// Groups the counted rows by key; candidates come from the rows unless candidateKey is given.
function groupSummaries(view, rowKey, candidateKey) {
  const groups = new Map();
  const groupFor = key => {
    if (!groups.has(key)) groups.set(key, { graded: [], candidates: new Map() });
    return groups.get(key);
  };
  if (candidateKey) {
    for (const candidate of view.candidates) groupFor(candidateKey(candidate)).candidates.set(candidate.matricule, candidate);
  }
  for (const row of view.typedRows) {
    const group = groupFor(rowKey(row));
    if (!candidateKey) group.candidates.set(row.matricule, dataset.candidateMap.get(row.matricule));
    if (row.note !== null && !row.absentOrZero) group.graded.push(row);
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...summarize(group.graded, [...group.candidates.values()]) }));
}

// A trade course with the same name in several sections ("T.P. et méthodes", "Technologie") is a different exam in each:
// it is grouped per section, with the section in its name. A general course is the same exam everywhere.
function subjectGroupKey(rows) {
  const sectionsBySubject = new Map();
  for (const row of rows) {
    if (!sectionsBySubject.has(row.subject)) sectionsBySubject.set(row.subject, new Set());
    sectionsBySubject.get(row.subject).add(row.section);
  }
  return row => row.general || sectionsBySubject.get(row.subject).size < 2 ? row.subject : `${row.subject} (${row.section})`;
}

function qualifies(summary) {
  return summary[METRICS[state.metric].denominator] >= state.minGroup && summary[state.metric] !== null;
}

// "Notes de 8 à moins de 10" at the default pass mark
function nearMissLabel() {
  return `Notes de ${formatGrade(Math.max(0, PASS_MARK - NEAR_MISS_RANGE))} à moins de ${formatGrade(PASS_MARK)}`;
}

function summaryTipLines(summary, withNearMisses = false) {
  return [
    `${formatCount(summary.candidates)} candidats · taux de diplômés ${formatPercent(summary.diplomaRate)}`,
    `${formatCount(summary.grades)} notes · ${formatPercent(summary.subjectPass)} à ${formatGrade(PASS_MARK)} ou plus`,
    `Moyenne ${formatGrade(summary.mean)} · médiane ${formatGrade(summary.median)}`,
    ...(withNearMisses ? [`${nearMissLabel()} : ${formatCount(summary.nearMisses)}`] : []),
  ];
}

// A candidate's option exams (trade courses, not general ones) at this session, at the jury's pass mark.
// null when the candidate is registered for none of them this session (exempted from all, or none at all).
function optionStatus(candidate) {
  const tradeRows = candidate.rows.filter(row => !row.general);
  const registered = tradeRows.filter(isRegistered);
  if (!registered.length) return null;
  return {
    // Registered for every option exam: no exemption among them
    allRegistered: registered.length === tradeRows.length,
    // A « Ne présente pas » or a 0 on at least one of them: counts as failed
    missed: registered.some(row => row.absentOrZero),
    passed: registered.every(isAcquired),
  };
}

/* ---------- URL hash (shareable filter state) ---------- */

// addHistoryEntry: a step the Back button should undo (choosing a section in the student view)
function writeHash(addHistoryEntry = false) {
  const params = new URLSearchParams();
  const defaults = defaultState();
  if (currentSession !== SESSIONS[0]) params.set('session', currentSession.id);
  if (viewMode === 'advanced') params.set('view', 'advanced');
  if (landing.section) params.set('section', landing.section);
  if (state.sections) params.set('sections', [...state.sections].join('~'));
  if (state.subjects) params.set('subjects', [...state.subjects].join('~'));
  if (state.decision !== 'all') params.set('decision', state.decision);
  if (state.attendance !== 'all') params.set('attendance', state.attendance);
  if ([...state.types].sort().join('~') !== [...defaults.types].sort().join('~')) params.set('types', [...state.types].join('~'));
  if (state.minGroup !== defaults.minGroup) params.set('min', state.minGroup);
  if (!state.showGeneral) params.set('general', 'off');
  if (state.metric !== defaults.metric) params.set('metric', state.metric);
  if (!sameSelection(state.timelineMeasures, defaults.timelineMeasures)) params.set('trend', [...state.timelineMeasures].join('~'));
  if (state.timelineBreakdown !== 'none') params.set('split', TIMELINE_BREAKDOWN_KEYS[state.timelineBreakdown]);
  // The default hides panels, so "no panel hidden" needs its own value
  if (!sameSelection(state.hiddenPanels, defaults.hiddenPanels)) params.set('hide', state.hiddenPanels.size ? [...state.hiddenPanels].join('~') : 'none');
  if (state.tableViews.size) params.set('tables', [...state.tableViews].join('~'));
  const hash = params.toString();
  const url = hash ? `#${hash}` : location.pathname + location.search;
  if (addHistoryEntry) history.pushState(null, '', url); else history.replaceState(null, '', url);
}

// The student view's section named in the URL, if it is offered in this session
function readLandingSection() {
  const key = new URLSearchParams(location.hash.slice(1)).get('section');
  return landingSections().some(section => section.key === key) ? key : null;
}

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  landing.section = readLandingSection();
  // The values of a list parameter that exist in this session; null when the parameter is absent,
  // or when it names only values unknown here (a link made for another session): the default then applies.
  // An empty parameter is an explicit empty selection.
  const known = (key, allowed) => {
    if (!params.has(key)) return null;
    const requested = params.get(key).split('~').filter(Boolean);
    const values = requested.filter(value => allowed.includes(value));
    return requested.length && !values.length ? null : new Set(values);
  };
  const sectionNames = dataset.sections.map(item => item.value);
  const subjectNames = dataset.subjects.map(item => item.value);
  state.sections = known('sections', sectionNames);
  state.subjects = known('subjects', subjectNames);
  const types = known('types', dataset.types.map(item => item.value));
  if (types) state.types = types;
  if (dataset.decisions.some(item => item.value === params.get('decision'))) state.decision = params.get('decision');
  if (Object.hasOwn(ATTENDANCE_LABELS, params.get('attendance') || '')) state.attendance = params.get('attendance');
  const minGroup = Math.round(Number(params.get('min')));
  if (params.has('min') && minGroup >= 1) state.minGroup = minGroup;
  state.showGeneral = params.get('general') !== 'off';
  if (Object.hasOwn(METRICS, params.get('metric') || '')) state.metric = params.get('metric');
  const timelineMeasures = known('trend', Object.keys(TIMELINE_MEASURES));
  if (timelineMeasures && timelineMeasures.size) state.timelineMeasures = timelineMeasures;
  const breakdown = Object.keys(TIMELINE_BREAKDOWN_KEYS).find(mode => TIMELINE_BREAKDOWN_KEYS[mode] === params.get('split'));
  state.timelineBreakdown = breakdown || 'none';
  // « Option » shows one measure: the first one asked for
  if (breakdown === 'sections') state.timelineMeasures = new Set([Object.keys(TIMELINE_MEASURES).find(key => state.timelineMeasures.has(key))]);
  const panelIds = PANELS.map(panel => panel.id);
  // "none" is written by writeHash when every panel is shown
  state.hiddenPanels = params.get('hide') === 'none' ? new Set() : known('hide', panelIds) || defaultHiddenPanels();
  state.tableViews = known('tables', panelIds) || new Set();
}

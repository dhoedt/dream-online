'use strict';
/* Exam results explorer, loaded last: sessions and data loading, the filters of the detailed view, the render loop,
   the theme, and the start of the page. */

/* ---------- Sessions ---------- */

// Header: the session shown, highlighted when it is not the latest one
function showSession(label) {
  const isLatest = label === SESSIONS[0].label;
  document.title = `Résultats du CESS – ${sessionName(label)}`;
  document.getElementById('session-name').textContent = sessionName(label);
  document.getElementById('other-sessions').classList.toggle('older', !isLatest);
  document.getElementById('back-to-latest').hidden = isLatest;
  for (const button of document.querySelectorAll('#session-menu button')) {
    button.setAttribute('aria-current', String(button.dataset.session === SESSIONS.find(session => session.label === label)?.id));
  }
}

// Second line of a session in the menu: when its results came out (cycle 1 in December of the first year, cycle 2 in June)
function sessionNote(session) {
  if (session === SESSIONS[0]) return 'la plus récente';
  const match = session.label.match(/^(\d{4})-(\d{4})\/([12])$/);
  if (!match) return '';
  return match[3] === '1' ? `décembre ${match[1]}` : `juin ${match[2]}`;
}

function buildSessionMenu() {
  const menu = document.getElementById('session-menu');
  for (const session of SESSIONS) {
    const button = htmlEl('button', { attrs: { type: 'button', 'data-session': session.id } }, menu);
    htmlEl('span', { text: sessionName(session.label) }, button);
    htmlEl('span', { className: 'secondary small', text: sessionNote(session) }, button);
    button.addEventListener('click', () => pickSession(session.id));
  }
  document.getElementById('back-to-latest').addEventListener('click', () => pickSession(SESSIONS[0].id));
  showSession(currentSession.label);
}

// Reload with the other session's file; filters that do not exist there are dropped by readHash
function pickSession(sessionId) {
  const menu = document.getElementById('other-sessions');
  menu.open = false;
  menu.querySelector('summary').focus();
  if (sessionId === currentSession.id && loadedSessionLabel === currentSession.label) return;
  // A result belongs to one session: it is not shown again, but its matricule stays in the field
  if (landing.candidate) {
    try { sessionStorage.setItem(CARRIED_MATRICULE_KEY, landing.candidate.matricule); } catch (error) { /* storage unavailable */ }
  }
  const params = new URLSearchParams(location.hash.slice(1));
  params.set('session', sessionId);
  history.replaceState(null, '', `#${params}`);
  location.reload();
}

// Session menu: closes on outside click and Escape, arrow keys move between sessions
const sessionMenu = document.getElementById('other-sessions');
const sessionMenuButtons = () => [...document.querySelectorAll('#session-menu button')];
sessionMenu.addEventListener('toggle', () => {
  if (!sessionMenu.open) return;
  const buttons = sessionMenuButtons();
  (buttons.find(button => button.getAttribute('aria-current') === 'true') || buttons[0]).focus();
});
sessionMenu.addEventListener('keydown', event => {
  if (!sessionMenu.open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    sessionMenu.open = false;
    sessionMenu.querySelector('summary').focus();
    return;
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const buttons = sessionMenuButtons();
  const index = buttons.indexOf(document.activeElement);
  buttons[(index + step + buttons.length) % buttons.length].focus();
});
document.addEventListener('click', event => {
  if (sessionMenu.open && !sessionMenu.contains(event.target)) sessionMenu.open = false;
});

/* ---------- Data loading ---------- */

async function fetchSession(session) {
  const response = await fetch(dataUrl(session), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return buildDataset(await response.json());
}

async function loadData() {
  try {
    startExplorer(await fetchSession(currentSession));
  } catch (error) {
    const loader = document.getElementById('loader');
    loader.replaceChildren();
    htmlEl('p', { text: `Les résultats n’ont pas pu être chargés (${error.message}). Rechargez la page.` }, loader);
    document.getElementById('data-status').textContent = 'Aucune donnée chargée.';
  }
}

function startExplorer(loaded) {
  dataset = loaded;
  loadedSessionLabel = loaded.session;
  sessionDatasets.set(loaded.session, loaded);
  showSession(loaded.session);
  document.getElementById('data-status').textContent =
    `${formatCount(dataset.candidates.length)} candidats · ${dataset.sections.length} options · ${dataset.subjects.length} matières`;
  document.getElementById('loader').remove();
  readHash();
  applyViewMode();
  buildLanding();
  buildFilters();
  buildCards();
  renderAll();
  loadOtherSessions();
}

// The timeline, the student view's trend and the matricule search need every session: read the other files once the
// loaded session is on screen
async function loadOtherSessions() {
  otherSessionsLoading = true;
  await Promise.all(SESSIONS.filter(session => session.label !== loadedSessionLabel).map(async session => {
    try {
      sessionDatasets.set(session.label, await fetchSession(session));
    } catch (error) {
      sessionDatasets.set(session.label, null);
    }
  }));
  otherSessionsLoading = false;
  renderAll();
}

/* ---------- Filters UI ---------- */

// Subjects taken in the selected sections, with their row counts there
function availableSubjects() {
  const rows = dataset.rows.filter(row =>
    (!state.sections || state.sections.has(row.section)) && (state.showGeneral || !row.general));
  return dataset.sortedCounts(countBy(rows, row => row.subject));
}

let subjectOptionsKey = '';
function refreshSubjectOptions() {
  const options = availableSubjects();
  const key = options.map(option => `${option.value}:${option.count}`).join('|');
  if (state.subjects) {
    // Drop selected subjects that are no longer offered; an empty selection falls back to all
    const offered = new Set(options.map(option => option.value));
    const kept = [...state.subjects].filter(subject => offered.has(subject));
    const removedSome = kept.length < state.subjects.size;
    if (removedSome) state.subjects = kept.length && kept.length < options.length ? new Set(kept) : null;
  }
  if (key === subjectOptionsKey) return;
  subjectOptionsKey = key;
  multiSelects.subjects = createMultiSelect('filter-subjects', 'subjects', 'Matières', options,
    { nullMeansAll: true, iconName: 'book', words: { all: 'Toutes les matières', none: 'Aucune matière', noun: 'matières' } });
}

// pinned: values listed first, above a divider; selecting exactly them shows the "focus" summary
// words: summary texts { all, none, noun, focus }, e.g. "Toutes les options", "Aucune option", "options", "Options ciblées"
function createMultiSelect(containerId, stateKey, caption, options, { nullMeansAll, iconName, pinned = [], words }) {
  const pinnedValues = pinned.filter(value => options.some(option => option.value === value));
  options = [...pinnedValues.map(value => options.find(option => option.value === value)),
    ...options.filter(option => !pinnedValues.includes(option.value))];
  const container = document.getElementById(containerId);
  container.replaceChildren();
  const details = htmlEl('details', { className: 'multi' }, container);
  const summary = htmlEl('summary', {}, details);
  const menu = htmlEl('div', { className: 'menu' }, details);
  const top = htmlEl('div', { className: 'menu-top' }, menu);
  const search = htmlEl('input', { className: 'field', attrs: { type: 'search', placeholder: 'Filtrer cette liste', 'aria-label': `Filtrer la liste : ${caption.toLowerCase()}` } }, top);
  const allButton = htmlEl('button', { className: 'link-button', text: 'Tout', attrs: { type: 'button' } }, top);
  const noneButton = htmlEl('button', { className: 'link-button', text: 'Aucun', attrs: { type: 'button' } }, top);
  const list = htmlEl('div', { className: 'options' }, menu);
  const boxes = options.map(option => {
    const isPinned = pinnedValues.includes(option.value);
    const isLastPinned = option.value === pinnedValues[pinnedValues.length - 1] && options.length > pinnedValues.length;
    const label = htmlEl('label', { className: `option${isPinned ? ' pinned' : ''}${isLastPinned ? ' pinned-last' : ''}`,
      attrs: option.title ? { title: option.title } : {} }, list);
    const input = htmlEl('input', { attrs: { type: 'checkbox', value: option.value } }, label);
    const name = htmlEl('span', { className: 'name', text: option.value }, label);
    if (option.note) htmlEl('small', { className: 'note', text: option.note }, name);
    htmlEl('span', { className: 'count', text: formatCount(option.count) }, label);
    // The note is searched too: a student may look for the heading printed in the official PDF
    return { value: option.value, input, label, searchText: foldText(`${option.value} ${option.note || ''}`) };
  });
  const bottom = htmlEl('div', { className: 'menu-bottom' }, menu);
  const doneButton = htmlEl('button', { text: 'Terminé', attrs: { type: 'button' } }, bottom);
  doneButton.addEventListener('click', () => { details.open = false; });

  function apply(selectedValues) {
    state[stateKey] = nullMeansAll && selectedValues.length === options.length ? null : new Set(selectedValues);
    refresh();
    renderAll();
  }
  function refresh() {
    const selected = state[stateKey];
    for (const box of boxes) box.input.checked = !selected || selected.has(box.value);
    const count = selected ? selected.size : options.length;
    const isFocus = pinnedValues.length > 1 && sameSelection(selected, new Set(pinnedValues));
    const text = count === options.length ? words.all : count === 0 ? words.none : count === 1 ? [...selected][0]
      : isFocus ? `${words.focus} (${count})` : `${count} ${words.noun} sur ${options.length}`;
    summary.replaceChildren();
    icon(iconName, 'icon', summary);
    htmlEl('span', { className: 'summary-text', text }, summary);
    icon('chevron-down', 'icon chevron', summary);
    summary.title = `${caption}: ${isFocus ? pinnedValues.join(', ') : text}`;
    details.classList.toggle('active', nullMeansAll && Boolean(selected));
  }
  list.addEventListener('change', () => apply(boxes.filter(box => box.input.checked).map(box => box.value)));
  allButton.addEventListener('click', () => apply(options.map(option => option.value)));
  noneButton.addEventListener('click', () => apply([]));
  search.addEventListener('input', () => {
    const query = foldText(search.value.trim());
    for (const box of boxes) box.label.hidden = Boolean(query) && !box.searchText.includes(query);
  });
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    for (const other of document.querySelectorAll('details.multi[open]')) if (other !== details) other.open = false;
    // On touch screens, focusing would pop up the keyboard over the list
    if (window.matchMedia('(pointer: fine)').matches) search.focus();
  });
  refresh();
  return { refresh };
}

document.addEventListener('click', event => {
  for (const details of document.querySelectorAll('details.multi[open]')) {
    if (!details.contains(event.target)) details.open = false;
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') for (const details of document.querySelectorAll('details.multi[open]')) details.open = false;
});

function buildFilters() {
  document.getElementById('filters').hidden = false;
  const sectionOptions = dataset.sections.map(option => {
    const note = headingCorrectionNote(option.value);
    return note ? { ...option, note, title: `${option.value}, ${note}. ${HEADING_CORRECTION_DISCLAIMER}` } : option;
  });
  multiSelects.sections = createMultiSelect('filter-sections', 'sections', 'Options', sectionOptions,
    { nullMeansAll: true, iconName: 'layers', pinned: FOCUS_SECTIONS,
      words: { all: 'Toutes les options', none: 'Aucune option', noun: 'options', focus: 'Options ciblées' } });
  refreshSubjectOptions();

  const generalToggle = document.getElementById('toggle-general');
  const generalNames = [...dataset.generalSubjects].sort((a, b) => a.localeCompare(b, 'fr')).join(', ');
  document.getElementById('general-label').title = `Cours généraux : ${generalNames || 'aucun'}`;
  generalToggle.addEventListener('change', () => { state.showGeneral = generalToggle.checked; renderAll(); });
  multiSelects.types = createMultiSelect('filter-types', 'types', 'Types comptés', dataset.types,
    { nullMeansAll: false, iconName: 'tag', words: { all: 'Tous les types comptés', none: 'Aucun type compté', noun: 'types comptés' } });

  const decisionSelect = document.getElementById('filter-decision');
  for (const decision of dataset.decisions) htmlEl('option', { text: decision.value, attrs: { value: decision.value } }, decisionSelect);
  decisionSelect.addEventListener('change', () => { state.decision = decisionSelect.value; renderAll(); });

  const attendanceSelect = document.getElementById('filter-attendance');
  for (const [key, label] of Object.entries(ATTENDANCE_LABELS)) htmlEl('option', { text: label, attrs: { value: key } }, attendanceSelect);
  attendanceSelect.addEventListener('change', () => { state.attendance = attendanceSelect.value; renderAll(); });

  const metricSelect = document.getElementById('filter-metric');
  for (const [key, metric] of Object.entries(METRICS)) htmlEl('option', { text: metric.label, attrs: { value: key } }, metricSelect);
  metricSelect.addEventListener('change', () => { state.metric = metricSelect.value; renderAll(); });

  const minInput = document.getElementById('filter-min');
  minInput.addEventListener('input', debounce(() => {
    const value = Math.round(Number(minInput.value));
    if (Number.isFinite(value) && value >= 1) { state.minGroup = value; renderAll(); }
  }, 200));

  document.getElementById('panel-bar').hidden = false;
  const panelToggles = document.getElementById('panel-toggles');
  for (const panel of PANELS) {
    const chip = htmlEl('button', { className: 'chip', attrs: { type: 'button', 'data-panel': panel.id, 'aria-pressed': 'true' } }, panelToggles);
    icon(panel.icon, 'icon', chip);
    chip.append(panel.label);
    chip.addEventListener('click', () => {
      if (state.hiddenPanels.has(panel.id)) state.hiddenPanels.delete(panel.id); else state.hiddenPanels.add(panel.id);
      renderAll();
    });
  }

  document.getElementById('reset').addEventListener('click', () => {
    // Filters only: panel visibility, table views and the timeline's own settings are page layout, not filters
    const { hiddenPanels, tableViews, timelineMeasures, timelineBreakdown } = state;
    state = { ...defaultState(), hiddenPanels, tableViews, timelineMeasures, timelineBreakdown };
    syncControls();
    renderAll();
  });

  // Phones: the Notes and Groupes rows are folded, unless one of their settings is already changed
  const moreFilters = document.getElementById('more-filters');
  const setFilterRowsOpen = open => {
    moreFilters.setAttribute('aria-expanded', String(open));
    document.getElementById('filter-rows').classList.toggle('open', open);
  };
  moreFilters.addEventListener('click', () => setFilterRowsOpen(moreFilters.getAttribute('aria-expanded') !== 'true'));
  const defaults = defaultState();
  setFilterRowsOpen(!sameSelection(state.types, defaults.types) || state.showGeneral !== defaults.showGeneral
    || state.metric !== defaults.metric || state.minGroup !== defaults.minGroup);
  syncControls();
}

function syncControls() {
  for (const multiSelect of Object.values(multiSelects)) multiSelect.refresh();
  document.getElementById('filter-decision').value = state.decision;
  document.getElementById('filter-attendance').value = state.attendance;
  document.getElementById('filter-metric').value = state.metric;
  document.getElementById('filter-min').value = state.minGroup;
  document.getElementById('toggle-general').checked = state.showGeneral;
  for (const chip of document.querySelectorAll('#panel-toggles .chip')) chip.setAttribute('aria-pressed', String(!state.hiddenPanels.has(chip.dataset.panel)));
}

/* ---------- Student view / detailed view ---------- */

function applyViewMode() {
  document.body.dataset.view = viewMode;
  const button = VIEW_BUTTON[viewMode];
  document.getElementById('view-toggle-text').textContent = button.text;
  document.getElementById('view-toggle').title = button.hint;
  // The label is hidden on phones: the button keeps its name
  document.getElementById('view-toggle').setAttribute('aria-label', button.text);
}

function setViewMode(mode) {
  if (mode === viewMode) return;
  viewMode = mode;
  try { localStorage.setItem('explorer-view', mode); } catch (error) { /* storage unavailable */ }
  applyViewMode();
  renderAll();
  window.scrollTo(0, 0);
}

document.getElementById('view-toggle').addEventListener('click', () => {
  setViewMode(viewMode === 'student' ? 'advanced' : 'student');
});

/* ---------- Render loop ---------- */

function renderSummaryLine(view) {
  const parts = [`${formatCount(view.candidates.length)} ${plural(view.candidates.length, 'candidat', 'candidats')} sur ${formatCount(dataset.candidates.length)}`];
  if (state.attendance !== 'all') parts.push(ATTENDANCE_LABELS[state.attendance].toLowerCase());
  if (!state.showGeneral) parts.push('cours généraux masqués');
  document.getElementById('summary-line').textContent = parts.join(' · ');
  document.getElementById('reset').hidden = !hasActiveFilters();
}

// True when any filter or setting differs from its default (panel layout is not a filter)
function hasActiveFilters() {
  const defaults = defaultState();
  return Boolean(state.subjects) || !sameSelection(state.sections, defaults.sections) ||
    state.decision !== defaults.decision || state.attendance !== defaults.attendance || !sameSelection(state.types, defaults.types) ||
    ADVANCED_SETTINGS.filter(key => key !== 'types').some(key => state[key] !== defaults[key]);
}

// Settings that easily skew the figures without the user noticing
function renderFilterWarnings(view) {
  const warnings = [];
  const exempted = view.graded.filter(row => row.type.startsWith('Dispensé')).length;
  if (exempted) {
    warnings.push(`${formatCount(exempted)} des ${formatCount(view.graded.length)} notes comptées sont des dispenses (Dispensé) : ` +
      'des notes obtenues lors d’une session précédente, en général 10 ou plus. Décochez-les dans « Types d’inscription » pour ne voir que les examens présentés à cette session.');
  }
  if (view.leftOutForAttendance && state.attendance !== 'all') {
    warnings.push(`${formatCount(view.leftOutForAttendance)} candidats sur ${formatCount(view.baseCandidateCount)} sont exclus par le filtre de présence ; ` +
      'leurs autres notes sont donc exclues aussi.');
  }
  const list = document.getElementById('filter-warnings');
  list.replaceChildren(...warnings.map(text => htmlEl('li', { text })));
  list.hidden = !warnings.length;
}

function renderAll() {
  if (!dataset) return;
  hideTip();
  // The student view needs none of the panels: they are drawn when the detailed view is shown
  if (viewMode === 'student') renderLanding(); else renderDashboard();
  writeHash();
}

function renderDashboard() {
  refreshSubjectOptions();
  const view = computeView();
  renderSummaryLine(view);
  renderFilterWarnings(view);
  for (const panel of PANELS) cards[panel.id].element.hidden = isPanelHidden(panel.id);
  renderOverview(view);
  renderTimeline(view);
  renderHistogram(view);
  renderGroupPanel('sections', view, groupSummaries(view, row => row.section, candidate => candidate.section), 'option');
  renderGroupPanel('subjects', view, groupSummaries(view, subjectGroupKey(view.typedRows)), 'matière');
  renderHeatmap(view);
  renderAbsences(view);
  renderBlocking(view);
  renderOption(view);
  syncControls();
}

let lastWidth = window.innerWidth;
window.addEventListener('resize', debounce(() => {
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  renderAll();
}, 150));

/* ---------- Theme ---------- */

const themeButton = document.getElementById('theme-toggle');
const THEMES = ['auto', 'light', 'dark'];
function applyTheme(theme) {
  if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
  themeButton.replaceChildren(icon({ auto: 'monitor', light: 'sun', dark: 'moon' }[theme]));
  const themeName = { auto: 'automatique', light: 'clair', dark: 'sombre' }[theme];
  themeButton.title = `Thème : ${themeName} (cliquer pour changer)`;
  themeButton.setAttribute('aria-label', `Thème : ${themeName}`);
  try { localStorage.setItem('explorer-theme', theme); } catch (error) { /* storage unavailable */ }
  renderAll();   // heatmap colours are computed from the theme variables
}
themeButton.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme || 'auto';
  applyTheme(THEMES[(THEMES.indexOf(current) + 1) % THEMES.length]);
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => renderAll());
try { const saved = localStorage.getItem('explorer-theme'); if (THEMES.includes(saved)) applyTheme(saved); } catch (error) { /* storage unavailable */ }

/* ---------- Start ---------- */

applyViewMode();
buildSessionMenu();
loadData();

'use strict';
/* Exam results explorer, student view: the figures of one section (computed by prepare.py), and one candidate's
   result found by matricule. No filter of the detailed view applies here. */

// Spaces, dots and dashes typed or pasted with the matricule are ignored
function normalizeMatricule(text) {
  return text.replace(/[\s.\-]/g, '');
}

// The sections of LANDING_SECTIONS present in the loaded session
function landingSections() {
  return LANDING_SECTIONS.filter(section => dataset.sections.some(item => item.value === section.name));
}
const landingSection = () => landingSections().find(section => section.key === landing.section) || null;

function buildLanding() {
  document.getElementById('landing').hidden = false;
  const sections = landingSections();
  const choices = document.getElementById('choices');
  for (const section of sections) {
    const button = htmlEl('button', { className: 'choice', attrs: { type: 'button' } }, choices);
    htmlEl('span', { className: 'short', text: section.short }, button);
    htmlEl('span', { className: 'long', text: section.name }, button);
    button.addEventListener('click', () => chooseSection(section.key));
  }
  document.getElementById('no-section').hidden = sections.length > 0;
  buildSectionPicker(sections);
  const input = document.getElementById('matricule');
  document.getElementById('matricule-form').addEventListener('submit', submitMatricule);
  input.addEventListener('input', () => {
    showMatriculeError('');
    renderMatriculeSuggestions();
  });
  input.addEventListener('focus', renderMatriculeSuggestions);
  input.addEventListener('blur', () => setSuggestionsOpen(false));
  input.addEventListener('keydown', handleSuggestionKeys);
  document.getElementById('change-matricule').addEventListener('click', changeMatricule);
  // The Back button undoes a section choice
  window.addEventListener('popstate', () => {
    landing.section = readLandingSection();
    clearResult();
    renderAll();
  });
  let carried = null;
  try {
    carried = sessionStorage.getItem(CARRIED_MATRICULE_KEY);
    sessionStorage.removeItem(CARRIED_MATRICULE_KEY);
  } catch (error) { /* storage unavailable */ }
  if (carried) {
    input.value = carried;
    showMatriculeError('La session a changé : cliquez sur « Voir mes notes » pour voir votre résultat de cette session.', false);
  }
}

// Pill switch for a few sections, a drop-down when there are more
function buildSectionPicker(sections) {
  const picker = document.getElementById('section-picker');
  if (sections.length > MAX_PILL_SECTIONS) {
    const select = htmlEl('select', { className: 'field section-select', attrs: { 'aria-label': 'Option' } }, picker);
    for (const section of sections) select.add(new Option(`${section.short} – ${section.name}`, section.key));
    select.addEventListener('change', () => chooseSection(select.value));
    return;
  }
  picker.classList.add('section-switch');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Option');
  for (const section of sections) {
    const button = htmlEl('button', { text: section.short, attrs: { type: 'button', 'data-section': section.key, title: section.name } }, picker);
    button.addEventListener('click', () => chooseSection(section.key));
  }
}

function chooseSection(sectionKey) {
  if (sectionKey === landing.section) return;
  // The personal result belongs to one section: switching section clears it
  clearResult();
  landing.section = sectionKey;
  writeHash(true);
  renderAll();
}

// fieldInvalid is false for messages that are not about the typed matricule
function showMatriculeError(message, fieldInvalid = Boolean(message)) {
  const error = document.getElementById('matricule-error');
  error.textContent = message;
  error.hidden = !message;
  document.getElementById('matricule').setAttribute('aria-invalid', String(fieldInvalid));
}

function clearResult() {
  landing.candidate = null;
  showMatriculeError('');
}

/* Matricule suggestions: a listbox under the field (ARIA combobox pattern, focus stays in the field) */

const MAX_MATRICULE_SUGGESTIONS = 6;
const suggestions = { matricules: [], active: -1 };

// Matricules that start with the digits typed so far: in the chosen section,
// or, on the landing page (no section yet), in every section offered, each with its section
function renderMatriculeSuggestions() {
  const typed = normalizeMatricule(document.getElementById('matricule').value);
  const chosen = landingSection();
  const sectionsSearched = chosen ? [chosen] : landingSections();
  const shortNames = new Map(sectionsSearched.map(section => [section.name, section.short]));
  const matches = /^\d+$/.test(typed)
    ? dataset.candidates.filter(candidate => shortNames.has(candidate.section) && candidate.matricule.startsWith(typed))
      .sort((first, second) => first.matricule.localeCompare(second.matricule))
    : [];
  // Nothing left to pick once the whole matricule is typed
  const shown = matches.length === 1 && matches[0].matricule === typed ? [] : matches.slice(0, MAX_MATRICULE_SUGGESTIONS);
  suggestions.matricules = shown.map(candidate => candidate.matricule);
  suggestions.active = -1;
  const list = document.getElementById('matricule-options');
  list.replaceChildren();
  shown.forEach(({ matricule, section }, index) => {
    const option = htmlEl('li', { attrs: { role: 'option', id: `matricule-option-${index}`, 'aria-selected': 'false' } }, list);
    htmlEl('b', { text: matricule.slice(0, typed.length) }, option);
    option.append(matricule.slice(typed.length));
    if (!chosen) htmlEl('span', { className: 'option-section', text: shortNames.get(section) }, option);
    // Keeps the focus in the field, so the list does not close before the click
    option.addEventListener('mousedown', event => event.preventDefault());
    option.addEventListener('click', () => pickMatricule(matricule));
  });
  const others = matches.length - shown.length;
  if (shown.length && others) {
    htmlEl('li', { className: 'more', text: `et ${formatCount(others)} ${plural(others, 'autre', 'autres')} : continuez à taper`, attrs: { 'aria-hidden': 'true' } }, list);
  }
  setSuggestionsOpen(shown.length > 0);
}

function setSuggestionsOpen(open) {
  const input = document.getElementById('matricule');
  document.getElementById('matricule-options').hidden = !open;
  input.setAttribute('aria-expanded', String(open));
  if (!open) {
    suggestions.active = -1;
    input.removeAttribute('aria-activedescendant');
  }
}

function setActiveSuggestion(index) {
  suggestions.active = index;
  const options = document.querySelectorAll('#matricule-options [role="option"]');
  options.forEach((option, optionIndex) => option.setAttribute('aria-selected', String(optionIndex === index)));
  document.getElementById('matricule').setAttribute('aria-activedescendant', options[index].id);
}

// Arrow keys move in the list, Enter picks the highlighted matricule, Escape closes the list
function handleSuggestionKeys(event) {
  const open = !document.getElementById('matricule-options').hidden;
  const count = suggestions.matricules.length;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!open) { renderMatriculeSuggestions(); return; }
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const start = suggestions.active === -1 ? (step === 1 ? -1 : count) : suggestions.active;
    setActiveSuggestion((start + step + count) % count);
  } else if (event.key === 'Enter' && open && suggestions.active >= 0) {
    event.preventDefault();
    pickMatricule(suggestions.matricules[suggestions.active]);
  } else if (event.key === 'Escape' && open) {
    event.preventDefault();
    setSuggestionsOpen(false);
  }
}

function pickMatricule(matricule) {
  document.getElementById('matricule').value = matricule;
  setSuggestionsOpen(false);
  document.getElementById('matricule-form').requestSubmit();
}

function submitMatricule(event) {
  event.preventDefault();
  setSuggestionsOpen(false);
  const matricule = normalizeMatricule(document.getElementById('matricule').value);
  if (!matricule) return showMatriculeError('Entrez votre matricule.');
  if (!/^\d+$/.test(matricule)) return showMatriculeError('Le matricule ne contient que des chiffres.');
  if (matricule.length !== MATRICULE_LENGTH) {
    return showMatriculeError(`Le matricule compte ${MATRICULE_LENGTH} chiffres (vous en avez entré ${matricule.length}).`);
  }
  const candidate = dataset.candidateMap.get(matricule);
  if (!candidate) return showMatriculeError(notFoundMessage(matricule));
  const candidateSection = landingSections().find(section => section.name === candidate.section);
  if (!candidateSection) {
    const note = headingCorrectionNote(candidate.section);
    return showMatriculeError(`Ce matricule est inscrit en option « ${candidate.section} »${note ? ` (${note})` : ''}, ` +
      'dont les résultats personnels ne sont pas présentés sur cette page : les chiffres de cette option se trouvent dans la vue détaillée.' +
      (note ? ` ${HEADING_CORRECTION_DISCLAIMER}` : ''));
  }
  showMatriculeError('');
  // A matricule of the other section: that section is shown, with the result
  if (candidateSection.key !== landing.section) {
    landing.section = candidateSection.key;
    writeHash(true);
  }
  landing.candidate = candidate;
  renderAll();
  // Bring the result into view for keyboard and screen-reader users
  document.getElementById('my-result-verdict').focus();
}

// No such matricule in this session: say which other sessions have it, if any
function notFoundMessage(matricule) {
  const section = landingSection();
  const message = section
    ? `Aucun résultat pour ce matricule en option ${section.short}, session ${sessionName(loadedSessionLabel)}.`
    : `Aucun résultat pour ce matricule dans la session ${sessionName(loadedSessionLabel)}.`;
  const foundIn = SESSIONS.filter(session => session.label !== loadedSessionLabel && sessionDatasets.get(session.label)?.candidateMap.has(matricule));
  if (!foundIn.length) return `${message} ${section ? 'Vérifiez le numéro, l’option et la session.' : 'Vérifiez le numéro et la session.'}`;
  return `${message} Il figure dans ${plural(foundIn.length, 'la session', 'les sessions')} ${foundIn.map(session => sessionName(session.label)).join(', ')} : ` +
    `${plural(foundIn.length, 'choisissez-la', 'choisissez-en une')} dans le menu des sessions, en haut de la page.`;
}

function changeMatricule() {
  clearResult();
  renderAll();
  const input = document.getElementById('matricule');
  input.select();
  input.focus();
}

function renderLanding() {
  const section = landingSection();
  const picker = document.getElementById('section-picker');
  picker.hidden = !section;
  for (const button of picker.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.section === landing.section));
  const select = picker.querySelector('select');
  if (select && section) select.value = section.key;
  document.getElementById('step-choice').hidden = Boolean(section);
  document.getElementById('step-section').hidden = !section;
  // On the landing page the matricule leads straight to the student's section and result
  document.getElementById('my-result').hidden = !landingSections().length;
  document.getElementById('or-separator').hidden = Boolean(section) || !landingSections().length;
  document.getElementById('matricule-intro').textContent = section
    ? 'Entrez votre matricule pour voir votre résultat et vos notes à côté des chiffres de l’option.'
    : 'Entrez votre matricule pour voir votre résultat et vos notes dans votre option.';
  if (!section) return;
  const figures = dataset.sectionFigures[section.name];
  renderLandingResult(figures);
  renderLandingFigures(section, figures);
  renderLandingSubjects(figures);
  renderLandingTrend(section);
}

// The section's figures for one subject, if any candidate of the section has it
const sectionSubject = (figures, subject) => figures.subjects.find(item => item.subject === subject) || null;

// The candidate's decision, subjects passed (« 4 / 6 ») and, if any, the subjects still to pass
function renderLandingResult(figures) {
  const candidate = landing.candidate;
  document.getElementById('matricule-form').hidden = Boolean(candidate);
  document.getElementById('my-result-shown').hidden = !candidate;
  if (!candidate) return;
  const passed = candidate.decision === PASSED;
  const acquired = candidate.rows.filter(isAcquired);
  const toPass = candidate.rows.filter(row => !isAcquired(row));
  document.getElementById('result-matricule').textContent = candidate.matricule;
  document.getElementById('result-session').textContent = sessionName(loadedSessionLabel);
  document.getElementById('verdict-title').textContent = passed ? 'Diplôme obtenu' : 'Diplôme non obtenu à cette session';
  document.getElementById('my-result-detail').textContent = `Matières réussies : ${acquired.length} / ${candidate.rows.length}.`;
  const toPassLine = document.getElementById('my-result-to-pass');
  // A candidate with the diploma has nothing left to pass, even with a subject under the pass mark
  // that the jury accepted
  toPassLine.hidden = passed || !toPass.length;
  toPassLine.textContent = `Encore à réussir : ${toPass.map(row => sectionSubject(figures, row.subject)?.label || row.subject).join(', ')}.`;
}

// Diploma rate among the students present at every exam; the footnote says so
// and gives the rate among all registered candidates, absentees included
function renderLandingFigures(section, figures) {
  const share = (count, total) => formatPercent(total ? count / total : null);
  document.getElementById('figures-title').textContent = `${section.name} en chiffres`;
  document.getElementById('hero-present').textContent = share(figures.satEveryExamPassed, figures.satEveryExam);
  document.getElementById('hero-present-count').textContent = `${formatCount(figures.satEveryExamPassed)} sur ${formatCount(figures.satEveryExam)}`;
  document.getElementById('figure-candidates').textContent = formatCount(figures.candidates);
  document.getElementById('figure-absent').textContent = formatCount(figures.absentOrZero);
  document.getElementById('absent-line').textContent =
    'Seuls les candidats présents à tous les examens sont comptés. ' +
    `Ce taux tombe à ${share(figures.passed, figures.candidates)} si on compte aussi ceux qui ont une absence ` +
    'ou une note de 0 à au moins un examen.';
}

// The section's bars per subject. With a result: only the student's subjects, each with the student's grade on it,
// and the student's table under the bars (renderMyGrades).
function renderLandingSubjects(figures) {
  const candidate = landing.candidate;
  document.getElementById('subjects-title').textContent = candidate ? 'Vos notes et l’option' : 'Réussite par matière';
  document.getElementById('legend-you').hidden = !candidate;
  const candidateRows = new Map((candidate?.rows || []).map(row => [row.subject, row]));
  const bars = document.getElementById('bars');
  bars.replaceChildren();
  renderMyGrades(figures, candidate);
  // Trade exams first, then the general courses under their own heading; subjects nobody took this session are left out
  for (const group of [{ title: 'Cours du métier', general: false }, { title: 'Cours généraux', general: true }]) {
    const members = figures.subjects.filter(subject => subject.general === group.general && subject.taken > 0 &&
      (!candidate || candidateRows.has(subject.subject)));
    if (!members.length) continue;
    htmlEl('div', { className: 'bar-group', text: group.title }, bars);
    for (const subject of members) bars.appendChild(landingSubjectRow(subject, candidateRows.get(subject.subject)));
  }
}

// The grade to plot for the student: a grade obtained at this session; absences, 0s and exemptions are not plotted
function plottedGrade(row) {
  if (!row || row.note === null || row.type === NOT_PRESENT || row.absentOrZero || row.type.startsWith('Dispensé')) return null;
  return row.note;
}

// One bar row on the 0-20 scale: the mean of the exams taken, the pass mark and, if any, the student's grade
function landingSubjectRow(subject, candidateRow) {
  const row = htmlEl('div', { className: 'bar-row' });
  const nameCell = htmlEl('span', { className: 'name', text: subject.label }, row);
  // One exam graded once, listed as several subjects in the notification
  if (subject.parts.length) htmlEl('span', { className: 'parts', text: subject.parts.join(' · ') }, nameCell);
  const track = htmlEl('span', { className: 'track' }, row);
  const value = htmlEl('span', { className: 'value' }, row);
  const rateText = formatTickPercent(subject.passes / subject.taken);
  const meanText = meanFormat.format(subject.mean);
  htmlEl('span', { className: 'pass-line' }, track);
  // Positions on the 0-20 scale: 5 % per point
  htmlEl('span', { className: 'mean-mark', style: { left: `${subject.mean * 5}%` } }, track);
  const grade = plottedGrade(candidateRow);
  if (grade !== null) {
    htmlEl('span', { className: `you-dot ${grade >= PASS_MARK ? 'pass' : 'fail'}`, style: { left: `${grade * 5}%` } }, track);
  }
  htmlEl('b', { text: `moy. ${meanText}` }, value);
  value.append(` · ${rateText}`);
  const lines = [`${rateText} de réussite (${formatCount(subject.passes)} sur ${formatCount(subject.taken)} examens présentés)`];
  if (grade !== null) lines.unshift(`Votre note : ${formatGrade(grade)}/20`);
  setTip(row, { value: `Moyenne : ${meanText}/20`, label: subject.label, lines });
  return row;
}

// The student's result per subject, as the notification gives it: « absent » for a « Ne présente pas »,
// « absent* » for a 0 (an absence most of the time, a real 0 sometimes), the grade otherwise; next to the section's
// pass rate and mean for that subject
function myResultCell(cell, row) {
  if (row.type === NOT_PRESENT) {
    const result = htmlEl('span', { className: 'result fail' }, cell);
    icon('x-circle', 'icon', result);
    result.append('absent');
    return false;
  }
  if (row.absentOrZero) {
    const result = htmlEl('span', { className: 'result fail' }, cell);
    icon('x-circle', 'icon', result);
    result.append('absent');
    htmlEl('span', { className: 'footnote-mark', text: '*' }, result);
    return true;
  }
  if (row.type.startsWith('Dispensé')) {
    const result = htmlEl('span', { className: 'result exempt', attrs: { title: 'Réussie lors d’une session précédente ou dispensée' } }, cell);
    icon('check-circle', 'icon', result);
    result.append(row.note === null ? 'dispense' : `dispense (${formatGrade(row.note)}/20)`);
    return false;
  }
  if (row.note === null) {
    cell.textContent = '–';
    return false;
  }
  const passedSubject = row.note >= PASS_MARK;
  const result = htmlEl('span', { className: `result grade ${passedSubject ? 'pass' : 'fail'}` }, cell);
  icon(passedSubject ? 'check-circle' : 'x-circle', 'icon', result);
  result.append(`${formatGrade(row.note)}/20`);
  return false;
}

function renderMyGrades(figures, candidate) {
  const container = document.getElementById('my-grades');
  const note = document.getElementById('my-grades-note');
  container.replaceChildren();
  container.hidden = !candidate;
  note.hidden = true;
  if (!candidate) return;
  const scroll = htmlEl('div', { className: 'table-scroll' }, container);
  const table = htmlEl('table', { className: 'data my-grades' }, scroll);
  const headRow = htmlEl('tr', {}, htmlEl('thead', {}, table));
  // The option's mean is hidden on phones (section-col): the chart above the table gives it
  for (const [label, className] of [['Matière', ''], ['Votre résultat', ''], ['Réussite dans l’option', 'num'], ['Moyenne de l’option', 'num section-col']]) {
    htmlEl('th', { className, text: label, attrs: { scope: 'col' } }, headRow);
  }
  const body = htmlEl('tbody', {}, table);
  let hasAsterisk = false;
  for (const group of [{ title: 'Cours du métier', general: false }, { title: 'Cours généraux', general: true }]) {
    const rows = candidate.rows.filter(row => row.general === group.general);
    if (!rows.length) continue;
    htmlEl('th', { text: group.title, attrs: { colspan: '4', scope: 'colgroup' } }, htmlEl('tr', { className: 'group-row' }, body));
    for (const row of rows) {
      const subject = sectionSubject(figures, row.subject);
      const line = htmlEl('tr', {}, body);
      const nameCell = htmlEl('td', { text: subject?.label || row.subject }, line);
      if (row.parts) htmlEl('span', { className: 'parts', text: row.parts.map(part => part.subject).join(' · ') }, nameCell);
      if (myResultCell(htmlEl('td', {}, line), row)) hasAsterisk = true;
      const taken = subject?.taken || 0;
      htmlEl('td', { className: 'num', text: taken ? formatTickPercent(subject.passes / taken) : '–',
        attrs: { title: taken ? `${formatCount(subject.passes)} réussis sur ${formatCount(taken)} examens présentés` : 'Aucun examen présenté à cette session dans l’option' } }, line);
      htmlEl('td', { className: 'num section-col', text: taken ? `${meanFormat.format(subject.mean)}/20` : '–' }, line);
    }
  }
  note.hidden = !hasAsterisk;
}

// The section's diploma rate among the candidates present at every exam in every session, oldest on the left;
// the session shown is highlighted. The tooltip adds the rate among all registered candidates.
function renderLandingTrend(section) {
  const trend = document.getElementById('trend');
  trend.replaceChildren();
  const rate = (passed, total) => (total ? passed / total : null);
  const points = [...SESSIONS].reverse().map(session => {
    const figures = sessionDatasets.get(session.label)?.sectionFigures[section.name];
    return figures ? {
      session,
      passed: figures.passed, total: figures.candidates, rate: rate(figures.passed, figures.candidates),
      presentPassed: figures.satEveryExamPassed, presentTotal: figures.satEveryExam,
      presentRate: rate(figures.satEveryExamPassed, figures.satEveryExam),
    } : null;
  }).filter(Boolean);
  const highest = Math.max(...points.map(point => point.presentRate), 0);
  for (const point of points) {
    const column = htmlEl('div', { className: `col${point.session.label === loadedSessionLabel ? ' current' : ''}` }, trend);
    const plot = htmlEl('div', { className: 'plot' }, column);
    const bar = htmlEl('div', { className: 'bar' }, plot);
    htmlEl('span', { text: formatPercent(point.presentRate) }, bar);
    htmlEl('span', { className: 'stick', style: { height: `${highest && point.presentRate ? (point.presentRate / highest) * 75 : 0}%` } }, bar);
    // "2026-2027/1" written "2026-27" over "cycle 1"
    const match = point.session.label.match(/^(\d{4})-\d{2}(\d{2})\/([12])$/);
    const label = htmlEl('div', { className: 'label', text: match ? `${match[1]}-${match[2]}` : point.session.label }, column);
    if (match) htmlEl('span', { text: `cycle ${match[3]}` }, label);
    setTip(column, {
      value: formatPercent(point.presentRate),
      label: `Session ${sessionName(point.session.label)}`,
      lines: [
        `Présents à tous les examens : ${formatCount(point.presentPassed)} ${plural(point.presentPassed, 'diplômé', 'diplômés')} sur ${formatCount(point.presentTotal)}`,
        `Tous les candidats inscrits, absents compris : ${formatPercent(point.rate)}, ${formatCount(point.passed)} sur ${formatCount(point.total)}`,
      ],
    });
  }
  const note = document.getElementById('trend-note');
  note.hidden = !otherSessionsLoading;
  note.textContent = 'Chargement des autres sessions…';
}

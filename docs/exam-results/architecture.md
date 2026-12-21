# Architecture

How the exam results explorer and its raw data are built. Site paths are relative to `site/`; `data/exam-results/` is at the repository root.

## The page

`exam-results/index.njk` is an interactive explorer of the CESS P exam results, at `exam-results/`. It is unlisted: it has no tag, so no home page tab links to it, and it carries `<meta name="robots" content="noindex">`.

- It is a full HTML document with light and dark modes. It does not extend the layout and does not load `css/style.css`: the shared style sets `body`, `main`, `h1` and form controls, so using it would mean rewriting the page. It has no back link.
- Its style is `exam-results/explorer.css`. Its script is five classic scripts in `exam-results/js/`, which share one global scope and load in this order:

  | File | Holds |
  |---|---|
  | `core.js` | constants, state, helpers, the data, the filters, the URL hash |
  | `charts.js` | the panels' frame (cards, table views), horizontal and stacked bars |
  | `student.js` | the student view |
  | `panels.js` | one render function per panel of the detailed view |
  | `main.js` | sessions and loading, the filter bar, the render loop, the theme, the start |

- It fetches one JSON file per session, `exam-results/data/<session>.json`, by a path relative to the page. `prepare.py` writes them (The raw data). The `SESSIONS` list at the top of `core.js` names the sessions, newest first; the first is the default.
- The browser only filters and counts. The cleaning and merging is done once, in Python, and so are the student view's figures, which no filter changes.
- On phones (600px wide or less), the detailed view folds the Notes and Groupes rows of the filter bar behind a « Notes et groupes » button, so the first figures come sooner. The rows start open when one of their settings differs from its default, so a shared link never hides a changed setting.
- The data files hold each candidate's registration number (matricule) with their grades, so that a candidate can find their own results. The owner confirmed that publishing them is allowed: the notifications are public on jurys.cfwb.be.
- The page started as a copy of `explorer.html` from the `dyl-exam-results` project. It is changed here only, and never copied again: a fix made there is not here.
- The page has not been shared with students, parents or teachers. Until it is, its URL hash format and its data formats can change without keeping old links working.

Limits:

- Unlisted is not private. Anyone with the URL can open the page and download the data files. `noindex` only asks search engines to stay away.
- The 5 data files add about 0.9 MB to every release.
- The data files are fetched by a path built in JavaScript, so `asset_url` does not version them. They are fetched with `cache: 'no-cache'`, so the browser checks for a newer file on every load.

## The raw data

The raw data behind the page lives in `data/exam-results/`. It is outside `site/`, so it is never published. It holds:

- the official notifications in `notifications/`: the PDF from jurys.cfwb.be, and its text made with `pdftotext -raw -enc UTF-8`;
- the extraction, `scripts/parse.py`, and its output in `extracted/<session>/`;
- the cleaning rules, `rules.json` (The cleaning rules), and `scripts/results.py`, which applies them;
- the page's data, `scripts/prepare.py`, which writes `site/exam-results/data/<session>.json` from every extracted session;
- the statistics, `scripts/stats.py`, and their output in `stats/<session>/`;
- the fetching tools, `scripts/fetch.py` and `scripts/find_notifications.py`, and their output in `fetched/`, out of git (Finding a notification);
- a virtual environment for the scripts, `.venv/`, out of git. `parse.py`, `results.py` and `prepare.py` need only the standard library; `stats.py` needs pandas and tabulate; the fetching tools need Playwright.

The page's data files are generated. They are never edited by hand.

The folder is named so that it cannot be confused with the flashcard exams (Théorie, Pratique).

### Finding a notification

The CESS P results page of jurys.cfwb.be lists only the latest session. Older notifications are removed from the site, and the file names change from session to session (`CESS-P-2025-2026-2-Notification-des-resultats.pdf`, `CESS_P_-_2025-2026-1-_Notification_des_resultats.pdf`).

jurys.cfwb.be resets the connection of plain HTTP clients. `fetch.py` goes through Chrome, driven by Playwright, which the site accepts. It fetches a page with its links, downloads a file, or runs a DuckDuckGo search. `find_notifications.py` looks for a session's notification in four places: the live site under every file name seen so far, the Wayback Machine, Common Crawl, and web searches. It writes a report in `fetched/find-<session>/`. What it downloads is untrusted: a file moves to `notifications/` only once checked.

2023-2024/1 and 2024-2025/1 are missing. Neither is on jurys.cfwb.be, in the Wayback Machine or in Common Crawl. The only copy found is a third-party upload of 2023-2024/1 on Scribd, unchecked.

### Exemptions

A subject row of type « Dispensé » or « Dispensé HJ » is an exemption: the candidate does not sit that exam.

- « Dispensé »: the subject was passed at an earlier jury session. The row carries that grade, 10 or more, and the session in the `cycle_dispense` column (`2025-2026/1`).
- « Dispensé HJ » ("hors jury"): the exemption is granted on a document obtained outside the jury, such as a CQ or promotion sociale courses. The row has no grade, and `cycle_dispense` holds a calendar date (`19-02-25`, `22/12/2023`). All 1 106 such rows of the five sessions follow this pattern.

### Absences

A row is absent or zero when it is « Ne présente pas », or a 0 on an exam sat this session. Most absences are recorded as a 0, so a real 0 counts too. An exemption never counts. A merged exam is absent or zero when any of its parts is. `results.py` applies the rule, so the page and the statistics share it.

- Grade figures (pass rates, means, the grade distribution) leave those rows out.
- A candidate with at least one such row is « Absent à au moins un examen », the ministry's wording. The others are present at every exam, the group the diploma rates « présents à tous les examens » are computed on. In code: `absentOrZero` on the page, `absent_ou_zero` in the statistics.
- The page says that every 0 counts as an absence, so its count can be a few candidates higher than the cover page of the notification: 470 against 464 in 2026-2027/1, 568 against 567 in 2025-2026/2. Which candidates have a real 0 is unknown.
- A student's own result shows « absent » for a « Ne présente pas » and « absent* » for a 0. The note under the table explains the choice: the notification encodes most absences as a 0, and a student who sat the exam knows that the 0 is their grade.

Why a 0 counts as an absence, per exam over the five sessions (merged exams count once; an exam with a « Ne présente pas » part counts as declared):

| Session | Exams registered | « Ne présente pas » | 0 | Absences recorded as 0 |
|---|---|---|---|---|
| 2023-2024/2 | 3275 | 126 | 1049 | 89 % |
| 2024-2025/2 | 4091 | 263 | 1441 | 85 % |
| 2025-2026/1 | 3002 | 320 | 1123 | 78 % |
| 2025-2026/2 | 4577 | 250 | 1659 | 87 % |
| 2026-2027/1 | 3309 | 338 | 1211 | 78 % |

- Every exam with 20 registrations or more over the five sessions has 0s. None has « Ne présente pas » without 0s.
- The modern language exams (Anglais, Néerlandais) have 0s and never a « Ne présente pas »: their absences are recorded only as 0s.
- 54 % to 62 % of the 0s of a session belong to candidates who are absent or have a 0 on every exam they registered for, the pattern of a candidate who did not come.
- The cover pages agree: they count as absent most candidates whose only absences are 0s (Absences, above).


### Corrections to a notification

An error in an official notification is corrected in the extraction, so that a new run keeps the correction; one made in a published copy would be lost. The corrections are listed in `headingCorrections` of `rules.json`: `parse.py` applies them, and `prepare.py` copies them into the page's data, so that the page names the heading as printed. Each correction is checked against the official sources first. Students and parents compare the page with the official PDF, so a name that differs from it is explained on the page, in French, where they see it: the section filter of the detailed view, and the message for a matricule whose section the student view does not offer. The page also says that the correction is its own and is not confirmed by the Direction des jurys. A corrected notification from the ministry would need the correction checked again.

The one correction is in the 2026-2027/1 notification. Its first five pages are headed "Installateur en sanitaire", and the 16 candidates under that heading are relabelled "vendeur". The heading is a real option, but not theirs.

"Installateur en sanitaire" exists. The official list of CESS P options, the [liste des OBG](https://jurys.cfwb.be/fileadmin/sites/jurys/secondaire/uploads/BDD_document/Liste_OBG/liste_OBG_CESS_P.pdf) (page 4), names it among the options open only to holders of a certificat de qualification (CQ), with a derogation. The list gives no courses for those options.

Why the 16 are vendeur candidates all the same:

- They have the six trade courses that the same list gives for Vendeur: Documents commerciaux, Vente, Gestion informatique, Secrétariat-bureautique, Etalage, T.P. Vente. None has a plumbing course: Technologie sanitaire and T.P. sanitaire belong to "Monteur en chauffage et sanitaire", in the list and further down the same notification.
- On those trade courses, 4 are « Inscrit », 1 « Ne présente pas », and 2 « Dispensé » with a grade from an earlier jury session. None of these 7 fits an option for CQ holders.
- The other 9 are « Dispensé HJ » on all six, the pattern of a CQ holder. But the notification lists a CQ-only option with its own trade courses, exempted hors jury: in 2026-2027/1, the 2 Aide-soignant candidates and the 4 Puériculteur candidates show their own option's courses as « Dispensé HJ ». A real Installateur en sanitaire candidate would show sanitary courses; these 9 show the vendeur courses.
- Every earlier notification opens with a "vendeur" section with these courses. This one has no "vendeur" heading.
- Some of the 16 were listed as "vendeur" in earlier sessions: 2 in 2023-2024/2, 3 in 2024-2025/2, 3 in 2025-2026/1, 4 in 2025-2026/2. A few were listed in other sections in some sessions (Peintre décorateur, Boulanger - Pâtissier).
- The PDF on jurys.cfwb.be is identical to the one in `notifications/`, and the site shows no erratum.

Not confirmed:

- The Direction des jurys has not been asked. The correction is inferred from the courses.
- The OBG list is the version created on 7 November 2024 (the PDF's metadata; the document prints no date). It was read on 20 December 2026, and again on 21 December 2026 with the same entries.
- The PDF was compared with the one on jurys.cfwb.be when the correction was made, not since.

## The cleaning rules

The rules that clean and group the data live in one file, `data/exam-results/rules.json`. One module applies them, `scripts/results.py`, and both `prepare.py` (the page's data) and `stats.py` (the statistics) use it, so the page and the statistics see the same exams. Without the rules, the parts of a merged exam would count separately (4034 grades instead of 3194 exams in 2026-2027/1), and no subject or section would be renamed. The file holds:

- the general course patterns: a general course is compared across sections, a trade course only within its own section;
- the subject aliases: misspellings, so a subject keeps one name in every session;
- the section aliases: sections renamed between sessions, shown under their latest name, which gives the Évolution panel one line per trade;
- the merged exams: subjects listed apart in the notification but graded as one exam, which count as one exam with the mean of their parts;
- the heading corrections: section headings misprinted in a notification (see Corrections to a notification). `parse.py` applies them; the cleaning does not need them, since the CSV is already corrected.

### Section aliases

| Name as printed | Shown as | Sessions | Why |
|---|---|---|---|
| Peintre | Peintre décorateur | 2023-2024/2 to 2025-2026/2 | Curriculum change in 2024-2025: 10 subjects became 5. 29 candidates moved from the old name to the new one. The old grid stays open to 1 to 3 resitting candidates per session up to 2025-2026/2. |
| Menuisier | Menuisier d'intérieur et d'extérieur | 2023-2024/2 | The same curriculum change. One candidate moved from the old name to the new one. |
| Monteur en sanitaire et chauffage | Monteur en chauffage et sanitaire | 2023-2024/2 | Words swapped. Same subjects, except that "Dessin technique et schémas" was dropped. |
| Carrossier Spécialisé | Carrossier | 2024-2025/2, 2025-2026/1 | One candidate per session; the Technologie courses changed. |
| Plafonneur | Plafonneur cimentier | 2023-2024/2 | 1 candidate, then 3; the subjects changed. |

### Merged exams

A group of subjects is a merged exam when every candidate who sat all its parts in a session got one grade for all of them, over the five sessions.

| Section | Merged subjects | Sat every part with one grade |
|---|---|---|
| Assistant en maintenance PC-réseaux | Laboratoire + T.P. et méthodes (Pratique) | 1031 of 1031 with a grade above 0 |
| Assistant en maintenance PC-réseaux | Structure des ordinateurs + Télécommunication et réseaux (Théorie) | 1165 of 1167 with a grade above 0 |
| Cuisinier de collectivité | T.P.M. service + Cuisine de collectivité (Pratique); the 4 Connaissance and Hygiène courses (Théorie) | 120 of 120; 244 of 244 with a grade above 0 |
| Peintre décorateur | Cours techniques + T.P. et méthodes | All 461 candidates, grade and type |
| Peintre décorateur, old Peintre grid | 6 trade courses, all but Connaissance de gestion | 72 of 72 |
| Auxiliaire administratif d'accueil | Bureautique + Techniques commerciales + Techniques d'accueil | 78 of 79; the other has a 0 in one part |
| vendeur | the 6 trade courses | 23 of 23 |
| Electricien installateur en résidentiel | the 5 trade courses | 11 of 11 |
| Installateur électricien | Electricité + T.P. électricité | 19 of 19 |
| Carreleur-chapiste, Maçon | Cours techniques + T.P. et méthodes | 15 of 15 each |
| Métallier soudeur | Dessin technique + Technique des constructions soudées + Technologie; T.P. stays apart | 12 of 12 |
| Restaurateur | T.P. Cuisine + T.P. Salle; the two Technologie du métier courses | 47 of 47; 45 of 45 |
| Restaurateur, 2023-2024/2 grid | Déontologie et relations humaines + Technologie de la cuisine-salle-sommellerie; T.P.M. cuisine-salle stays apart | 7 of 7 |

An exemption carries over each part's own earlier grade, so the parts of an exempted exam can differ.

### Limits

- No section alias is confirmed by the ministry as the same programme. Each one is inferred from the subjects and from the candidates who moved.
- No merged exam is confirmed by the ministry either. Each one is inferred from the grades, and the small sections rest on a few candidates.
- Up to 2025-2026/2, the Peintre décorateur figures include 1 to 3 candidates on the old grid.
- The page does not show the old section names, so a student who knows only the official PDF of 2023-2024/2 sees a different name.

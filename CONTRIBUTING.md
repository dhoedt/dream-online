# Contributing

How the repository is organised, and the rules for writing and changing it.

## Layout

```
README.md                what the site is, how to run, build and deploy it, and a map of the top folders
CONTRIBUTING.md          this file
AGENTS.md                what an AI agent needs on top of this file (CLAUDE.md imports it)
LICENSE                  the licence of the repository (not published)
site/                    the published site
├── index.njk            home page: links to the exams and the flashcards
├── theorie.njk, pratique.njk   one page per exam: its subjects, lessons and exercises
├── resources.njk        the resources page
├── flashcards.njk       the flashcards page: settings, then study
├── lessons/             one page per lesson (.njk)
├── exercises/           one page per exercise (.njk)
├── exam-results/        unlisted CESS P results explorer: index.njk, explorer.css, js/, data/<session>.json
├── css/style.css        the shared stylesheet, used by every page except exam-results/
├── js/common.js         helpers shared by the exercises (panels, feedback, wrong fields)
├── js/<topic>.js        logic shared by the lesson and the exercise of one topic (subnet.js)
├── _includes/           layouts/, partials/ and icons/ (not published)
├── _data/               resources.json, build time and commit, flashcards, derived page data (not published)
└── _flashcards/         the flashcard CSV files and flashcards.json (not published)
mockup/                  static mockups, opened from disk (not published); home.html shows the planned saved progress
data/exam-results/       raw exam results data (not published)
├── notifications/       the official notifications: PDF and its text
├── extracted/<session>/ the extraction output: resultats_extraits.csv
├── scripts/             parse.py (extraction), results.py (cleaning), prepare.py (the page's data), stats.py (statistics),
│                        fetch.py (fetch a page or file), find_notifications.py (look for a session's notification)
├── stats/<session>/     the statistics: candidats.csv, CSV tables and rapport_statistiques.md
├── rules.json           how the results are cleaned and grouped: aliases, merged exams, heading corrections
├── fetched/             what fetch.py and find_notifications.py download, out of git
└── .venv/               virtual environment for the scripts, out of git
eleventy.config.js       11ty config: input, output, filters, shortcodes, collections, copied files
config/                  the code behind the config: asset_url, icon, page kinds, root prefix, exams, CSV and flashcards
package.json             Node version, 11ty dependency, npm scripts
deploy.sh                runs on the server: updates the clone, builds a release, switches to it
tests/                   the end-to-end tests (Playwright)
playwright.config.js     the tests' browser and server
.github/workflows/       the workflow that tests, then deploys
docs/
├── architecture.md      pages, shared code, build, tests and deploy
├── decisions.md         what is chosen and why, one section per decision
├── roadmap.md           planned work, in order
├── exam-results/        the exam results project: architecture, updating, metrics, todos
└── ideas.md             ideas not evaluated yet
dist/                    build output, out of git
_site/                   output of npm start, out of git
_test/                   output of npm test, out of git
node_modules/            installed packages, out of git
```

Everything in `site/` is published, except top-level `_`-prefixed folders (`_includes/`, `_data/`, `_flashcards/`); only site files go there. Everything else stays in the repository.

Asset files are published by extension. A new file type needs its extension added in `eleventy.config.js`.

Site paths in the docs (`index.njk`, `js/common.js`, `exercises/…`) are relative to `site/`.

A new file in `docs/` needs a line in the Map section of `README.md`.

## Authority

| Level | Where | Meaning |
|---|---|---|
| Authoritative | `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `docs/architecture.md`, `docs/decisions.md`, and in `docs/exam-results/`: `architecture.md`, `updating.md` | What is true now. Code follows these files. |
| Supporting | `docs/roadmap.md`, `docs/ideas.md`, and the plans of `docs/exam-results/` (`metrics.md`, `todos.md`) | Plans and ideas. Never a source of truth. |

When code and docs disagree, fix one of them; do not leave both.

## Core rules

1. **One owner per fact.** Each fact is stated in one file. Other files refer to it instead of repeating it.
2. **Code never cites the docs.** No doc file names in code or comments. A comment explains the code on its own terms.
3. **Docs hold the present, not the history.** Rewrite the text to the current state; the history lives in git.
4. **Reuse before adding.** Before writing a new helper or style, check `js/common.js`, the topic script and `css/style.css` for one that already does it.

## Pages

### Adding a lesson or an exercise

1. Copy an existing page of the same kind, then set its front matter. The page appears under its exams with no other change.

   ```yaml
   ---
   title: Le masque de sous-réseau
   tags: lesson        # or exercise
   order: 1            # position in its subject; with the same order, the lesson comes first
   exams: [theorie, pratique]   # one or both
   subject: reseau     # a subject id from _flashcards/flashcards.json
   enabled: false      # only to turn the page off: neither listed nor published
   ---
   ```

2. Keep `{% extends "layouts/base.njk" %}`, the `main` block (the content) and the `after_main` block (the scripts). The heading comes from `partials/step-heading.njk`. The head, the `<title>`, the menu, the breadcrumb and the links to the subject's other pages come from the layout.
3. When a lesson and an exercise cover the same topic, put the shared logic in `js/<topic>.js` and give both the same `order`, so the lesson leads to its exercise. Wrap a hand-written link to another page in `{% if "/lessons/subnet/" | is_published(collections.all) %}`, so it disappears when that page is turned off.

A title starting with a proper noun gets a wrong `<title>`, since its first letter is lowercased after "Leçon : " or "Exercice : ". A title starting with an acronym keeps its case.

### Updating the flashcards

1. Export the `all` tab of the cards' spreadsheet as CSV, keeping the header `Importance,Matiere,Front,Back,Extra`.
2. Replace `_flashcards/acronymes.csv` or `_flashcards/questions.csv` with it. Keep the file name.
3. A new `Matiere` value needs an entry in `_flashcards/flashcards.json`: add it to a category of its exam, or to one of the exam's `extras`, or add an extra where it should appear in the list. Otherwise the build fails.

A card's `Matiere` picks both its exam and its subject. Théorie cards use the bare subject (`Hardware`); Pratique cards add `Pratique` before it (`Pratique Hardware`). `flashcards.json` holds the full list.

Card text is plain text, plus `<br>`, `<b>…</b>` and `` `code` ``. The build rules are in `docs/architecture.md` (Flashcards).

### Updating the exam results

The steps are in `docs/exam-results/` (Updating the data).

### Page conventions

- Load CSS and JS through `asset_url`, with a path from the site root: `<script src="{{ 'js/common.js' | asset_url }}"></script>`. It adds the cache-busting version.
- Link to another page with `rootPrefix` and the page's URL: `href="{{ rootPrefix }}exercises/subnet/"`.
- Use `{% icon "name" %}` for an icon from `_includes/icons/`. A new icon is one SVG file there.
- Pages are read as Nunjucks templates. Inline scripts must not contain `{{`, `{%` or `{#`, or must be wrapped in `{% raw %}`. JS template literals (`${…}`) are safe.
- Exercise pages load `js/common.js` and use its hint/answer panels and feedback line.
- Accessibility: icon buttons carry `title` and `aria-label`; tabs and panels use the matching ARIA roles.

### Content

- Teach the manual way, even when a tool offers a shortcut. Students should learn to find resources themselves (for example, download the Windows ISO themselves rather than through Rufus).
- Hints guide without giving the answer.
- Use French typography in content: a non-breaking space before `:`, `;`, `!`, `?` and inside `« »` (`&nbsp;`).

## Decisions

- All decisions are in one file, `docs/decisions.md`: one section per decision, following the template below.
- The decisions are safeguards. Check them before implementing a change, and when an idea would clash with one of them. Other docs do not cite them.
- A decision records the current state, not its history: no dates, and no account of what it replaced.
- The exam results project has no decisions: its choices and their reasons are in `docs/exam-results/architecture.md`.
- A small change is rewritten in place. A reversed decision is deleted and replaced by a new one.

## Ideas and planned work

- An idea not evaluated yet goes to `docs/ideas.md`, using the template below.
- Once accepted, it becomes an item in `docs/roadmap.md` (with a decision if it is a real choice), and is removed from `ideas.md`.
- Once done, remove the item from `docs/roadmap.md`.

## Writing style

- **Language:** English for docs, code, identifiers and comments. French only in user-visible content.
- **Sentences:** short, plain, active. One idea per sentence.
- **Dates:** only when the date is part of the subject matter (the day an official notification was published, the month exam results come out). No date for when a doc was written, reviewed or checked, or when a figure was computed: the docs describe the current state. A date that stays is absolute (`2026-12-18`), never "yesterday" or "last week".
- **Headings:** sentence case. One `#` title per file, followed by a one-line purpose.
- **File names:** lowercase, kebab-case (`os-install.html`). A folder's index is `README.md`.
- **References:** plain text (`docs/architecture.md`, Deploy section). Links only in index files and to external sources.
- **Unverified claims:** mark them as such ("unconfirmed").

## Templates

### Decision

```markdown
## <Title>

<The choice.>

**Why:** <the reason>.

**Accepted risks:** <if any>.

**Applied in:** <the files it changes>.
```

### Idea

```markdown
### <Idea name>

<One-line summary.>

<Concept: options in order of value, constraints, cost.>
```

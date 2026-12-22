# Decisions

What is chosen for the project, why, and where it is applied. Each section describes the choice as it stands now.

The decisions are safeguards. Check them before implementing a change, and when an idea would clash with one of them.

- [Deploy by SSH forced command](#deploy-by-ssh-forced-command)
- [Content-hash cache busting](#content-hash-cache-busting)
- [Languages](#languages)
- [Site in its own folder](#site-in-its-own-folder)
- [Static site, build tools allowed](#static-site-build-tools-allowed)
- [Eleventy for the build](#eleventy-for-the-build)
- [Flashcards from master CSV files](#flashcards-from-master-csv-files)
- [One flashcard page with settings](#one-flashcard-page-with-settings)
- [Site organised by exam](#site-organised-by-exam)
- [End-to-end tests before a deploy](#end-to-end-tests-before-a-deploy)
- [Exam results data prepared in Python](#exam-results-data-prepared-in-python)

## Deploy by SSH forced command

A push to `main` runs a GitHub Actions workflow that, once the tests pass, connects to the server over SSH. The deploy key is restricted to running `deploy.sh` by a forced command in `authorized_keys`. The server keeps a git clone of the repository and builds the site itself, with Node 22 or later and `npm ci` on every deploy. Each build goes to its own release folder, and a `current` symlink, which nginx serves, is switched to it.

**Why:** it is the simplest pipeline for one server serving static files. If the key leaks, it can only trigger a deploy of what is already on `origin/main`. No container, deploy tool or artifact storage is needed. Release folders make the switch atomic and allow a rollback by pointing `current` at an older release.

**Accepted risks:**
- The server's setup (clone, deploy user, `authorized_keys`, nginx configuration, Node) is done by hand and is not in this repository. Rebuilding the server means redoing it from memory. The Ansible idea in `docs/ideas.md` addresses this.
- Node is installed system-wide from NodeSource's apt repository and must be kept up to date.
- Every deploy needs the npm registry, and third-party packages run under the deploy user.

**Applied in:** `.github/workflows/deploy.yml`, `deploy.sh`, `docs/architecture.md` (Deploy).

## Content-hash cache busting

Pages reference CSS and JS through the `asset_url` filter. At build time, it appends `?v=<first 10 hex characters of the file's SHA-256>` to the path.

**Why:** browsers then fetch a CSS or JS file again only when its content changed. The filter also fails the build when a referenced file is missing.

**Accepted risks:** a reference that does not go through the filter (one built in JavaScript, for example) is not versioned.

**Applied in:** `config/asset-url.js`, `eleventy.config.js`, `site/_includes/layouts/base.njk`, every page that loads a script, `CONTRIBUTING.md` (Page conventions).

## Languages

All user-visible content is in French. Code, identifiers, comments and docs are in English.

**Why:** the students are French-speaking. English keeps the code consistent with its tooling and readable by anyone maintaining it.

**Applied in:** every page, `js/`, `docs/`, `CONTRIBUTING.md` (Writing style).

## Site in its own folder

The site's sources live in `site/`. Everything else (docs, scripts, config, agent files, `LICENSE`) stays at the repository root and is not published. The build runs 11ty on `site/`: pages are rendered, asset files are copied, and top-level `_`-prefixed folders (`_includes/`, `_data/`, `_flashcards/`) are not published.

**Why:** the repository files are separated from the site by where they live. A hand-kept exclusion list would publish any new top-level file that nobody remembered to exclude. Asset files are copied by extension, so a new folder in `site/` is published with no config change.

**Accepted risks:**
- `LICENSE` is not published.
- Anything put in `site/` by mistake is published, including a `_`-prefixed folder below the top level.
- A file with an extension missing from the allow-list in `eleventy.config.js` is not published until the extension is added.

**Applied in:** `site/`, `eleventy.config.js`, `CONTRIBUTING.md` (Layout), `AGENTS.md` (Hard limits).

## Static site, build tools allowed

The published site is static: HTML, CSS and vanilla JavaScript, with no client-side framework and no server-side code. Scripts are classic `<script>` files, not ES modules.

The build may use a tool, and a package manager to install it, when the tool removes manual work that grows with the content. Examples are shared layouts, generated listings and pages generated from data files. Each tool is recorded as a decision here, with what it is for.

The built site keeps relative paths, so it works under any folder of a web server. It is checked through a local server (`npm start`), not by opening files from disk.

**Why:** the pages are small exercises, so a framework in the browser would bring no real gain. A build step is allowed because some content must be published with no hand work: replacing a flashcard CSV file must be enough to publish its cards. That needs a build that reads the files and generates the pages, and a ban on package managers and toolchains would leave only a home-made generator.

**Accepted risks:**
- Build tools and their dependencies need upkeep.
- Pages generated at build time do not exist in the source, so they only open from the built site.
- Neither the source pages nor the built site open straight from disk.
- The build server needs each tool's runtime, which adds to the accepted risks of the deploy.

**Applied in:** every page, `js/`, `css/style.css`. Tools chosen under this decision: 11ty, Playwright.

## Eleventy for the build

The build uses Eleventy (11ty), installed with npm, with Nunjucks templates. Pages share one layout and icon files, and the exam pages' listings are generated from the pages' front matter. Pages use 11ty's default URLs (`lessons/subnet/`). The site is built on the server.

**Why:** a build tool is allowed when it removes manual work growing with the content. Without one, each new page needs the head, the menu and the icons copied, plus a link added to its exam's page. 11ty removes both chores. It also gives a live-reload dev server and generates pages from data files, such as the flashcards. A Python generator using only the standard library would avoid a package manager, but it would mean home-made templating. The default URLs need no permalink config.

**Accepted risks:**
- Node runs on the server and locally.
- npm packages need upkeep and run under the deploy user.
- Source pages do not open from disk, and neither does navigation in the built site: links end in `/`, which only a web server turns into `index.html`.
- Inline scripts must avoid Nunjucks syntax.

**Applied in:** `package.json`, `eleventy.config.js`, `config/`, `site/_includes/`, `site/_data/`, every page, `deploy.sh`.

## Flashcards from master CSV files

Flashcards come from 2 master CSV files in `site/_flashcards/`, one per kind of card: `acronymes.csv` and `questions.csv`. Each file has the header `Importance,Matiere,Front,Back,Extra`. The build files each card under an exam and a subject by its `Matiere`. `site/_flashcards/flashcards.json` lists the core categories every exam shares (Hardware, Software, Réseau), then the exams in display order (Théorie, Pratique). Each exam gives the `Matiere` values of each category, plus its own extra subjects. A value that is not listed fails the build.

`Matiere` alone picks the exam and the subject: Pratique cards take `Pratique` before the subject (`Pratique OS`). The CSV has no exam column.

**Why:** the cards are maintained in 2 spreadsheets, whose `all` tab holds every card. Taking the `all` tab as it is keeps one copy of each card, and updating the site is one export. Per-subject exports are separate copies, which drift from the `all` tab. One file per subject would make adding a subject a single dropped file, but the subject order and the French titles need a list anyway, so adding a subject takes 2 steps either way. An exam column would give a cleaner split, but every row of both spreadsheets would need it, and the header would change. With `Matiere` carrying the exam, only the practice rows need their own values.

**Accepted risks:**
- Edits land in 2 large files, which are harder to scan than one small file per subject.
- A new subject needs an entry in `flashcards.json` before its cards build.
- A practice card exported as plain `Pratique` fails the build, until it is given a subject.

**Applied in:** `site/_flashcards/`, `config/csv.js`, `config/exams.js`, `config/flashcards.js`, `site/_data/flashcards.js`.

## One flashcard page with settings

All flashcards are on one page, `flashcards/`. Before studying, the student sets which cards to study on a settings screen. The settings are grouped by exam (Théorie, Pratique), with the core categories first (Hardware, Software, Réseau) and the exam's own subjects next to them. A checkbox toggles a whole exam. The settings also cover the card type (Acronymes, Questions) for all exams and shuffling, which is on by default. They are kept in `localStorage`.

**Why:** one page per subject and source would give many small decks. A student who wants to revise all of Hardware, or a whole exam, would have to go through several of them. One page with filters covers any mix of exams, subjects and types. Keeping the settings saves picking them again on every visit. Progress is not saved, so the settings hold no study state.

The settings leave out a card limit, a reverse mode, an automatic repeat of the cards to review, and an `Importance` filter. A card limit or an automatic repeat matters little while progress is not saved. Reverse mode does not suit question cards.

**Accepted risks:**
- Every card is written into one page, which grows with the cards. With about 200 cards, the page stays small.
- The settings are kept per browser: a student on another device starts with everything checked.

**Applied in:** `site/flashcards.njk`, `site/index.njk`, `config/flashcards.js`, `site/css/style.css`.

## Site organised by exam

The site covers the AMPCR option of the FWB only. Its content is organised by exam (Théorie, Pratique), then by subject. A lesson or an exercise names its exams and its subject in its front matter, and can belong to both exams. The exams and subjects are the ones of `flashcards.json`. The flashcards have their own page and are not repeated in the subjects. A lesson or an exercise can be turned off with `enabled: false`.

**Why:** students prepare one exam at a time, so the exam and the subject say more than the type of content. One shared list keeps the flashcards and the pages on the same subjects. The switch keeps a page whose topic matters less for now, such as Windows, ready to come back.

**Accepted risks:**
- A page has one URL, so a page of both exams cannot tell which exam the student came from. It shows the subject's steps of both.
- The URL of a page that is turned off stops working.
- Core subjects with no content yet are shown, with a message.

**Applied in:** `config/exams.js`, `config/page-kinds.js`, `eleventy.config.js`, `site/_flashcards/flashcards.json`, `site/_includes/`, `site/index.njk`, `site/theorie.njk`, `site/pratique.njk`, every lesson and exercise.

## End-to-end tests before a deploy

A few Playwright tests run in GitHub Actions on every push, in Chromium only. The deploy waits for them. There is no git hook and no unit test.

**Why:** the pages are checked as a student uses them, which catches broken links, missing files and script errors on every page, new ones included. A git hook would slow each commit and could be bypassed. One browser and few tests keep the suite fast and cheap to maintain.

**Accepted risks:**
- A faulty test blocks every deploy. Running `deploy.sh` by hand on the server bypasses it.
- The tests check a build made by GitHub, and the server builds again, maybe with another Node version.
- A commit pushed in the few seconds between the last check and the deploy is deployed untested.
- The server installs the Playwright package, without a browser.
- The phone layout and other browsers are not tested.

**Applied in:** `tests/`, `playwright.config.js`, `package.json`, `.github/workflows/deploy.yml`.

## Exam results data prepared in Python

The exam results page loads one JSON file per session, written by `data/exam-results/scripts/prepare.py` when the data is updated, and committed with the site. The script cleans and merges the extracted results with the rules of `data/exam-results/rules.json`, through `results.py`, which `stats.py` uses too. It also computes the student view's figures, which no filter changes. The browser only filters and counts. The script runs by hand, like `parse.py` and `stats.py`, not in the build.

**Why:** the page and the statistics each had their own copy of the cleaning rules, in JavaScript and in pandas, and the two could drift. One module applies them now. The browser no longer parses CSV or merges exams, and the 5 data files weigh about 0.9 MB instead of 3.5 MB of CSV. The detailed view's filters combine freely, so its figures cannot all be computed in advance: the browser keeps that part. Running the script by hand keeps Python off the server, so the build and the deploy are unchanged.

**Accepted risks:**
- The data files are generated but committed. A change to `rules.json`, `results.py` or `prepare.py` needs the script run again, or the page shows the old data.
- The data files hold every candidate's grades by matricule, as the CSVs did: the student view looks a matricule up in the browser. The official notifications are public.
- The data files are fetched by a path built in JavaScript, so they are not versioned by `asset_url` (Content-hash cache busting).

**Applied in:** `data/exam-results/scripts/`, `data/exam-results/rules.json`, `site/exam-results/`, `eleventy.config.js` (`json` among the copied extensions), `docs/exam-results/architecture.md`, `docs/exam-results/updating.md`.

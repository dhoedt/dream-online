# Cours d'informatique - DYL

A static website with computer-science lessons and interactive exercises for students, in French.
Topics so far: binary numbers, subnet masks, the OSI model, installing an operating system, plus flashcards for 2 exams, theory and practice, on hardware, software and networking, with keyboard shortcuts in practice.

The site is static: plain HTML, CSS and JavaScript, with no framework and no server-side code. It is built with Eleventy (11ty), installed with npm. Node 22 or later is needed.

## Run

Pages are templates, so they do not open from disk. Run 11ty's dev server, with live reload:

```
npm install      # once, and after each dependency change
npm start        # serves the site from _site/, at the URL it prints
```

AI agents never run the app: no `npm start` and no other server. The user runs it.

## Build

```
npm run build    # builds the deployable site in dist/ from the working tree
```

The build includes uncommitted changes, with no warning.
It adds cache-busting versions to CSS/JS references and writes the build time and commit in the home page footer.
It does not empty `dist/`: delete the folder first to drop files from earlier builds.

## Test

```
npx playwright install chromium    # once, and after each Playwright upgrade
npm test                           # builds the site into _test/ and tests it in a browser
```

The tests also run on GitHub for every push.

## Deploy

A push to `main` deploys the site, once the tests pass. The flow, the server layout and the rollback are in `docs/architecture.md` (Deploy).

## Map

The rules for each folder are in `CONTRIBUTING.md`.

- [site/](site/): the published site, and nothing else.
  - [index.njk](site/index.njk): home page, with links to the exams and the flashcards.
  - [theorie.njk](site/theorie.njk), [pratique.njk](site/pratique.njk): one page per exam, with its lessons and exercises by subject.
  - [resources.njk](site/resources.njk): the resources page.
  - [_includes/](site/_includes/), [_data/](site/_data/): layout, partials, icons and data (not published).
  - [_flashcards/](site/_flashcards/): the flashcard CSV files and their exams and subjects (not published).
  - [lessons/](site/lessons/): one page per lesson.
  - [exercises/](site/exercises/): one page per exercise.
  - [flashcards.njk](site/flashcards.njk): the flashcards page, with its settings screen.
  - [exam-results/](site/exam-results/): the unlisted CESS P results explorer and its data, one CSV per session.
  - [css/](site/css/), [js/](site/js/): shared style and scripts.
- [mockup/](mockup/): static mockups of the site, opened from disk (not published).
- [data/exam-results/](data/exam-results/): the raw exam results data behind the results explorer: official notifications, extraction and statistics (not published).
- [eleventy.config.js](eleventy.config.js), [config/](config/): the 11ty build.
- [tests/](tests/), [playwright.config.js](playwright.config.js): the end-to-end tests.
- [docs/architecture.md](docs/architecture.md): pages, shared code, build, tests and deploy.
- [docs/decisions.md](docs/decisions.md): what is chosen and why.
- [docs/roadmap.md](docs/roadmap.md): planned work, in order.
- [docs/exam-results/](docs/exam-results/README.md): the exam results explorer and its data, a separate project: architecture, updating, metrics, todos.
- [docs/ideas.md](docs/ideas.md): ideas not evaluated yet.

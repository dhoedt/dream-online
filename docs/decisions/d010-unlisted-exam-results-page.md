# D10 — Unlisted exam results page

Taken on 2026-12-18.

The CESS P results explorer from the `dyl-exam-results` project is published at `exam-results/`. It is unlisted: no home page tab links to it, and it asks search engines not to index it. It keeps its own design and inline code instead of the shared layout and stylesheet. Its data is one CSV per session, published next to it with the candidates' registration numbers (matricules) unchanged.

**Why:** the explorer is a complete page with its own design, light and dark modes, and about 180 KB of inline code. The shared stylesheet styles `body`, `main`, `h1` and form controls, so moving it into the layout would mean rewriting it. As a copy, it stays close to its source, and updates are copied over. The matricules are kept so that a candidate can find their own results. The owner confirmed that publishing them is allowed.

**Accepted risks:**
- Unlisted is not private. Anyone with the URL can open the page and download the CSVs. `noindex` only asks search engines to stay away.
- The page and its data are copies: they go stale until they are copied again from `dyl-exam-results`.
- The 5 CSVs add about 3.5 MB to every release.

**Applied in:** `site/exam-results/`, `eleventy.config.js`.

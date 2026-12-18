# D10 — Pages grouped by exam and category

Taken on 2026-11-25.

Each lesson and exercise belongs to one exam (Théorie, Pratique) and one core category (Bases, Hardware, Software, Réseau), set in its front matter as `exam` and `category`. The Leçons and Exercices tabs list the pages by exam, then by category. Groups with no page are hidden. Files stay in `lessons/` and `exercises/`, so URLs do not change.

The exams and the core categories are listed once, in `site/_data/curriculum.json`, with their display order. The flashcards use the same list; `flashcards.json` keeps only what is specific to the cards.

A page that fits both exams goes under the one where it is practised: the subnet lesson and exercise are under Pratique. The exams' extra subjects (Raccourcis clavier) are for flashcards only.

**Why:** students prepare one exam at a time, on the 3 themes the flashcards already use, plus Bases for the prerequisites they share, such as binary. Front matter keeps the grouping in one place per page and leaves URLs and bookmarks intact. Folders per exam and category would have moved every page and put the grouping in the path. One list for exams and categories keeps the pages and the flashcards in step.

**Accepted risks:**
- A page has one exam, so a topic that overlaps both appears under one only.
- A page without a known `exam` or `category` fails the build.

**Applied in:** `site/_data/curriculum.json`, `config/curriculum.js`, `config/flashcards.js`, `site/_data/flashcards.js`, `site/_flashcards/flashcards.json`, `eleventy.config.js`, `site/_includes/partials/page-list.njk`, `site/index.njk`, `site/css/style.css`, the lesson and exercise pages.

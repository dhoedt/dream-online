# Updating the data

How to add a session's results to the explorer.

The data is made from the official notification in `data/exam-results/`. Paths below are relative to the repository root. `<session>` is the session folder name (`2026-2027-1`).

1. Download the notification from the CESS P results page of jurys.cfwb.be while it is listed: the site keeps only the latest session. `data/exam-results/.venv/Scripts/python data/exam-results/scripts/fetch.py --download <pdf url>` saves it to `data/exam-results/fetched/`; for an older session, `find_notifications.py <session>` looks for a copy (`architecture.md`, Finding a notification). The first time, install Playwright in the virtual environment: `data/exam-results/.venv/Scripts/python -m pip install playwright`, then `data/exam-results/.venv/Scripts/python -m playwright install chromium`.
   Put the notification PDF in `data/exam-results/notifications/`, named `CESS-P-<session>-Notification-des-resultats.pdf`. Make its text, with the same name and `.txt`: `pdftotext -raw -enc UTF-8 <pdf> <txt>`.
2. Create `data/exam-results/extracted/<session>/`, then run `python data/exam-results/scripts/parse.py <txt> data/exam-results/extracted/<session>/resultats_extraits.csv`. Check its counts. It stops with an error, and a non-zero exit code, when a line is left unparsed, a subject row has no subject name, or a candidate has no decision or no subjects.
3. Check the section names against the earlier sessions.
   - A section that disappears while a new one shows up with the same courses is a mislabel. Check it against jurys.cfwb.be, including the list of CESS P options (liste des OBG), then add it to `headingCorrections` in `data/exam-results/rules.json` and run `parse.py` again. The page then names the heading as printed. Record the evidence in `docs/exam-results/architecture.md` (Corrections to a notification).
   - A section renamed between sessions goes in `sectionAliases` in `data/exam-results/rules.json`.
   - Subjects with the same grade for every candidate of a section are one exam: they go in `mergedExams` in the same file.
4. Run `data/exam-results/.venv/Scripts/python data/exam-results/scripts/stats.py data/exam-results/extracted/<session>/resultats_extraits.csv data/exam-results/stats/<session>`. The first time, create the virtual environment and install pandas and tabulate in it: `python -m venv data/exam-results/.venv`, then `data/exam-results/.venv/Scripts/python -m pip install pandas tabulate`.
5. Run `data/exam-results/.venv/Scripts/python data/exam-results/scripts/prepare.py`. It writes the page's data, `site/exam-results/data/<session>.json`, for every session in `extracted/`. Never edit those files by hand.
6. Add an entry at the top of the `SESSIONS` list in `site/exam-results/js/core.js`, newest first.

A change to `rules.json`, `results.py` or `prepare.py` needs steps 4 and 5 run again for every session (step 4 once per session, step 5 once).

The page is changed here only, never copied again from `dyl-exam-results`.

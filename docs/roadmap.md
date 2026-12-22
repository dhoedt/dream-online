# Roadmap

Planned work, in order. Lifecycle in `CONTRIBUTING.md` (Ideas and planned work).

The goal is a learning platform for the AMPCR option of the FWB, and only that option. Its exam has 2 parts, Théorie and Pratique, with 2 sessions a year.

## First practice exam

A Théorie exam students can try, with feedback on the questions they fail.

- The questions are in a data file. Each has an id that never changes, its subject, its answer, an explanation and, when there is one, a link to the related lesson.
- A question can be turned off like a page, without being deleted.
- The result shows a score per subject, then the explanation of each failed question.
- The questions are checked for accuracy before they are published.

## Flashcard card review

The flashcards are teaching material and have not been checked. Review every card for accuracy and typos ("dénominatin", "qui se connecte" for "qui se connectent"), then fix them in the spreadsheet and export again.

## Quizzes and local progress

Short quizzes per subject, drawn from the same questions as the exams. Results are saved in the browser, with no account.

## Accounts

Students sign in with their Google account, and their progress follows them across devices.

This needs server-side code and a database, which the "Static site, build tools allowed" decision rules out. Before any code:

- Replace that decision, and choose the backend, the database and the hosting.
- Settle the handling of personal data: what is stored, for how long, how a student deletes it, and consent, since some students may be minors.

## Tracking and leaderboard

- Each student sees the subjects they do best and worst in.
- The teacher sees the same for the whole class.
- The leaderboard is opt-in and shows nicknames.
- Practice scores are never linked to the official exam results.

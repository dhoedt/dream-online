# Agents

Working notes for AI coding agents. The rules for people and agents are in `CONTRIBUTING.md`; this file adds only what an agent needs on top.

## Before you start

- Read `CONTRIBUTING.md` before changing any page or doc, or adding any file.
- Check `docs/decisions.md` before implementing a change. If the change, or an idea, clashes with a decision recorded there, stop and ask.
- `docs/architecture.md` and `docs/decisions.md` are the source of truth. `docs/roadmap.md` and `docs/ideas.md` are plans, never the spec. The exam results project has its own docs in `docs/exam-results/`, which say which of them are plans.

## Where to start

| Task | Read first |
|---|---|
| Add or change a lesson or an exercise | `CONTRIBUTING.md` (Pages), then an existing page of the same kind |
| Change shared behaviour or style | `docs/architecture.md` (Shared code), then `js/common.js`, `css/style.css` or `_includes/` |
| Change the build or the deploy | `docs/architecture.md` (Build, Deploy) |
| Make a choice | `docs/decisions.md`, then add one section |
| Pick up planned work | `docs/roadmap.md`; for the exam results, `docs/exam-results/todos.md` |
| Change the exam results page or its data | `docs/exam-results/README.md` |

## Commands

The commands are in `README.md`. On top of them:

- Ask before running the build or any other verification.
- Never run `deploy.sh`. It resets the clone it runs in to `origin/main`, which discards local changes, and switches the `current` symlink in the folder above the clone.
- `npm install` changes `package-lock.json`; ask before adding or upgrading a package.

## Hard limits

- Content is checked for factual accuracy: lessons are teaching material. Mark anything unverified and ask.
- Everything in `site/` is published, except top-level `_`-prefixed folders; only site files go there.
- No git unless the user asks. That includes read-only use: no `git log`, `show`, `diff`, `blame` or `status` to gather information.

## Until the exam results page is shared

The exam results explorer (`site/exam-results/`) has not been shared with its users yet. Until it is, rename its URL hash keys and values and its other formats freely: old links do not need to keep working. Remove this section once the page is shared; from then on, shared links depend on those keys.

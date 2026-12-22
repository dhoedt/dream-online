# Ideas

Ideas that have not been evaluated yet. Template and lifecycle in `CONTRIBUTING.md`.

## Learning features without an account

### Retry my mistakes

A quiz made only of the questions the student failed.

**Constraints:** it needs the saved results of the quizzes and local progress (`docs/roadmap.md`).

### Exam mode

A practice exam under real conditions: timed, with no feedback until the end.

**Constraints:** the real duration and scoring of each exam must be confirmed.

### Session countdown

The date of the next session on the home page, with a suggested revision schedule.

**Constraints:** the dates must come from an official source and be updated twice a year.

### Practical checklists

Step-by-step tasks for the Pratique exam, which the student does on a real machine and assesses alone. Multiple choice does not test these skills well.

### Troubleshooting scenarios

A fault to diagnose step by step: "the PC does not boot, what do you check first?" Each choice leads to a new situation.

**Cost:** each scenario is a tree of choices to write and check.

### Priority topics

A "what to revise first" guide, based on the exam results.

**Constraints:** it only works if the results are detailed enough to tell subjects apart, which is unconfirmed.

### Report an error

A link on each question and card to report a mistake.

**Constraints:** without server-side code, it can only open an email or an external form.

## Learning features with an account

These need the accounts of `docs/roadmap.md`.

### Spaced repetition

Flashcards come back just before the student is likely to forget them.

**Constraints:** a card needs an id that survives a new export of the spreadsheet. A version saved in the browser would work without an account, on one device.

### Streaks and badges

Rewards for regular work. They encourage every student, while a leaderboard mostly rewards the strongest.

### Class groups

The teacher assigns a quiz to a class and sees who completed it.

**Constraints:** it needs a teacher role.

## Infrastructure

### Server setup with Ansible

Describe the server's setup in an Ansible playbook, so the server can be rebuilt reproducibly.

Today the server is set up by hand: packages, deploy user, the repository clone, the forced command in `authorized_keys`, the nginx site configuration and TLS. None of it is in this repository. A playbook would make it reviewable and repeatable.

**Options, in order of value:**

1. **Documented setup script.** A shell script in the repository that runs the setup steps once. It is the cheapest option for one server and needs no new tool.
2. **Ansible playbook.** It runs over SSH and installs nothing on the server. It describes the desired state, so running it again is safe. It is worth it once there are several servers, or other apps on the same one.

**Cost:** learning Ansible, and keeping the playbook in sync with any manual change made on the server.

### Docker image for the site

Ship the site as a Docker image (an nginx image with `dist/` inside) instead of building it on the server.

**Value:** the same image runs locally and on the server, and the nginx configuration lives in the repository. It would fit if the server starts hosting other Docker apps, behind a shared reverse proxy.

**Constraints:** it adds an image registry (or a build on the server), a container runtime on the server, and a new deploy flow replacing the SSH forced command. For one static site the current pipeline is simpler.

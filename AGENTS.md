# Agent notes

## Workflow

- **Issues:** GitHub Issues in `hashadar/hashadar_website`, via `gh`. Labels: `bug`, `enhancement`, `documentation`, `dependencies`, `github_actions`, plus `ready-for-human` for anything needing HD. Use the Task issue form so there are acceptance criteria.
- **Branches:** feature work targets `develop`; production is `main`; hotfixes branch from `main`. Claude may merge into `develop`. HD merges the single release PR `develop` → `main`. See `docs/DEPLOYMENT.md`.
- **Do not** open feature PRs against `main`.

## Domain docs

Start at `CONTEXT-MAP.md`, then read the `CONTEXT.md` for the area you touch and any relevant ADRs in `docs/adr/`. Use the glossary's terms. If your work contradicts an ADR, say so explicitly.

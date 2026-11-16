# Contributing

How we work on this repository. Setup and commands are in the [README](README.md).

## Zones

The code is split between two owners. Touching the other zone is fine, but tell its owner first.

| Zone | Owner | Main files |
|---|---|---|
| Jeu | Tom | `src/games/`, `src/themes/`, `src/components/skills/`, `src/utils/gameUtils.js`, `src/utils/soundManager.js`, game assets |
| Plateforme | Imran | `src/App.jsx`, `src/hooks/`, `src/services/` (except audio and speech), drawers, modals, profile, i18n, `electron/`, `.github/`, configs |

`src/App.jsx` is shared during the refactoring: agree on a time slot before editing it, so two branches do not rewrite it at once.

## Branches

- Start from `dev`, open the PR to `dev`. `main` only receives `dev` for a release.
- Name: `type/short-topic`, for example `test/characterization-platform`, `refactor/io-adapters`, `docs/debt-platform`.
- One branch = one task. Delete it after the merge.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), one short line in French: `test: ajouter les tests des profils`, `fix: réparer le lint sur dev`. Details go in the PR, not in the commit.

## Pull requests

- Fill the template.
- **Merge only when the CI is green.** GitHub does not block a red merge (DEBT-P-09), so it is a team rule.
- No direct push to `dev` or `main`, no force-push.
- Before changing behavior: a test that freezes the current behavior first (characterization test), then the change.

## Debt

Every problem found goes into [docs/DEBT.md](docs/DEBT.md) with an ID (`DEBT-G-xx` or `DEBT-P-xx`, never reused) and a GitHub issue with the `debt` label. Structural choices go into an ADR in [docs/adr/](docs/adr/README.md).

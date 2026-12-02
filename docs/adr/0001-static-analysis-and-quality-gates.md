# ADR-0001: Static analysis and quality gates in the CI

- **Status**: Accepted
- **Date**: 2026-11-16
- **Deciders**: Imran Nogueira (author), Tom Ostermann (review in the PR)
- **Related**: DEBT-P-06, DEBT-P-08, DEBT-P-09, PR #25

## Context

The subject asks, before the first refactoring is merged, for "quality gates that block the merge" (failing test, lint error, coverage below threshold), "static analysis running in the pipeline", and coverage of new code: every added line covered, at least 80 % of modified lines.

Constraints:

- **Legacy code.** On 16 Nov the project has 23 % line coverage, 14 functions with a cyclomatic complexity above 10 (max 107) and 5.95 % duplication. A gate at the final target (80 % everywhere, zero findings) would block every PR from day one, including the refactorings meant to fix it.
- **School infrastructure.** The repository is private in the Epitech organization. GitHub-hosted runners are disabled (the CI runs on Epitech self-hosted runners), students have no admin rights (no branch rulesets, no app installation, no security settings).
- **Two people, two weeks.** The tools must run with one command, locally and in the CI, with no account to create.

## Decision

1. **Static analysis: ESLint + `eslint-plugin-sonarjs`**, run by `npm run lint:ci`.
   - Legacy code (`src/`): SonarJS findings are warnings, capped at their current count with `--max-warnings` (149 at the time of the decision, lowered since: see the README).
   - New code (`src/services`, `src/hooks`, `src/i18n`, `src/games`, `src/themes`, and `src/platform` since 24 Nov) and tests: SonarJS findings are errors.
   - Two style-only rules are disabled because they conflict with Prettier: `arrow-function-convention`, `file-header`.
2. **Coverage, whole project: ratchet thresholds** in `vitest.config.js`, set to the measured level rounded down (23 / 23 / 16 / 17 %). They only go up.
3. **Coverage, new code:** 80 % per folder created by the refactoring (`vitest.config.js`), and a **diff coverage** check on pull requests (`scripts/diff-coverage.mjs`): 100 % of the executable lines of a new file in `src/`, 80 % of the executable lines touched in an existing file.
4. **Duplication:** jscpd, at most 6 % (lowered to 2 % on 25 Nov; `npm run duplication`), the same tool as `npm run metrics`.
5. **Dependencies:** `npm audit --omit=dev --audit-level=high` (`npm run audit:prod`).

## Options considered

| Option | For | Against |
|---|---|---|
| **ESLint + SonarJS** (chosen) | Runs locally and in the CI with the existing `npm run lint`, no account, no server. Rules map to our debt: cognitive and cyclomatic complexity, duplicated strings, uncontrolled `Math.random` (DEBT-G-12). Severity can differ between legacy and new code | Fewer rules than SonarQube; no dashboard or history (our history is `npm run metrics` and `docs/metrics/`) |
| CodeQL | Strong security analysis, native to GitHub | On a private repository it needs GitHub Advanced Security, which the organization would have to enable; needs admin rights to see results; mostly security, little on maintainability, which is our main debt |
| SonarCloud | Full SonarQube rules, quality gate on new code, dashboard | Needs an external account and the SonarCloud GitHub App installed on the organization (no admin rights); sends the code to a third party; adds a second source of truth next to the CI |
| ESLint only (no plugin) | Already there | `js.configs.recommended` reports 0 problem on code with a function of complexity 107: it does not see the debt |

For coverage:

| Option | For | Against |
|---|---|---|
| **Ratchet + per-folder 80 % + diff coverage** (chosen) | Never blocks the work on legacy code, never lets it get worse, applies the subject's rule exactly where code changes | Three mechanisms to explain; the diff script is our own code |
| One global 80 % threshold | Simple | Red on every PR until the end of the project: the team would learn to ignore it |
| Third-party diff coverage (Codecov, `diff-cover`) | Maintained by others, PR comments | Codecov needs an app installed on the organization; `diff-cover` adds Python to a Node project. Our script is 100 lines and unit-tested |

## Consequences

- A red CI now means something precise: a test fails, new code is not covered, a new smell appeared, duplication grew, or a shipped dependency has a known high vulnerability.
- **Each refactoring PR that improves a number must tighten the matching ratchet in the same PR** (raise coverage thresholds, lower `--max-warnings`). Otherwise the gain can be lost silently.
- Known limits, written in the debt register:
  - the gates do not block the merge technically, because branch protection needs admin rights (DEBT-P-09);
  - Prettier does not check legacy files yet (DEBT-P-06);
  - `npm run audit:prod` cannot see `electron`, which is declared as a dev dependency but shipped in the `.exe` (DEBT-P-08);
  - `scripts/` is outside the coverage report: `scripts/diff-coverage.mjs` is unit-tested (`tests/unit/diffCoverage.test.js`) but its command-line entry point (git and file reading) is not.
- To undo: remove the steps from `.github/workflows/ci.yml` and the `thresholds` block from `vitest.config.js`. No data or runtime code depends on them.

## What

<!-- One or two sentences: what this PR changes. -->

## Why

<!-- Debt item (DEBT-G-xx / DEBT-P-xx), Notion task or feature. -->

## Metrics before / after

<!-- Required for a refactoring or a performance change: the gain must be measured.
     Run `npm run metrics` on `dev` and on this branch (or read docs/metrics/latest.md), and fill only the rows that move. -->

| Metric | Before (`dev`) | After (this PR) |
|---|---|---|
| Lines of the main file touched | | |
| Lint warnings (`npm run lint`) | | |
| Line coverage (`npm run coverage`) | | |
| Diff coverage (`npm run coverage:diff`) | | |

## How to check

<!-- Commands or steps to see it working. -->

## Checklist

- [ ] Branch starts from `dev`, PR targets `dev`
- [ ] One change only: a refactoring, a fix or a feature, not several (split otherwise)
- [ ] Tests added or updated (new code: 100 %, changed lines: 80 %)
- [ ] `npm run lint:ci`, `npm run format:check` and `npm run coverage` pass locally
- [ ] `docs/DEBT.md` updated if a debt item is opened, tested or fixed
- [ ] `CHANGELOG.md`: one line under « Unreleased »
- [ ] ADR added in `docs/adr/` if this is a structural choice

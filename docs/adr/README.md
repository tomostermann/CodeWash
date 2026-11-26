# Architecture Decision Records

An ADR records **one** design decision: the context, what we chose, what we rejected and why, and what it costs. They answer the question "why is it like this?" for the team that comes after us.

## Rules

- One file per decision: `NNNN-short-title.md`, numbered in order, never renumbered (one exception: 0004 had the number of 0002).
- An accepted ADR is not rewritten: only its status line, and a dated note saying a planned step was done, may follow progress. If the decision changes, write a new ADR and mark the old one `Superseded by ADR-NNNN`.
- Link the ADR from the pull request that applies it, and from `docs/DEBT.md` when it creates or settles a debt item.

## Template

```markdown
# ADR-NNNN: Title

- **Status**: Proposed | Accepted | Superseded by ADR-NNNN
- **Date**: YYYY-MM-DD
- **Deciders**: names
- **Related**: DEBT-x-NN, PR #NN

## Context

What problem, which constraints (subject, school infrastructure, legacy code, time).

## Decision

What we do, concretely (files, commands, rules).

## Options considered

| Option | For | Against |
|---|---|---|

## Consequences

What gets better, what it costs, what we must watch, and how to undo it.
```

## Index

Each ADR settles or frames debt items of [`docs/DEBT.md`](../DEBT.md); the register links back in its « Decisions (ADR) » section.

| ADR | Title | Debt items | Status |
|---|---|---|---|
| [0001](0001-static-analysis-and-quality-gates.md) | Static analysis and quality gates in the CI | DEBT-P-06, P-08, P-09 | Accepted |
| [0002](0002-audio-adapter.md) | Audio goes through one adapter | DEBT-G-11 (fixed), G-07 | Accepted |
| [0003](0003-io-adapters.md) | Clock, random and storage go through injected adapters | DEBT-P-12, P-19, G-12 | Accepted |
| [0004](0004-speech-adapter.md) | Speech recognition goes through one adapter | DEBT-G-03 | Accepted |
| [0005](0005-split-app-into-hooks.md) | Split `App.jsx` into platform hooks, keep the save format | DEBT-P-10, P-11, P-12 | Accepted |
| [0006](0006-in-house-i18n.md) | A small in-house i18n, languages found from their folder | Mission Translation | Accepted |
| [0007](0007-theme-manifests.md) | One manifest per theme, checked when the game loads | DEBT-G-13 (themes part) | Accepted |
| [0008](0008-performance-budget.md) | A performance budget, checked by `npm run perf` | Mission Improve performance | Accepted |
| [0009](0009-mini-game-registry.md) | Mini-games live in a registry, one folder per game | DEBT-G-09, mission New game | Accepted |

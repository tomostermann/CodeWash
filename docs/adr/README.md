# Architecture Decision Records

An ADR records **one** design decision: the context, what we chose, what we rejected and why, and what it costs. They answer the question "why is it like this?" for the team that comes after us.

## Rules

- One file per decision: `NNNN-short-title.md`, numbered in order, never renumbered.
- An accepted ADR is not rewritten. If the decision changes, write a new ADR and mark the old one `Superseded by ADR-NNNN`.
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

| ADR | Title | Status |
|---|---|---|
| [0001](0001-static-analysis-and-quality-gates.md) | Static analysis and quality gates in the CI | Accepted |
| [0002](0002-audio-adapter.md) | Audio goes through one adapter | Accepted |
| [0003](0003-io-adapters.md) | Clock, random and storage go through injected adapters | Proposed |

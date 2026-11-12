# Metrics

`npm run metrics` measures the health of `src/` so we can prove the cleanup made things better, not just different.

```bash
npm run metrics                       # docs/metrics/latest.{md,json}, with a Δ column vs the baseline
npm run metrics -- --no-build         # same, without the bundle step
npm run metrics -- --label baseline   # rewrite the baseline (only on the legacy-baseline code)
```

Takes about 3 s. The build runs in a temp folder, so `dist/` is not touched.

## What is measured

| Metric | Tool | Why |
|---|---|---|
| Files, lines, files > 300 lines | Node | Size of the hotspots |
| Cyclomatic complexity per function (avg, max, > 10) | ESLint `complexity` | Branching = paths to test |
| Functions > 50 lines | ESLint `max-lines-per-function` | Functions doing too much |
| Lint errors/warnings | ESLint, project config | Basic hygiene |
| Duplication % and clones | jscpd (min 50 tokens) | Copy-paste debt |
| Modules, imports, cycles, orphans, fan-in/fan-out | madge | Coupling, dead files |
| Side-effect calls (`Math.random`, `localStorage`, timers, `Audio`, `console`, dates, speech) | regex count | What must go behind adapters before testing |
| JS/CSS bundle size (raw and gzip), `dist/` size, build time | Vite build | Performance feature |
| `public/assets` size by folder | Node | Performance feature (audio weight) |
| Test files, coverage | `coverage/coverage-summary.json` if present | Safety net. Vitest must use the `json-summary` reporter |

## Baseline

Measured on the `legacy-baseline` code (`src/` identical to tag `legacy-baseline`, 12 Nov 2026). Full report: [`baseline.md`](baseline.md).

| Metric | Baseline |
|---|---:|
| Source files / lines | 24 / 6,962 |
| Files > 300 lines | 7 |
| Functions / average complexity | 385 / 2.85 |
| Max complexity | 107 (`SkillCard`) |
| Functions with complexity > 10 | 14 |
| Functions > 50 lines | 23 |
| Lint errors / warnings | 0 / 0 |
| Duplication | 5.95 % (9 clones) |
| Cycles / orphan modules | 0 / 2 |
| Side-effect calls | 156 |
| Tests / coverage | 0 / n/a |
| JS bundle | 354 KB (99 KB gzip) |
| `dist/` | 241 MB |
| `public/assets` | 241 MB, of which sounds 200 MB |

### What it says

- **Complexity is concentrated**: `SkillCard` alone has complexity 107 over 611 lines; `App` is one 1,172-line function; `handleSuccessHit` is 268 lines. The average (2.85) looks fine only because the many small JSX callbacks dilute it.
- **Lint is green but blind**: 0 errors with the current config, which has no complexity or size rules and ignores `electron/`.
- **Duplication is mostly dead code**: the 2 largest clones (214 lines) are `MenuDrawer.jsx` vs the never-imported `MenuDrawer_old.jsx`. Deleting it removes most of the 5.95 %.
- **No tests at all**, and 156 direct side-effect calls (35 `Math.random`, 30 `localStorage`, 30 timers) that tests would have to control.
- **Weight is audio, not code**: the JS is 99 KB gzip, but `dist/` is 241 MB because of 200 MB of `.wav`, of which the 4 biggest BGM tracks are 164 MB.

## Targets for the end of the project

To be agreed with Imran; first proposal:

| Metric | Target |
|---|---|
| Max complexity | ≤ 20 |
| Functions > 50 lines | ≤ 10 |
| Duplication | < 3 % |
| Orphan modules | 0 |
| Line coverage on game rules (`utils/`, `games/`) | ≥ 80 % |
| `dist/` | < 50 MB |

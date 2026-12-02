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

Set on 12 Nov, measured on 25 Nov ([`latest.md`](latest.md)). Why the missed ones are missed: [`DEBT.md`](../DEBT.md#code-health-before-and-after).

| Metric | Target | 25 Nov |
|---|---|---|
| Max complexity | ≤ 20 | 76, missed |
| Functions > 50 lines | ≤ 10 | 20, missed |
| Duplication | < 3 % | 0.99 %, met |
| Orphan modules | 0 | 2, missed |
| Line coverage on game rules (`utils/`, `games/`) | ≥ 80 % | 98.3 % / 100 %, met |
| `dist/` | < 50 MB | 241 MB, missed |

## Performance

`npm run perf` starts the real game in Electron and measures it from the outside, so the same script measures any version without changing the game.

```bash
npm run perf                              # legacy-baseline against the working tree, docs/metrics/perf-latest.{md,json}
npm run perf -- --base dev                # any tag, branch or commit as the reference
npm run perf -- --ref dev --label before  # ... or as the measured version, in another report
npm run perf -- --runs 15 --cpu 1 --label fast   # more launches, processor at full speed
npm run perf -- --offline --label offline        # Internet cut
```

Both versions are built in a temp folder (`dist/` is not touched) and launched **in turn, in the same session**: same machine, same settings, same network. 9 launches of each take about 5 minutes. Each opens a window for about 15 s: do not close or minimise it.

| Metric | How | Why |
|---|---|---|
| Window visible | Electron `isVisible`, checked every 4 ms | « Did I press the right button? » |
| First contentful paint | Performance API (`paint` entry) | First moment something is on screen |
| Blank window | First paint − window visible | What the loading screen must fill |
| Menu ready | A button of the game exists, nothing covers the game (loading screen), every `<img>` in the window is loaded, two frames later, never before the first paint | The player can play |
| Files loaded at startup | Session `webRequest`, size on disk, before the first click (no music yet) | Weight of the menu |
| Requests to the Internet | Session `webRequest` | The desktop game should not need the network |
| DOM nodes, images | Page count | Work given to the browser |
| Processor at rest | Time given by the system to the page and to the drawing process (`app.getAppMetrics`), 3 s without touching anything. 100 % = one full core | Heat, battery, slow computers; sees the work of `blur` and shadows, which the frames do not |
| FPS, slow frames | `requestAnimationFrame`, 3 s at rest, then 8 clicks on the next card (each one checked). Slow = longer than 1.5 screen intervals | Smoothness of the menu |

Times are counted from the start of the process. Every launch uses an empty profile. The first launch of each version is not counted.

**Verdict**: Mann-Whitney test on all the launches, p < 0.01: stricter than the usual 0.05 because 16 metrics are compared at once, a compromise and not a full correction (Bonferroni would be 0.0006: weight, DOM nodes and images still pass it, « menu ready » does not). Fewer than 6 launches cannot conclude, so they are refused. « Not conclusive » does not mean « no difference »: measure more launches. A first version of this script compared the ranges (min–max) instead; it hid the gap on « menu ready » shown in `perf-first.md`, and saw less and less as launches were added. That gap is fragile all the same: +84 ms over 9 launches (p = 0.0036), +47 ms and not conclusive in a second run of 6 (24 Nov, not kept). One launch of that run took 3.9 s instead of 0.8 s: this is why medians and ranks are used.

**Budget**: the report says if the measured version meets the limits of [ADR-0008](../adr/0008-performance-budget.md), and the command exits with 1 when it does not.

Reports kept: `perf-first` (received version → `dev` before the performance work), `perf-startup-weight`, `perf-loading-screen`, `perf-menu-renders` (each pull request against `dev`), `perf-at-rest` (received version → `dev`, first report with the processor), `perf-aura-glow` (`dev` → still auras), `perf-closed-drawers` (`dev` → paused drawers), `perf-carousel` (`dev` → cards without transition), `perf-latest` (received version → last measure).

**Processor slowed down 4 times** by default (`Emulation.setCPUThrottlingRate`, the slider of the dev tools): the machine used here shows almost every frame on time, the players do not have that machine. A reference loop is timed in the page and written in the report as proof (about 110 ms at full speed, 460 ms slowed down).

Limits, to keep in mind when reading the numbers:

- one Mac; the target platform is Windows and nothing was measured on it. Never compare with another computer;
- the slowdown applies to the page only, not to the disk, the graphics card or the start of Electron. It was checked active when the page is parsed, not in the first milliseconds before;
- the network is in the times: the style sheet waits for Google Fonts before the first paint, in both versions;
- frames are counted by the page: the work of the graphics card alone (`blur`, `backdrop-filter`) is not in them. « Processor used to draw » shows what it costs the processor, not how busy the graphics card is;
- the processor at rest is measured at full speed: slowed down, Chromium keeps the processor busy waiting and the page read 94.6 % in both versions (24 Nov, not kept);
- CSS background images are in the weight but « menu ready » does not wait for them, and it cannot be earlier than the end of page parsing;
- mobs and auras are drawn at random: the weight at startup moves by about 1.5 MB between launches, and the processor used to draw changes a lot with the auras on screen;
- frames are counted about 3.5 s later than in the reports made before the processor was measured (`perf-first` to `perf-latest`): compare the frames inside one report;
- every version is built with the dependencies installed today;
- not run in the CI: the shared runner has no screen and its speed changes too much.

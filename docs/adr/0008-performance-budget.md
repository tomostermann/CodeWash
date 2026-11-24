# ADR-0008: A performance budget, checked by `npm run perf`

- **Status**: Accepted
- **Date**: 2026-11-24
- **Deciders**: Imran
- **Related**: mission Improve performance, DEBT-P-28, DEBT-P-29, PR #80 to #85

## Context

The subject asks for an instant startup, a snappy menu, and measures. Four pull requests improved the startup and the menu, and one earlier pull request made the startup five times heavier without anyone seeing it (2.9 → 15.6 MB, one GIF used as an icon, #75). Nothing said what « fast enough » means, so nothing could be refused.

Constraints: the shared CI runner has no screen and its speed changes; the only machine measured is a recent Mac, much faster than the players' computers; nothing is measured on Windows, the target platform.

## Decision

The median of `npm run perf` (9 launches, processor slowed down 4 times, network on) must stay under these limits. `BUDGET` in `scripts/perf/stats.mjs` holds them; the report has a « Budget » table and the command exits with 1 when a limit is passed.

| Metric | Limit | Received version | 24 Nov |
|---|---:|---:|---:|
| First contentful paint (ms) | 500 | 764 | 384 |
| Menu ready (ms) | 800 | 764 | 709 |
| Blank window (ms) | 150 | 463 | 80 |
| Files loaded at startup (MB) | 3 | 2.6 | 2.2 |
| Requests to the Internet | 1 | 4 | 1 |
| Processor used to draw, menu at rest (%) | 70 | 91 | 49 |
| Slow frames, menu at rest (%) | 1 | 0 | 0 |
| Slow frames, carousel moving (%) | 2 (5 until the auras) | 2 | 0.4 |

Numbers: [`docs/metrics/perf-latest.md`](../metrics/perf-latest.md); the processor and the carousel of 24 Nov come from [`perf-aura-glow.md`](../metrics/perf-aura-glow.md), the received value of the processor from [`perf-at-rest.md`](../metrics/perf-at-rest.md). Both limits came with DEBT-P-30: the processor is new, the carousel is lowered from 5. The limits were chosen **after** measuring: from 13 % (menu ready) to 88 % (blank window) above the median of the day, so that the noise between launches does not fail the check; no margin for the requests to the Internet, which do not vary. The first paint and the blank window stay well under the received version. In other conditions (`--cpu`, `--offline`) the report says « not judged ». They are limits not to pass again, not a target reached by chance. Like the other ratchets (ADR-0001), they are lowered by the pull request that does better, never raised without an entry in `DEBT.md`.

Run it in every pull request that touches the startup, the menu, the assets or the dependencies, and put the result in the description.

## Options considered

| Option | For | Against |
|---|---|---|
| **Limits checked by a local command** (chosen) | Same tool as the before / after measures; exits with an error; one place for the numbers | Someone must run it |
| Same limits in the CI | Cannot be forgotten | No screen, speed of the shared runner changes: red for nothing, then ignored |
| Only a limit on the bundle size, in the CI | Stable, fast | The bundle was never the problem: 116 kB gzip (`npm run build`, 24 Nov) against 12 MB for one image |
| Lighthouse scores | Known tool | Made for web pages served over a network; does not see the Electron window |

## Consequences

- An icon of 12 MB is now seen: on the report made before this work ([`perf-first`](../metrics/perf-first.md)), 5 of the 7 limits fail, the weight first (15.6 MB).
- The absolute times only compare runs of the same machine. On another computer, compare two versions, do not read the limits.
- The delay before the menu is ready hardly moved since the received version (764 → 709 ms, not conclusive): the gain is what the player sees meanwhile. What is left is the first drawing of the game, one block (`docs/architecture-current.md`, section 4).
- Not covered: Windows, the load of the graphics card itself (only its cost for the processor is measured), the first opening of a drawer ([measures](../metrics/drawers-opening.md)).
- To undo: remove `BUDGET` and the last lines of `scripts/perf.mjs`.

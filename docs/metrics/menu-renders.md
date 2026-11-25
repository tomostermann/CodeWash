# What the menu draws again, 24 Nov 2026

Time spent by React, per gesture. React profiling build, Electron 39.8.5 with real mouse events, Apple M4 Pro, processor slowed down 4 times, 6 launches of each version in turn. Median (min–max), in ms. One-off probe, not kept in the repository.

- **before**: `dev` (`9d0c078`)
- **after**: `React.memo` on `MenuDrawer`, `CosmeticsDrawer` and `GlobalStyles`
- **settings too**: an experiment, the closed `SettingsDrawer` frozen as well (not kept)

| Gesture | Renders | before | after | settings too |
|---|---:|---:|---:|---:|
| At rest, 4 s | 0 | 0 | 0 | 0 |
| 20 mouse moves, no button | 0 | 0 | 0 | 0 |
| 5 presses on the centre card | 11 | 68 (66–70) | 32 (27–33) | 25 (23–27) |
| 5 clicks on the next card | 19 | 84 (82–92) | 38 (38–46) | 35 (35–35) |
| 1 drag | 4 | 14 (11–15) | 7 (5–9) | 6 (4–6) |
| Open the settings, first time | 2 | 13 (12–15) | 10 (8–15) | 12 (11–13) |
| Open the settings, second time | 2 | 7 (6–8) | 4 (3–4) | 4 (3–4) |
| Volume slider, 10 steps | 10 | 66 (63–69) | 38 (36–40) | 40 (40–48) |
| Open the achievements | 2 | 8 (6–9) | 8 (6–10) | 7 (6–9) |

- Every render of `App` drew the whole game again. The closed drawers and the style sheet were more than half of it, for nothing.
- Same number of renders, each one cheaper: the gestures still update the state of `App`.
- Not done: `SettingsDrawer`. It needs stable functions from `usePersistence` (the save); per series of gestures, the experiment goes from 7 ms gained to 2 ms lost.
- Not done: the 7 skill cards, drawn at every render (`SkillCard`, Game zone).
- A render already lasted less than one frame at 120 Hz (about 7 ms before): do not expect to see the difference on this machine.

With `npm run perf` (9 launches each, [`perf-menu-renders.md`](perf-menu-renders.md)): frame rates and times not conclusive.

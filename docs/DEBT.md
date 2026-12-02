# Debt register

Every known problem in the legacy code, before anything is fixed. Code map: [`architecture.md`](architecture.md). Numbers: [`metrics/baseline.md`](metrics/baseline.md). Baseline: tag `legacy-baseline`.

## How to use this file

- **One entry = one problem.** It gets an ID, a GitHub issue (label `debt` + zone), a test that shows it, then a fix.
- **IDs**: `DEBT-G-xx` for the Jeu zone (Tom), `DEBT-P-xx` for the Plateforme zone (Imran). Numbers are never reused.
- **Status**: `open` → `tested` (a test reproduces it) → `fixed` (test green, merged) / `wontfix` (with a reason).

### Entry format

```md
### DEBT-G-00: short title
- **Where**: `path/file.js:line`
- **Category**: bug | security | performance | maintainability | testability | dead code | tooling | legal | docs
- **Severity**: high | medium | low   (= impact)
- **Likelihood**: high | medium | low
- **Risk**: impact × likelihood, from 1 to 9
- **Priority**: P1 | P2 | P3
- **Effort**: S (< 1 h) | M (< 1 day) | L (more)
- **Impact**: what the player or the team actually suffers
- **Evidence**: how to see it (steps, grep, metric)
- **Plan**: test first, then fix
- **Issue**: #
- **Status**: open
```

### Severity scale

| Severity | Meaning |
|---|---|
| high | Broken feature, data loss, security hole, or blocks the planned work |
| medium | Wrong behavior in some cases, or blocks testing/refactoring |
| low | Cost to read or maintain, no visible effect for the player |

### Likelihood scale

How likely the item hurts players or the team **during the project** (until 27 Nov) if we leave it as is.

| Likelihood | Meaning |
|---|---|
| high | Already happening, or certain to be hit by the planned work (features, refactoring) |
| medium | Happens in some flows or depends on something not verified yet |
| low | Only if someone touches that code, which nothing planned requires |

### Risk and priority

Risk = impact × likelihood, with low = 1, medium = 2, high = 3. Priority follows the risk: **P1** for 6–9, **P2** for 3–4, **P3** for 1–2. Effort does not change the priority; it only orders items inside a phase of the [attack plan](#attack-plan).

## Summary

| ID | Title | Category | Impact | Likelihood | Risk | Priority | Effort | Issue | Status |
|---|---|---|---|---|---:|---|---|---|---|
| DEBT-G-01 | UI and mob sounds never play | bug | high | high | 9 | P1 | S | #1 | fixed |
| DEBT-G-02 | BGM `.wav` files are too heavy | performance | medium | high | 6 | P1 | M | #3 | open |
| DEBT-G-03 | Speech recognition unverified in Electron | bug | high | medium | 6 | P1 | M | #7 | tested |
| DEBT-G-04 | Memory game match/mismatch sounds point to missing files | bug | medium | high | 6 | P1 | S | #9 | fixed |
| DEBT-G-05 | 3 of 4 themes have missing images | bug | high | high | 9 | P1 | S | #10 | fixed |
| DEBT-G-06 | Mob sound mapping incomplete | bug | low | high | 3 | P2 | S | #11 | fixed |
| DEBT-G-07 | Missing assets fail silently | maintainability | medium | high | 6 | P1 | S | #12 | tested |
| DEBT-G-08 | 32 asset paths point to files that do not exist | tooling | medium | high | 6 | P1 | S | #13 | tested |
| DEBT-G-09 | `SkillCard` holds every mini-game | maintainability | high | high | 9 | P1 | L | #14 | fixed |
| DEBT-G-10 | `SkillCard` timers are never cleared | bug | medium | medium | 4 | P2 | M | #15 | tested |
| DEBT-G-11 | `SkillCard` plays audio without `soundManager` | maintainability | low | medium | 2 | P3 | S | #16 | fixed |
| DEBT-G-12 | Randomness cannot be controlled in game rules | testability | medium | high | 6 | P1 | M | #17 | fixed |
| DEBT-G-13 | `gameData.jsx` mixes content, assets and config | maintainability | medium | high | 6 | P1 | M | #18 | open |
| DEBT-G-14 | Dead code in the Jeu zone | dead code | low | low | 1 | P3 | S | #19 | open |
| DEBT-G-15 | `PhantomEvent` reads clock and storage directly | testability | low | low | 1 | P3 | S | #20 | fixed |
| DEBT-G-16 | Origin and license of game assets undocumented | legal | medium | medium | 4 | P2 | M | #21 | open |
| DEBT-G-17 | Math subtraction can ask for a negative answer | bug | medium | medium | 4 | P2 | S | | tested |
| DEBT-G-18 | Reading list "8 letters" holds a 9-letter word and a phrase | bug | low | medium | 2 | P3 | S | | tested |
| DEBT-G-19 | Spy theme shows the Minecraft background | bug | medium | high | 6 | P2 | S | | fixed |
| DEBT-P-01 | Errors swallowed on first launch | bug | low | high | 3 | P2 | S | #2 | fixed |
| DEBT-P-02 | No Content-Security-Policy in Electron | security | medium | low | 2 | P3 | S | #4 | open |
| DEBT-P-03 | `electron/` excluded from lint | tooling | low | medium | 2 | P3 | S | #5 | fixed |
| DEBT-P-04 | Public release on every push to `main` | tooling | medium | high | 6 | P1 | S | #6 | fixed |
| DEBT-P-05 | CI on Node 20, project on Node 24 | tooling | low | medium | 2 | P3 | S | #8 | fixed |
| DEBT-P-06 | Legacy code not covered by the format check | tooling | low | low | 1 | P3 | S | #35 | open |
| DEBT-P-07 | Windows build has no runner | tooling | medium | high | 6 | P1 | M | #36 | open |
| DEBT-P-08 | Vulnerable Electron and build tooling | security | high | medium | 6 | P1 | M | #37 | open |
| DEBT-P-09 | Merge on red CI is not technically blocked | tooling | medium | medium | 4 | P2 | S | #38 | accepted |
| DEBT-P-10 | Switching profile overwrites the new profile's stats and cosmetics | bug | high | high | 9 | P1 | S | #39 | fixed |
| DEBT-P-11 | `App.jsx` holds all the state and the battle logic | maintainability | high | high | 9 | P1 | L | #40 | fixed |
| DEBT-P-12 | Same save key parsed in 4 places, no schema version | maintainability | medium | high | 6 | P1 | M | #41 | fixed |
| DEBT-P-13 | Timers in effects are never cleared | bug | low | medium | 2 | P3 | S | #42 | fixed |
| DEBT-P-14 | Volumes are not saved between launches | bug | low | high | 3 | P2 | S | #43 | fixed |
| DEBT-P-15 | 28 `console.*` calls in `App.jsx` | maintainability | low | low | 1 | P3 | S | #44 | fixed |
| DEBT-P-16 | Dead code in the Plateforme zone | dead code | low | high | 3 | P2 | S | #45 | fixed |
| DEBT-P-17 | `GlobalStyles.jsx` is CSS in a JS string | maintainability | low | low | 1 | P3 | M | #46 | accepted |
| DEBT-P-18 | `generateChallenge` repeats the game type chain of `SkillCard` | maintainability | medium | high | 6 | P1 | M | #47 | fixed |
| DEBT-P-19 | Login date logic copied instead of calling `recordLoginDate` | testability | low | high | 3 | P2 | S | | fixed |
| DEBT-P-20 | Misleading comment on badge tiers | docs | low | medium | 2 | P3 | S | #48 | fixed |
| DEBT-P-21 | Stray comma on profile cards | bug | low | high | 3 | P2 | S | #49 | fixed |
| DEBT-P-22 | Icon-only buttons have no accessible name | bug | medium | medium | 4 | P2 | S | #50 | open |
| DEBT-P-23 | Bug report window is empty | bug | low | medium | 2 | P3 | S | #51 | open |
| DEBT-P-24 | Reset keeps the profile's cosmetics | bug | low | medium | 2 | P3 | S | #52 | tested |
| DEBT-P-25 | Difficulty 2 unlocks before the level 20 boss is beaten | bug | low | high | 3 | P2 | S | #53 | tested |
| DEBT-P-26 | Parental check is a quiz any child can pass | security | medium | medium | 4 | P2 | M | #54 | tested |
| DEBT-P-27 | Boss toast shows the boss level, not the level reached | bug | low | high | 3 | P2 | S | #55 | tested |
| DEBT-P-28 | Dragging a card cancels itself when released on the card | bug | medium | high | 6 | P1 | S | none | fixed |
| DEBT-P-29 | Every gesture of the menu draws the closed drawers again | performance | low | high | 3 | P2 | S | none | fixed |
| DEBT-P-30 | The glow of the auras is drawn again at every frame | performance | medium | high | 6 | P1 | S | none | fixed |
| DEBT-P-31 | Closed drawers keep their animations running | performance | low | high | 3 | P2 | S | none | fixed |
| DEBT-P-32 | Border and glow of the cards are painted at each frame of a carousel step | performance | low | high | 3 | P2 | S | none | fixed |

## Risk matrix

Impact (rows) × likelihood (columns). Top right = treat first.

| Impact ↓ / Likelihood → | low | medium | high |
|---|---|---|---|
| **high** | | G-03, P-08 | **G-01, G-05, G-09, P-10, P-11** |
| **medium** | P-02 | G-10, G-16, G-17, P-09, P-22, P-26 | G-02, G-04, G-07, G-08, G-12, G-13, G-19, P-04, P-07, P-12, P-18, P-28, P-30 |
| **low** | G-14, G-15, P-06, P-15, P-17 | G-11, G-18, P-03, P-05, P-13, P-20, P-23, P-24 | G-06, P-01, P-14, P-16, P-19, P-21, P-25, P-27, P-29, P-31, P-32 |

Reading it:

- **Top right (risk 9)**: two bugs every player sees today (no sounds, broken themes) and `SkillCard`, which every game change and the Trivia feature have to go through.
- **Medium × high (risk 6)**: mostly what blocks the safety net (no way to control randomness, no asset check, errors swallowed) and the 241 MB build. P-04 is here because every merge on `main` publishes a public release.
- **Bottom left**: dead code and testability of rarely touched code. Cheap, but nothing breaks if it waits.
- Plateforme triage rated on 16 Nov (P-10 to P-22). The profile switch bug is now **P-10**, confirmed by a test: data loss on every switch, so top right. **P-11** (`App.jsx` holds everything) sits there too: every feature goes through it.
- P-23 to P-27 added on 18 Nov. P-24 to P-27 were found by the second batch of characterization tests (rename, reset, progression, parental check). None is top right: they are frozen by a test and wait for the refactor of `App.jsx`.

## Attack plan

The order follows the protocol: freeze behavior with tests, isolate I/O, then treat hotspots, then finish. Inside a phase, P1 before P2, cheap before expensive.

### Phase 0: stop the bleeding (12–13 Nov)

| Item | Why now |
|---|---|
| P-04 | One-line workflow change; until then every merge to `main` publishes a public release. |
| P-05 | Same file, same PR. |
| G-08 (asset existence test) | First test of the suite. Cheap, no refactoring needed, and it proves G-01, G-04, G-05 and G-06 automatically. |

### Phase 1: pre-wash, characterization tests (13–16 Nov)

Freeze what works before touching it. The critical flows, picked from the matrix and the metrics:

1. **Battle loop**: answer → damage → mob HP → kill → XP → level up → badges (`handleSuccessHit`, `gameUtils` formulas). Highest complexity in `App.jsx`, and every game feeds into it.
2. **Persistence and profiles**: load, save, switch, reset (`App.jsx` loaders). Data loss risk, and the profile switch bug.
3. **Challenge generation per game**: math, reading, writing (`gameUtils`, `generateChallenge`). Tested on ranges and shapes until randomness is injectable (G-12).
4. **Mini-games in `SkillCard`**: memory, Simon, writing, with fake timers. Needed before splitting `SkillCard` (G-09).

The pure formulas in `gameUtils.js` (damage, HP, XP) come first: no mocks needed.

### Phase 2: directed jet, separate rules from I/O (16–18 Nov)

| Item | What |
|---|---|
| G-12, G-15 | Clock, random and storage adapters (Imran), injected into `gameUtils` and `PhantomEvent`. |
| G-07, G-11, G-03 | Audio and speech adapters (Tom): one way to play sounds, dev-mode warnings, speech checked in Electron with a fallback if needed. |
| G-01, G-04, G-05, G-06 | Quick fixes, now covered by the asset test: move sound folders, fix memory sounds, add the missing theme images. Visible for the mid-term demo. |

### Phase 3: hotspots (18–24 Nov), together with the features

| Item | Linked feature |
|---|---|
| G-09, G-10 | Split `SkillCard` into `src/games/<game>/` with a registry, clear timers on the way. Trivia is then one new game. |
| G-13 | Split `gameData.jsx`; themes move to `src/themes/` with a contract test. New themes plug into it. |
| P-11, P-12, P-10 | Extract battle and persistence logic from `App.jsx` (Imran). Needed for translation. |
| G-02 | Compress the BGM; measured with `npm run metrics`. Part of Improve performance. |

### Phase 4: finishing (25–27 Nov)

G-14 dead code, G-16 asset inventory, P-01, P-02, P-03, remaining P3 items; final `npm run metrics` against the baseline; this register becomes the list of residual debt for the next team.

## Residual debt, for the next team

Checked against the code on 27 Nov: 51 entries, 29 fixed, 2 accepted, 20 left (10 open, 10 only frozen by a test that shows the bug).

Three reasons come back:

- **Decision**: someone has to choose first (the client, or the two of us). Asking outside the team (client, teaching team, GitHub rights) was ruled out: the debt is accepted and written down.
- **Risk**: the change needs a manual check we could not do well before the defence (Windows, desktop app, microphone).
- **Order**: bugs and structure with a higher risk came first; nothing blocks it but time.

| Item | What is left | Why | Start with |
|---|---|---|---|
| G-03 | Voice does not work in the desktop app: Electron has no key for Google's service. The card says so and « Skip / Manual Success » goes on | Decision (offline engine) | Choose an offline engine (Vosk, whisper) behind `src/services/speech.js` |
| P-08 | Electron and the build tools are outdated. `npm audit`, 25 Nov: 65 vulnerabilities (27 high, 1 critical), 0 in what `--omit=dev` sees, but Electron is shipped in the `.exe` | Risk: the desktop app has to be checked by hand | Upgrade Electron alone, play a battle in the app, then the build tools |
| P-07 | No Windows runner, so no `.exe` from the CI | Decision (outside the team) | Build by hand on Windows: `npm run electron:build` |
| G-02 | 6 `.wav` tracks, 190 MB of the 241 MB of assets. They are not loaded at startup | Order | Convert to `.ogg`, change `BGM_TRACKS`, `npm run metrics` |
| G-13 | `gameData.jsx` still mixes mobs, word lists and difficulty (themes are done, ADR-0007) | Order: nothing planned needs it | One file per kind of data, tests already cover the generators |
| G-07 | A broken image is replaced silently (`SafeImage`); sounds warn in development | Order | A `console.warn` in development in `SafeImage` |
| G-08, G-14 | 10 broken paths left, all in `src/constants/assets.js`, which nothing imports; a few unused exports | Order | Delete the file, empty `KNOWN_MISSING` in `tests/unit/assets.test.js` |
| G-10 | 8 timers never cleared in the Patterns and Memory panels | Order | Flip the test of `SkillCard.minigames.test.jsx` |
| G-16 | Origin and license of the images and sounds unknown; the game uses existing franchises | Decision (client) | List the assets by origin before any public release |
| G-17 | `0 - 1 = -1` from difficulty 3 | Order: kept by the refactorings, which change no behavior | Draw `b` in `[0, a]`, flip the test |
| G-18 | A 9-letter word and a phrase in the 8-letter list | Decision (client: personal message?) | Ask, then move them |
| P-02 | No Content-Security-Policy | Order | See the entry: host two patterns first |
| P-06 | Legacy code not formatted | Risk: conflicts with open branches | One commit when no branch is open |
| P-22, P-27 | The − and + difficulty buttons of the skill cards have no name (Game zone; the Platform ones are done); wrong level in the boss message | Order: small and visible, no risk | `aria-label` in `SkillCard.jsx`; flip the test that freezes P-27 |
| P-23 | Bug report window is empty | Decision: Bug reporting is not one of our missions | Link a form, or remove the menu entry |
| P-24, P-25 | Reset keeps the cosmetics; difficulty 2 opens before the boss | Decision (rule of the game) | Choose the rule, flip the test |
| P-26 | The parental check is a quiz with a fixed answer | Decision (client) | A PIN, and a way out of parent mode |

Accepted, not planned: **P-09** (a merge on a red CI is not blocked: no admin rights), **P-17** (`GlobalStyles.jsx` is CSS in a JS string, 842 lines, nothing planned touches it).

Limits kept on purpose in fixed entries: G-12 (see its « Known limits »).

---

## Decisions (ADR)

Structural choices taken to treat debt items. Full index: [`docs/adr/`](adr/README.md).

| Debt items | Decision |
|---|---|
| DEBT-P-06, P-08, P-09 | [ADR-0001](adr/0001-static-analysis-and-quality-gates.md): static analysis (ESLint + SonarJS) and blocking quality gates, ratchets that only go up |
| DEBT-G-11, G-07 | [ADR-0002](adr/0002-audio-adapter.md): every sound through `src/services/audio.js` |
| DEBT-G-03 | [ADR-0004](adr/0004-speech-adapter.md): the Web Speech API is touched in `src/services/speech.js` only |
| DEBT-P-12, P-19, G-12 | [ADR-0003](adr/0003-io-adapters.md): clock, random and storage injected through `ServicesProvider` |
| DEBT-P-10, P-11, P-12 | [ADR-0005](adr/0005-split-app-into-hooks.md): platform hooks out of `App.jsx`, save format kept (version field, same key) |
| DEBT-G-13 (themes) | [ADR-0007](adr/0007-theme-manifests.md): one manifest per theme in `src/themes/`, checked when the game loads |
| DEBT-P-28, P-29 | [ADR-0008](adr/0008-performance-budget.md): performance budget, checked by `npm run perf` |
| DEBT-G-09 | [ADR-0009](adr/0009-mini-game-registry.md): one folder per mini-game, listed in a checked registry (`src/games/registry.js`) |

## Code health: before and after

Received version (tag `legacy-baseline`, 12 Nov) against `dev` (`e054331`, 30 Nov), `npm run metrics`. Reports: [`baseline.md`](metrics/baseline.md) → [`latest.md`](metrics/latest.md).

| Metric | Received | Today | Δ |
|---|---:|---:|---|
| Source files / lines | 24 / 6,962 | 86 / 8,306 | more, smaller files (games, hooks, services, themes, i18n) |
| Max complexity | 107 (`SkillCard`) | 76 (`SkillCard`) | −31 |
| Average complexity | 2.85 | 2.41 | −0.44 |
| Functions with complexity > 10 | 14 | 13 | −1 |
| Functions > 50 lines | 23 | 20 | −3 |
| `App` function | 1,172 lines | 579 lines | −51 % (battle in `useBattle`, rules in `games/battle/rules.js`) |
| `handleSuccessHit` | 268 lines, complexity 17 | removed | pure `resolveHit` and `previewHit` |
| `SkillCard` | 611 lines | 320 lines | one panel per mini-game in `src/games/<game>/` |
| Duplication | 5.95 % (9 clones) | 0.97 % (8 clones) | −4.98 points |
| Side-effect calls | 156 | 55 | −101 (`Math.random` 35 → 2, `localStorage` 30 → 0, all behind adapters) |
| Circular dependencies | 0 | 0 | = |
| Test files | 0 | 65 | 785 tests |
| Line coverage | n/a | 96.87 % (branches 91.43 %) | `games/` 100 %, `utils/` 98.3 % |
| Lint | 0 / 0, no rules | 0 errors / 63 warnings, ESLint + SonarJS | stricter config, ratchet only goes down (ADR-0001) |
| JS bundle (gzip) | 99 KB | 115 KB | +16 KB: i18n, trivia, services |
| `dist/` | 241 MB | 241.4 MB | = (G-02 open) |

The source has more lines because the code was split and documented (JSDoc, one file per game, adapters), not because it does more: the biggest functions shrank and the side effects moved behind 6 adapters.

### Targets set on 12 Nov

| Target | Result | Met |
|---|---|---|
| Max complexity ≤ 20 | 76 | no: `SkillCard` still draws the card, the battle portal and the difficulty buttons. Next step: one component each |
| Functions > 50 lines ≤ 10 | 20 | no: the longest are React components that are mostly JSX (`GlobalStyles` 792 lines of CSS, the two drawers, `ProfileCard`) and the hooks taken out of `App` (`useBattle`, `usePersistence`), all with complexity ≤ 2 except `ProfileCard` (15) |
| Duplication < 3 % | 0.97 % | yes |
| Orphan modules 0 | 2 | no: `constants/assets.js` is dead code (G-14); `services/ServicesProvider.jsx` is only used by the tests to inject fakes, kept on purpose |
| Line coverage on `utils/` and `games/` ≥ 80 % | 98.3 % and 100 % | yes |
| `dist/` < 50 MB | 241.4 MB | no: G-02, the 6 `.wav` music tracks (190 MB) |

## Performance: before and after

Received version (`legacy-baseline`) against `dev` (`d06006d`, 24 Nov), `npm run perf`: 9 launches each in turn, one Mac, processor slowed down 4 times, network on. Report: [`perf-latest.md`](metrics/perf-latest.md).

| Metric | Received | Today | Verdict |
|---|---:|---:|---|
| First contentful paint (ms) | 764 | 384 | better |
| Blank window (ms) | 463 | 80 | better |
| Menu ready (ms) | 764 | 709 | not conclusive |
| Files loaded at startup (MB) | 2.6 | 2.2 | better (15.6 in between, after #75) |
| Requests to the Internet | 4 | 1 | better |
| Images in the page | 199 | 8 | better |
| Slow frames, carousel moving (%) | 2 | 2.8 | not conclusive |

Other measures: processor used to draw at rest 111 → 49 % ([`perf-aura-glow`](metrics/perf-aura-glow.md), DEBT-P-30), processor used by the page at rest 19.8 → 15.2 % ([`perf-closed-drawers`](metrics/perf-closed-drawers.md), DEBT-P-31), time spent by React per gesture ([`menu-renders.md`](metrics/menu-renders.md), DEBT-P-29), drag released on a card 0/5 → 5/5 (DEBT-P-28), opening of the drawers ([`drawers-opening.md`](metrics/drawers-opening.md)). Not measured: Windows, load of the graphics card.

## Zone Jeu (Tom)

`src/components/skills/`, `src/components/PhantomEvent.jsx`, `src/constants/gameData.jsx`, `src/constants/assets.js`, `src/utils/gameUtils.js`, `src/utils/mobDisplayUtils.js`, `src/utils/soundManager.js`, `public/assets/`.

### Bugs the player can see

#### DEBT-G-01: UI and mob sounds never play
- **Where**: `src/utils/soundManager.js:17-26` (`UI_SOUNDS`), `:248-285` (`playMobHurt`, `playMobDeath`, `playMobSay`)
- **Category**: bug
- **Severity**: high
- **Likelihood**: high
- **Risk**: 9 (high × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: no click, hit, fail, level-up, death, notification or mob sound in the whole game. Only the BGM and the Simon notes work.
- **Evidence**: the code loads `assets/sounds/ui/<name>.wav` and `assets/sounds/mob/<mob>/<sound>.wav`; the files are in `public/assets/sounds/ui/ui/` and `public/assets/sounds/mob/mob/<mob>/`. The 8 UI paths all fail the existence check (see DEBT-G-08). Already broken in the original archive.
- **Plan**: test that every path in `UI_SOUNDS` and every `MOB_FOLDER_MAP` folder exists under `public/`; then move the folders up one level (no code change), not the other way round.
- **Issue**: #1
- **Status**: fixed (`feat/fix-sound-folders`): `sounds/ui/ui/` and `sounds/mob/mob/` moved up one level, no code change. The 8 UI paths left `KNOWN_MISSING`; `tests/unit/assets.test.js` now checks that the files sit where the code loads them.

#### DEBT-G-03: Speech recognition unverified in Electron
- **Where**: `src/App.jsx:999-1101` (`startVoiceListener`), `docs/MICROPHONE_FEATURE.md`
- **Category**: bug
- **Severity**: high (the Reading skill is unplayable without it)
- **Likelihood**: medium
- **Risk**: 6 (high × medium)
- **Priority**: P1
- **Effort**: M
- **Impact**: the Reading skill is answered by voice only. `docs/MICROPHONE_FEATURE.md` says it works in the desktop app; nobody checked.
- **Evidence**: checked on 2026-11-16 with `npx electron scripts/check-electron-speech.cjs` (Electron 39): `onstart`, `onaudiostart`, then `onerror = network` and `onend`, every time. `webkitSpeechRecognition` sends audio to Google's online service and Electron does not ship the keys. In the game, `App.jsx` does not handle `network`: the card keeps showing "Listening..." and nothing happens. Only "Skip / Manual Success" lets the child go on. `docs/MICROPHONE_FEATURE.md` said the opposite; corrected.
- **Plan**: done: speech adapter `src/services/speech.js` (ADR-0004), which classifies `network` as `service-unavailable`. Next: App.jsx uses the adapter (proposed to Imran), then a fallback in the Reading card when the service is unavailable ("read it to a grown-up, then tap I read it"). Longer term: an offline engine (e.g. Vosk/whisper in the main process) if the client wants real voice in the desktop app.
- **Issue**: #7
- **Progress**: 25 Nov, branch `fix/mic-errors`. `App.jsx` handles every error of the microphone: the card says « Mic not available » (or « Mic permission denied »), the listening is not restarted, and the mic button tries again. Only the current listening counts: a late event of an old one can no longer reopen the microphone after the battle, and it is turned off when the player dies (it stayed open, and the next Reading battle did not listen). Then, branch `fix/mic-end`: a normal end of listening (a silence, another tab taking the microphone) left « Listening... » and a dead button; now the card says « Mic Off » and the button starts it again. Listening is never restarted on its own (it used to restart only when the mic had been started by hand, from a value frozen at that moment). Left besides voice itself: a late result can be judged on the word of the next battle; a child who pauses a few seconds gets « Mic Off » and may not read it (better: restart 2 or 3 times in a row while the Reading battle goes on, read from a ref, or make the mic button blink). Checked in Electron 39 with the real service: before, « Listening... » for ever and a dead button; after, the message at once and a second try on click (`tests/components/micErrors.test.jsx`). Left: voice itself, which needs an offline engine.
- **Status**: tested (bug confirmed by `scripts/check-electron-speech.cjs`; the adapter's handling is covered by `tests/unit/speech.test.js`)

#### DEBT-G-04: Memory game match/mismatch sounds point to missing files
- **Where**: `src/constants/gameData.jsx:4` (`BASE_ASSETS.audio`), used in `src/components/skills/SkillCard.jsx:228, 338, 374, 409, 417`
- **Category**: bug
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: no sound when the player finds or misses a pair.
- **Evidence**: `BASE_ASSETS.audio` lists 10 files (`assets/sounds/match_success.wav`, `mismatch.wav`, `click.wav`, `bgm_1.wav`…); none exists. Only `match` and `mismatch` are used.
- **Plan**: covered by the asset existence test (DEBT-G-08). Fix: point `match`/`mismatch` to real sounds (e.g. `ui/successful_hit.wav`, `ui/fail.wav`) through `soundManager`, delete the 8 unused keys.
- **Issue**: #9
- **Status**: fixed (`feat/fix-memory-sounds`): `playMatch` and `playMismatch` play `ui/successful_hit.wav` and `ui/fail.wav` (existing sounds, see DEBT-G-01); the 10-key `BASE_ASSETS.audio` was removed (none of its files existed). The same two functions also give a sound to wrong answers in Math, Writing and Simon. Tests: `tests/unit/soundManager.test.js`, `tests/components/SkillCard.minigames.test.jsx`.

#### DEBT-G-05: 3 of 4 themes have missing images
- **Where**: `src/constants/gameData.jsx:175-213` (`THEME_CONFIG`)
- **Category**: bug
- **Severity**: high (Thèmes is one of our 4 features)
- **Likelihood**: high
- **Risk**: 9 (high × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: with the K-pop, Pokémon or Spy theme, the memory card backs show the 📦 placeholder; the Spy theme also has no logo.
- **Evidence**: `assets/themes/kpop_memorycard.jpg`, `pokemon_memorycard.jpg`, `spy_memorycard.jpg` and `spy_logo.png` do not exist in `public/assets/themes/`. Only Minecraft is complete.
- **Plan**: asset existence test (DEBT-G-08) per theme, then a theme contract test (every theme has the same keys and existing files) before adding new themes.
- **Issue**: #10
- **Status**: fixed (`feat/fix-theme-images`): K-pop, Pokémon and Spy each get their own card back (`assets/themes/memorycard_kpop.svg`, `memorycard_pokemon.svg`, `memorycard_spy.svg`); Spy gets a simple text logo, `assets/themes/spy_logo.svg`. All SVGs were drawn by the team, with no copied characters or logos, so no license question (DEBT-G-16). `tests/unit/assets.test.js` now checks that every theme has an existing logo and card back, and that no two themes share a card back.

#### DEBT-G-06: Mob sound mapping incomplete
- **Where**: `src/utils/soundManager.js:29-81` (`MOB_FOLDER_MAP`)
- **Category**: bug
- **Severity**: low (visible since DEBT-G-01 was fixed)
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: once DEBT-G-01 is fixed, some mobs stay silent.
- **Evidence**: mapped but no folder on disk: Witch, Warden, Creaking. Mobs in `gameData` with no mapping: Bogged, Breeze, Parched, Herobrine. 9 folders on disk never used: husk, illusionist, silverfish, stray, vex, vindicator, zoglin, zombie_villager, zombified_piglin. Some folders hold only one of the two combat sounds: Ender Dragon, Magma Cube and Slime have no `death.wav`, Phantom and Spider have no `hurt.wav`.
- **Plan**: test that every mob in `HOSTILE_MOBS`, `BOSS_MOBS`, `MINIBOSS_MOBS` has a sound folder or is explicitly listed as silent.
- **Issue**: #11
- **Status**: fixed (`feat/fix-mob-sounds`). Mobs without a folder borrow the one of a close mob: Witch → illusionist, Warden → zoglin, Creaking → irongolem, Bogged → skeleton, Parched → stray, Breeze → vex. Herobrine is silent on purpose (`SILENT_MOBS`). Folders with only one combat sound play it for both (`MOB_SOUND_FALLBACK`). `tests/unit/assets.test.js` checks that every combat mob has an existing hurt and death sound or is listed as silent. Still unused: husk, silverfish, vindicator, zombie_villager, zombified_piglin. Friendly mobs (`say.wav`) were not part of this fix.

#### DEBT-G-10: `SkillCard` timers are never cleared
- **Where**: moved out of `SkillCard` with G-09: `src/games/patterns/PatternsPanel.jsx` (5 `setTimeout`), `src/games/memory/MemoryPanel.jsx` (3), no `clearTimeout` (counted on 25 Nov); received: `src/components/skills/SkillCard.jsx:260-421`
- **Category**: bug
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: M
- **Impact**: closing a battle during the Simon sequence or a memory flip lets the timers keep running: notes keep playing and state updates hit an unmounted or reset card.
- **Evidence**: 14 `setTimeout` in `SkillCard`, 0 `clearTimeout`, no cleanup returned from effects. `PhantomEvent.jsx` does it right (`:105-110`). To reproduce: start Patterns, close the battle while the sequence plays.
- **Plan**: characterization test with fake timers (Vitest) that unmounts mid-sequence and asserts no more notes; then keep timer ids in a ref and clear them on unmount/end.
- **Issue**: #15
- **Status**: tested (`tests/components/SkillCard.minigames.test.jsx`)

### Code that slows us down

#### DEBT-G-07: Missing assets fail silently
- **Where**: `src/utils/soundManager.js:127, 136, 185, 255, 269, 283` and `SkillCard.jsx` (`.play().catch(() => {})`), `src/components/ui/SafeImage.jsx:8-17`
- **Category**: maintainability
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: this is why DEBT-G-01, G-04 and G-05 went unnoticed: a broken sound does nothing, a broken image becomes a 📦 box, nothing is logged.
- **Evidence**: every `play()` ends with an empty `catch`; `SafeImage` swallows `onError`.
- **Plan**: in development, log the failing path once (`console.warn` behind `import.meta.env.DEV`). Keep the silent fallback for players.
- **Issue**: #12
- **Status**: tested (`tests/unit/audio.test.js`). Sounds: done, the audio adapter warns once per broken path in development and stays silent for players. Images: still open, `SafeImage` is in `src/components/ui/` (Plateforme zone), to do with Imran.

#### DEBT-G-08: 32 asset paths point to files that do not exist
- **Where**: `src/constants/gameData.jsx` (14), `src/constants/assets.js` (10), `src/utils/soundManager.js` (8)
- **Category**: tooling
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: root check missing behind DEBT-G-01, G-04, G-05. Nothing prevents a new broken path.
- **Evidence**: script that extracts every `'assets/…'` string in `src/` (248 static paths) and checks `public/`: 32 missing. Paths built with templates (`${folder}`) are not covered.
- **Plan**: turn it into a Vitest test (`assets.test.js`) that runs in CI. Later: build paths from one `assetPath()` helper so template paths are checked too.
- **Issue**: #13
- **Status**: tested (`tests/unit/assets.test.js`). 10 paths left after the DEBT-G-01, G-04 and G-05 fixes, all in the dead file `src/constants/assets.js` (DEBT-G-14).

#### DEBT-G-09: `SkillCard` holds every mini-game
- **Where**: `src/components/skills/SkillCard.jsx:65-778`
- **Category**: maintainability
- **Severity**: high (blocks the Trivia feature)
- **Likelihood**: high
- **Risk**: 9 (high × high)
- **Priority**: P1
- **Effort**: L
- **Impact**: one component of 611 lines with complexity 107 (the worst in the project) renders the card and runs Simon, Memory, Writing, Reading, Math and Cleaning, with `challengeType` branches in the JSX and 21 props. Adding Trivia means adding branches to it.
- **Evidence**: `docs/metrics/baseline.md` (most complex and longest functions). `generateChallenge` in `App.jsx:383-420` duplicates the same `type ===` chain.
- **Plan**: characterization tests per mini-game first; then one component per game in `src/games/<game>/` behind a common interface (`{ challenge, onAnswer, difficulty }`) and a registry `{ math: MathGame, … }` that `SkillCard` and `generateChallenge` both use. Trivia becomes one new entry.
- **Issue**: #14
- **Status**: fixed on 23 Nov. Each game lives in `src/games/<game>/` (`Panel` + `createChallenge`), listed in `src/games/registry.js`. `SkillCard` went from 747 to 377 lines and only renders `game.Panel`. Left in `SkillCard`: which mob each card shows (chest for cleaning, farm for memory) and two `config.id` checks for the battle side panel and the difficulty selector; they are card display, not game rules.

#### DEBT-G-11: `SkillCard` plays audio without `soundManager`
- **Where**: `src/components/skills/SkillCard.jsx:102, 228, 338, 374, 409, 417`
- **Category**: maintainability
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: 6 `new Audio()` calls duplicate `soundManager`'s job (volume, error handling). Any change to audio (adapter, mute, preload) has to be done twice.
- **Evidence**: `grep -n "new Audio" src/components/skills/SkillCard.jsx`
- **Plan**: add `playAxolotlNote`, `playMatch`, `playMismatch` to `soundManager`; done as part of the audio adapter.
- **Issue**: #16
- **Status**: fixed (`refactor/audio-speech-adapters`): SkillCard has no `new Audio` left, it calls `playAxolotlNote`, `playMatch`, `playMismatch` from `soundManager`, which goes through `src/services/audio.js` ([ADR-0002](adr/0002-audio-adapter.md)). Behavior unchanged: the SkillCard characterization tests pass with the same assertions.

#### DEBT-G-12: Randomness cannot be controlled in game rules
- **Where**: `src/utils/gameUtils.js` (23 `Math.random`), `SkillCard.jsx` (5), `PhantomEvent.jsx` (3), `mobDisplayUtils.js` (1), `soundManager.js` (1)
- **Category**: testability
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: `generateMathProblem`, `getReadingWord`, `getWordForDifficulty`, mob picking cannot be tested with fixed inputs; tests can only check shapes and ranges.
- **Evidence**: `docs/metrics/baseline.md`, side effects table. The damage/HP/XP formulas (`gameUtils.js:93-165`) are already pure and testable as is.
- **Plan**: test the pure formulas now; pass a `random` function (default `Math.random`) to the generators, using the random adapter from Imran's task "Adapters horloge, aléatoire".
- **Issue**: #17
- **Progress**: 25 Nov, branch `refactor/challenge-random`. The challenges are drawn from the injected `random`: `useBattle` → `createChallenge(difficulty, random)` → `generateMathProblem`, `getReadingWord`, `getWordForDifficulty`. The place of the damage numbers is drawn before the React updater, so the order of the draws no longer depends on React. Same draws as the received code with the same seed (`tests/unit/gameUtils.random.test.js`). `Math.random` in `gameUtils.js` 23 → 6. Then, branch `refactor/mob-random`: the mobs and auras too (`resolveHit`, `fillMissingFields`, `usePersistence`, `getMobForSkill`), same draws with the same seed (`tests/unit/mobs.random.test.jsx`), 6 → 1 (the one left is in `getItemsForLength`, dead code, G-14). `PhantomEvent` done with G-15: loading the game and one Reading battle give the same result with the same seed (`tests/unit/services/services-provider.test.jsx`). The music takes its tracks from the injected `random`, and its player is no longer a single instance of the module: `App.jsx` makes one (`createBGMManager`). Trivia draws its offline question and the order of the answers from the `random` given to `next` (so it can be replayed offline only: the questions of the API come from the network). Known limits: the mobs of a hit are still drawn inside a React updater (`useBattle`), which strict mode runs twice in development; a call that forgets `random` falls back to a random without a seed, with no error (default parameter); timers (`setTimeout`) are not injected, so a Phantom that flies takes draws at a real moment and shifts the next ones.
- **Status**: fixed (25 Nov): `Math.random` is called in one place, `src/services/random.js`; ESLint refuses it elsewhere in `src/` (`no-restricted-properties`). The limits above stay.

#### DEBT-G-13: `gameData.jsx` mixes content, assets and config
- **Where**: `src/constants/gameData.jsx` (416 lines)
- **Category**: maintainability
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: mobs, word lists, difficulty tables, asset paths, themes and skill definitions live in one file imported by 8 modules (highest fan-in). Adding a theme or a game touches it. It is `.jsx` but holds no JSX.
- **Evidence**: `docs/metrics/baseline.md`, dependencies section.
- **Plan**: split into `src/themes/` (one file per theme + contract), `src/games/*/content`, `src/constants/mobs.js`. Done together with the theme feature.
- **Issue**: #18
- **Status**: open. Themes part done (`refactor/theme-manifests`, [ADR-0007](adr/0007-theme-manifests.md)): one manifest per theme in `src/themes/`, checked at load; `gameData.jsx` only re-exports `THEME_CONFIG` and `THEMES_LIST`. Mobs, word lists and difficulty tables are still in `gameData.jsx`.

#### DEBT-G-14: Dead code in the Jeu zone
- **Where**: `src/constants/assets.js` (whole file), exports `generateMobWithAura` (`mobDisplayUtils.js:32`), `getItemsForLength` (`gameUtils.js:321`) (deleted on 25 Nov, 49 lines), `WRITING_ITEMS_BY_LENGTH`, `MOB_KEYS`, `formatDisplayName` (`gameData.jsx`), `UI_SOUND_NAMES`, `playMobSay` (`soundManager.js`) (the 8 unused keys of `BASE_ASSETS.audio` were removed with DEBT-G-04)
- **Category**: dead code
- **Severity**: low
- **Likelihood**: low
- **Risk**: 1 (low × low)
- **Priority**: P3
- **Effort**: S
- **Impact**: noise when reading; `assets.js` alone holds 10 of the 32 broken paths.
- **Evidence**: `madge` orphans in `docs/metrics/baseline.md`; `grep` for each export.
- **Plan**: delete after the characterization tests are green; keep `playMobSay` only if a feature uses it.
- **Issue**: #19
- **Status**: open

#### DEBT-G-15: `PhantomEvent` reads clock and storage directly
- **Where**: `src/components/PhantomEvent.jsx:21-55`
- **Category**: testability
- **Severity**: low
- **Likelihood**: low
- **Risk**: 1 (low × low)
- **Priority**: P3
- **Effort**: S
- **Impact**: the cooldown (`phantomEvent_lastSpawn_v1`) cannot be tested without waiting real minutes or mocking globals.
- **Evidence**: `Date.now()` ×2, `localStorage` ×2, `Math.random()` ×3.
- **Plan**: use the clock, storage and random adapters once Imran's task lands.
- **Issue**: #20
- **Status**: fixed (25 Nov, branch `refactor/phantom-services`): storage, clock and random come from `useServices()`, the key is in `STORAGE_KEYS`. 10 scenarios (`tests/components/phantomEvent.test.jsx`) pass on the received code with the globals, and on the new code with the injected services.

### Weight and risk

#### DEBT-G-02: BGM `.wav` files are too heavy
- **Where**: `public/assets/sounds/bgm/`
- **Category**: performance
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: 6 tracks = 190 MB (the 4 biggest are 164 MB), so `dist/` is 241 MB, the `.git` about 205 MB and the installer is huge. JS is only 99 KB gzip.
- **Evidence**: `docs/metrics/baseline.md`, build and assets section.
- **Plan**: convert to `.ogg`/`.mp3` (~ 1 MB/min), change the paths in `soundManager`, measure again with `npm run metrics`. Links with Imran's Improve performance feature.
- **Issue**: #3
- **Status**: open

#### DEBT-G-16: Origin and license of game assets undocumented
- **Where**: `public/assets/` (mobs, items, themes, sounds), names in `gameData.jsx`
- **Category**: legal
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: M
- **Impact**: the game uses names and images from existing franchises (Minecraft mobs and blocks, Pokémon and K-pop themes) and sounds of unknown origin, and `build-exe.yml` publishes it as a public release. Nobody knows what may be redistributed.
- **Evidence**: no `LICENSE`, no credits file, no source for any asset.
- **Plan**: list assets by origin in `docs/ASSETS.md`; ask the client what they own; replace or remove what cannot be shipped before any public release. New themes we add use original or free-licensed assets only.
- **Issue**: #21
- **Status**: open

### Found by the characterization tests

#### DEBT-G-17: Math subtraction can ask for a negative answer
- **Where**: `src/utils/gameUtils.js:254-260` (`generateMathProblem`, case `'-'`)
- **Category**: bug
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: S
- **Impact**: from difficulty 3, about 1 subtraction in 21 is `0 - 1 = ?` with answer `-1`. A young child has not seen negative numbers, and the numeric keypad on touch screens has no minus key, so the problem cannot be solved.
- **Evidence**: the range starts at 0 (`DIFFICULTY_CONTENT.math[3].range = [0, 20]`); when `a = 0`, `b = floor(random × 0) + 1 = 1`. The comment says "Ensure positive result". Reproduced with `Math.random` forced to `0.6, 0, 0`.
- **Plan**: test in `tests/unit/gameUtils.challenges.test.js` (currently asserts the bug). Fix: draw `b` in `[0, a]` (or `a` from `max(min, 1)`), then flip the test to "never negative".
- **Issue**:
- **Status**: tested (`tests/unit/gameUtils.challenges.test.js`)

#### DEBT-G-18: Reading list "8 letters" holds a 9-letter word and a phrase
- **Where**: `src/constants/gameData.jsx:224` (`READING_WORDS[8]`)
- **Category**: bug
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: at difficulty 6, 2 words out of 11 do not match the level: `CROCODILE` (9 letters) and `I LOVE MOM` (3 words, harder for speech recognition).
- **Evidence**: `READING_WORDS[8].filter(w => w.length !== 8)` gives `['CROCODILE', 'I LOVE MOM']`.
- **Plan**: test in `tests/unit/gameUtils.challenges.test.js`. Ask the client whether `I LOVE MOM` is intentional (personal message?) before moving it.
- **Issue**:
- **Status**: tested (`tests/unit/gameUtils.challenges.test.js`)

#### DEBT-G-19: Spy theme shows the Minecraft background
- **Where**: `src/constants/gameData.jsx:204` (`THEME_CONFIG.spy.style`)
- **Category**: bug
- **Severity**: medium (Thèmes is one of our 4 features)
- **Likelihood**: high (every time the Spy theme is picked)
- **Risk**: 6 (medium × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: the child picks the Spy theme and still sees the Minecraft background.
- **Evidence**: `THEME_CONFIG.spy.style.backgroundImage` is `url('assets/themes/minecraft.png')`, while `assets/themes/spy.png` exists and is already used for the Spy card in `THEMES_LIST`. Found while fixing DEBT-G-05.
- **Plan**: test that every theme has its own background and that the file exists, then point Spy to `spy.png`.
- **Issue**:
- **Status**: fixed (`feat/fix-spy-background`). `tests/unit/assets.test.js` checks that every theme background exists and that no two themes share one. Note for DEBT-G-16: `spy.png` carries a Gemini watermark (AI-generated) and shows a film title, "The Maltese Falcon"; its origin should be recorded with the other assets.

### Checked, no problem found

- The 37 hard-coded Nightmare/PEMDAS math answers (`gameUtils.js:190-210`) are all correct (checked by evaluating each expression).
- Generated math problems: division is always exact, answers always match the question (500 draws per difficulty in `tests/unit/gameUtils.challenges.test.js`). Subtraction can go negative: see DEBT-G-17.
- Damage, mob HP and XP formulas (`gameUtils.js:93-165`) are pure functions: good first targets for tests.

---

## Zone Plateforme (Imran)

`src/App.jsx`, `src/components/drawers/`, `modals/`, `profile/`, `ui/`, `src/constants/achievements.js`, `src/utils/achievementUtils.js`, `electron/`, `.github/`, configs.

### DEBT-P-01: Errors swallowed on first launch
- **Where**: `src/App.jsx:172-200`
- **Category**: bug
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: `Failed to parse theme` / `Failed to parse stats` warnings on a clean install; `JSON.parse(null)` is relied on to fall back to defaults.
- **Evidence**: clear `localStorage`, launch, read the console.
- **Plan**: keep the raw save before falling back to the default values (done, see Fix).
- **Issue**: #2
- **Fix**: 25 Nov, branch `fix/broken-save`. A save that cannot be read is copied as it is under `<key>_broken` before the default values replace it; a save that is JSON but cannot be used is kept too; the first copy is never replaced; the reset of a profile deletes it. Key names and format do not change. Test first: `profileSave.test.js` (7 failed before).
- **Status**: fixed

### DEBT-P-02: No Content-Security-Policy in Electron
- **Where**: `electron/main.cjs`, `index.html`
- **Category**: security
- **Severity**: medium
- **Likelihood**: low
- **Risk**: 2 (medium × low)
- **Priority**: P3
- **Effort**: S
- **Impact**: Electron warns about it; any injected script would run without restriction.
- **Evidence**: no `Content-Security-Policy` in `electron/` nor `index.html` (searched on 25 Nov).
- **Plan**: a `<meta http-equiv>` in `index.html`: scripts and images from the game only, plus the hosts the game really calls (`opentdb.com` for Trivia, `www.transparenttextures.com` for two background patterns, `placehold.co` for a fallback image). Better: host the two patterns in `public/assets/` first, so only Trivia is left. Check Trivia, the themes and the dev server after.
- **Issue**: #4
- **Status**: open

### DEBT-P-03: `electron/` excluded from lint
- **Where**: `eslint.config.js`
- **Category**: tooling
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: the main process is never checked.
- **Evidence**: `globalIgnores([… 'electron' …])` in `eslint.config.js`; the only file is `electron/main.cjs`.
- **Plan**: remove it from the ignore list, add a block for `electron/*.cjs` (Node globals, CommonJS), fix what it reports.
- **Issue**: #5
- **Fix**: 26 Nov, branch `fix/lint-electron`. `electron` leaves the ignore list; a block for `electron/**/*.cjs` (CommonJS, Node globals, ESLint recommended + SonarJS recommended as errors). `electron/main.cjs` (63 lines) reports nothing. Checked that the folder is really linted: a throwaway file with an unused variable and an unknown function gave 3 errors. Not covered: `electron/` is still outside the format check (DEBT-P-06).
- **Status**: fixed

### DEBT-P-04: Public release on every push to `main`
- **Where**: `.github/workflows/build-exe.yml`
- **Category**: tooling
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: every merge publishes a public GitHub Release.
- **Evidence**: the `Create Release` step ran on `github.ref == 'refs/heads/main'` with `tag_name: v${{ github.run_number }}`.
- **Plan**: keep building the `.exe` artifact on `main`, publish a Release only when a `v*` tag is pushed.
- **Issue**: #6
- **Status**: fixed (branch `chore/ci`)

### DEBT-P-05: CI on Node 20, project on Node 24
- **Where**: `.github/workflows/build-exe.yml`, `.nvmrc`
- **Category**: tooling
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: CI does not build with the same Node as the team.
- **Evidence**: `node-version: '20'` in the workflow, `24` in `.nvmrc`.
- **Plan**: every workflow reads `node-version-file: '.nvmrc'`, one source of truth.
- **Issue**: #8
- **Status**: fixed (branch `chore/ci`)

### DEBT-P-06: Legacy code not covered by the format check
- **Where**: `.prettierignore` (`src/`, `electron/`, `scripts/`, `index.html`, `*.md`)
- **Category**: tooling
- **Severity**: low
- **Likelihood**: low
- **Risk**: 1 (low × low)
- **Priority**: P3
- **Effort**: S
- **Impact**: the CI format gate only checks new code (tests, configs, workflows). Legacy files keep their mixed style.
- **Evidence**: `npx prettier --check src` reports 25 of 25 files.
- **Plan**: format `src/` in one dedicated commit, agreed with Tom when no game branch is open (end of Phase 3), add it to `.git-blame-ignore-revs`, then remove the paths from `.prettierignore`. Reformatting now would create a huge diff and conflicts with the open refactoring branches.
- **Issue**: #35
- **Status**: open (gate lowered on purpose)

### DEBT-P-07: Windows build has no runner
- **Where**: `.github/workflows/build-exe.yml` (`runs-on: windows-latest`)
- **Category**: tooling
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: GitHub-hosted runners are disabled for the organization, so the `.exe` (the delivered product) cannot be built by the CI. The CI itself moved to the self-hosted runners provided by Epitech.
- **Evidence**: run `Build Windows EXE #1` on `main` failed in 5 s; run `CI #1` on `ubuntu-latest` (16 Nov) also failed in 5 s, before any step; the teaching team confirmed that runs must be self-hosted.
- **Plan**: check whether Epitech provides a Windows self-hosted runner; if so, switch to `runs-on: [self-hosted, windows]`. Otherwise build the `.exe` by hand on Windows with `npm run electron:build` and document it in the runbook. Decide with Tom.
- **Issue**: #36
- **Status**: open

### DEBT-P-08: Vulnerable Electron and build tooling
- **Where**: `package.json` (`electron`, `electron-builder`, `postcss`), transitive `tar`
- **Category**: security
- **Severity**: high
- **Likelihood**: medium
- **Risk**: 6 (high × medium)
- **Priority**: P1
- **Effort**: M
- **Impact**: `npm audit` reports 31 vulnerabilities (1 critical in `tar`, 18 high). Most are in build tools that never reach the player, but **`electron` is shipped inside the `.exe`** although it is declared as a dev dependency, so its high vulnerability reaches the player. The CI gate `npm run audit:prod` (`--omit=dev`) cannot see it.
- **Evidence**: `npm audit` on 16 Nov; `npm audit --omit=dev --audit-level=high` passes.
- **Plan**: upgrade `electron` to the latest patched major in its own PR, then run the characterization tests and launch the desktop app (`npm run electron:dev`) to check speech recognition and audio; upgrade `electron-builder` and `postcss` after. Once done, add `electron` to the audited set (move it to a dedicated audit step or to `dependencies`).
- **Issue**: #37
- **Status**: open

### DEBT-P-09: Merge on red CI is not technically blocked
- **Where**: GitHub repository settings (branch rulesets on `dev` and `main`)
- **Category**: tooling
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: S
- **Impact**: the CI gates turn red but GitHub still lets anyone merge, push directly to `dev`/`main` or force-push. A red merge already happened once (PR #22, 16 Nov).
- **Evidence**: students have no admin rights on the Epitech organization: **Settings** only shows Webhooks, Environments, Pages and Secrets, no **Rules** or **Branches**.
- **Plan**: none on the repository side. Team decision (16 Nov): we only change what we can change ourselves, so we do not ask for admin rights or a ruleset. The rule is applied by the team and written in the README: every change goes through a PR, merged only on a green check, no direct push to `dev` or `main`.
- **If the next team gets admin rights**: add a ruleset on `dev` and `main` (require a PR, require the `Build, lint, format, tests` check, block force pushes and deletions), then close this item.
- **Issue**: #38
- **Status**: accepted (team rule in place)

### DEBT-P-10: Switching profile overwrites the new profile's stats and cosmetics
- **Where**: `src/App.jsx:925` (`handleSwitchProfile`), save effects `283`, `292`
- **Category**: bug
- **Severity**: high
- **Likelihood**: high
- **Risk**: 9 (high × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: Data loss: the player who switches to profile 2 gets profile 1's stats (mobs defeated, achievements progress) and border written over their own.
- **Evidence**: `tests/characterization/platform/persistence.test.jsx`, test « BUG figé »: after the switch, profile 2 has 5 mobs instead of 99 and a `solid` border instead of `rainbow`.
- **Plan**: Reload `stats`, `selectedBorder` and `borderColor` on switch (in the persistence hook, see P-11), then flip the « BUG figé » assertions.
- **Fix**: 20 Nov, branch `refactor/app-hooks`. The test was flipped first and seen red (expected 99, received 5), then `handleSwitchProfile` reloads stats and both cosmetics in the same render as the profile change. The test is now « P-10 corrigé » and also checks that profile 1 is untouched. Found in review: the login effect only runs on mount, so the switch also records today's login for the opened profile (test « enregistre la connexion du jour… »).
- **Issue**: #39
- **Status**: fixed

### DEBT-P-11: `App.jsx` holds all the state and the battle logic
- **Where**: `src/App.jsx` (one 1,172-line function, 31 `useState` calls); `handleSuccessHit` `:569`
- **Category**: maintainability
- **Severity**: high
- **Likelihood**: high
- **Risk**: 9 (high × high)
- **Priority**: P1
- **Effort**: L
- **Impact**: Every feature (translation, performance, Trivia) has to edit the same file. `handleSuccessHit` is 268 lines with complexity 17, its `setSkills` callback complexity 24. The whole save is rewritten on every change.
- **Evidence**: `npm run metrics` (docs/metrics/), ESLint SonarJS cognitive complexity warnings.
- **Plan**: Characterization tests first (done for persistence), then extract hooks: profiles, persistence, achievements, carousel (Imran), battle (`useBattle`, Tom).
- **Progress**: 20 Nov, profiles extracted to `src/hooks/useProfiles.js` (current profile, names, parental check and their save), tested alone with `renderHook`. Then `useCarousel` and `useAchievements` (branch `refactor/app-hooks-2`), each frozen first by characterization tests through `<App />` (`carousel-toast.test.jsx`). Measured with `npm run metrics` on 20 Nov, before (`a974cbf`) → after this branch: `App.jsx` 1,445 → 1,362 lines, `App` function 1,119 → 1,053 lines, `useState` calls 28 → 24, average complexity 2.69 → 2.70 (flat: the small extracted handlers were simple). Since the 16 Nov baseline: `App.jsx` 1,493 → 1,362. Then `usePersistence` (branch `refactor/use-persistence`): skills, theme, stats and cosmetics with their load and save, and `loadProfile` for the switch. The backward-compatibility block of `loadSkills` (cognitive complexity 33) became a rule table, `fillMissingFields`, tested per skill. `App.jsx` 1,362 → 1,187 lines, lint warnings 144 → 138. Remaining: the battle logic (`handleSuccessHit`, 268 lines), which is Tom's `useBattle`.
- **Issue**: #40
- **Status**: fixed on 25 Nov with `useBattle` (Tom). The battle left `App.jsx`: the rules (hit, miss, death, XP split, level ups, bosses, badges, stats) are pure functions in `src/games/battle/rules.js`, tested without React (`tests/unit/battleRules.test.js`); `src/hooks/useBattle.js` keeps the battle state (fighting card, challenge, hearts, damage numbers, boss heal, death and level-restored messages) and plays the sounds (`tests/unit/hooks/useBattle.test.jsx`). `handleSuccessHit` (268 lines) is gone: `App.jsx` 1,164 → 753 lines, `useState` calls 19 → 11, lint warnings 123 → 95. The characterization tests through `<App />` did not change. Left in `App.jsx`: the microphone listener (it calls `answer` from an old render, so the hook keeps the hearts in an updater) and the menus' open/closed state.

### DEBT-P-12: Same save key parsed in 4 places, no schema version
- **Where**: `src/App.jsx:56-200` (`loadSkills`, `loadTheme`, `loadStats`, `getProfileStats`)
- **Category**: maintainability
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: A format change must be made in 4 functions; without a version number, migrations are guessed from the shape of the data.
- **Evidence**: `grep -n "heroSkills_v23" src/App.jsx`.
- **Plan**: One storage adapter with a single load/save and a `version` field; the persistence tests protect the current formats.
- **Progress**: 18 Nov, the storage adapter and the key names (`src/services/config.js`) are in place (ADR-0003). The four parsers remain, for `refactor/app-hooks`.
- **Fix**: 20 Nov, `src/platform/profileSave.js`: one `readProfileSave` (legacy key, oldest format, broken JSON) and one `writeProfileSave` that adds `version: 1`. Same key, so no migration: a save without `version` reads as version 1 (`tests/unit/platform/profileSave.test.js`). We rejected merging the 6 keys into one entry: it needed a migration of every player's save for no gain asked by the register.
- **Issue**: #41
- **Status**: fixed

### DEBT-P-13: Timers in effects are never cleared
- **Where**: `src/App.jsx:1103`, `1108`
- **Category**: bug
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: Loot box and achievement toast timers keep running after unmount or a new toast: a toast can disappear too early.
- **Evidence**: Read the two `useEffect`: no cleanup function.
- **Plan**: Return `clearTimeout` from the effects; test with fake timers.
- **Fix**: 24 Nov, branch `fix/menu-timers`. One hook, `useAutoClear`, for the loot box and the achievement toast: the timer is cleared when the value changes or the component goes away. Test first: « un second toast reste affiché toute sa durée » failed before (the first timer removed the second toast). The other effects of the Plateforme zone were read: the fullscreen listener and `PhantomEvent` already clean up. Left: timers started by a click or a hit in `App.jsx` and the 200 ms click timer of `PhantomEvent` (they are not in effects, neither component unmounts) and the timers of `SkillCard` (Game zone).
- **Issue**: #42
- **Status**: fixed

### DEBT-P-14: Volumes are not saved between launches
- **Where**: `src/App.jsx:94-95`
- **Category**: bug
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: The player sets music and sound volume every time the game starts.
- **Evidence**: Change the volume, restart: back to 0.3 / 0.5. No `localStorage` key for volume.
- **Plan**: Save volumes through the storage adapter.
- **Fix**: 26 Nov, branch `fix/save-volumes`. New hook `src/hooks/useSavedVolume.js`: reads the volume once through the storage adapter, keeps the default (0.3 music, 0.5 sounds) when the value is missing, unreadable or outside 0 to 1, and saves a change made by the player (nothing is written at startup: a first launch still writes the same 6 keys, as `persistence.test.jsx` checks). Keys `bgmVolume_v1` and `sfxVolume_v1` (`STORAGE_KEYS`), shared by all profiles like the language. A blocked storage (private mode, quota full) gives the default and a change of volume still works, without being kept, as the language does. Tests first: `useSavedVolume.test.jsx`, 9 tests of the hook (one with a storage that throws, failed before the `try/catch`) and 1 through `<App />` (saved volumes shown on the sliders, a change saved); on the old `App.jsx` the app test fails (slider at 0.3 instead of 0.8). Not tried in the desktop app.
- **Issue**: #43
- **Status**: fixed

### DEBT-P-15: 28 `console.*` calls in `App.jsx`
- **Where**: `src/App.jsx`
- **Category**: maintainability
- **Severity**: low
- **Likelihood**: low
- **Risk**: 1 (low × low)
- **Priority**: P3
- **Effort**: S
- **Impact**: Noise in the console hides real errors; some errors are only logged (see P-01).
- **Evidence**: `grep -c "console\." src/App.jsx` → 28.
- **Plan**: Remove debug logs during the hook split; keep real errors behind one logger.
- **Issue**: #44
- **Fix**: 25 Nov, branch `fix/console`. No `console.log` left in `src` (one wrote what the child said); warnings and errors kept, an error of the microphone is written once instead of twice. ESLint refuses `console.log` in `src` (`no-console`). Test first: `speech-recognition.test.jsx` (2 failed before).
- **Status**: fixed

### DEBT-P-16: Dead code in the Plateforme zone
- **Where**: `src/components/drawers/MenuDrawer_old.jsx`, `src/assets/react.svg`, `getAllAchievements`, `getAchievementsByCategory`
- **Category**: dead code
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: `MenuDrawer_old.jsx` alone is 214 of the 324 duplicated lines measured by jscpd; nothing imports it.
- **Evidence**: `grep -rn MenuDrawer_old src` → no import.
- **Plan**: Delete in `refactor/cleanup-platform`; the duplication gate goes down.
- **Fix**: 25 Nov, branch `refactor/cleanup-platform`. The two files and the two functions are deleted (240 lines): duplication 1.36 → 0.99 %, lint 95 → 94, line coverage 93.77 → 94.9 % (the untested code was dead). Ratchets tightened: duplication 6 → 2 %, lint 94, coverage 94 / 94 / 93 / 88. The unused `.aura-*` styles of `GlobalStyles.jsx` followed in their own pull request (25 Nov, `refactor/unused-auras`).
- **Issue**: #45
- **Status**: fixed

### DEBT-P-17: `GlobalStyles.jsx` is CSS in a JS string
- **Where**: `src/components/ui/GlobalStyles.jsx` (1,302 lines)
- **Category**: maintainability
- **Severity**: low
- **Likelihood**: low
- **Risk**: 1 (low × low)
- **Priority**: P3
- **Effort**: M
- **Impact**: Hard to read and to edit, no CSS tooling.
- **Evidence**: File size.
- **Plan**: None planned: it works and no feature needs it (see « What we accept to leave »).
- **Issue**: #46
- **Status**: accepted

### DEBT-P-18: `generateChallenge` repeats the game type chain of `SkillCard`
- **Where**: `src/App.jsx:383`
- **Category**: maintainability
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: M
- **Impact**: A new game (Trivia) must be added in two places that can drift apart.
- **Evidence**: Compare the `type ===` chains in `App.jsx:383` and `SkillCard.jsx` (DEBT-G-09).
- **Plan**: The games registry (Tom) owns challenge generation; `App.jsx` calls it.
- **Issue**: #47
- **Status**: fixed on 23 Nov with DEBT-G-09: `generateChallenge` is one line, `getGame(type).createChallenge(diff)`.

### DEBT-P-19: Login date logic copied instead of calling `recordLoginDate`
- **Where**: `src/App.jsx:1117`, `src/utils/achievementUtils.js`
- **Category**: testability
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: Two places read the clock; a fix in one is missed in the other.
- **Evidence**: Read both; `recordLoginDate` is tested in `achievements.test.js`, the copy is not.
- **Plan**: Call `recordLoginDate` with the clock adapter.
- **Issue**: #
- **Status**: fixed (ADR-0003, `refactor/io-adapters`): the login effect calls `recordLoginDate(dates, clock.today())`.

### DEBT-P-20: Misleading comment on badge tiers
- **Where**: `src/hooks/usePersistence.js:84`
- **Category**: docs
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: The comment says tiers 1-7; `BADGE_TIERS` has 8 and `full_set` needs 8. It already misled us when writing tests.
- **Evidence**: Read the comment and `BADGE_TIERS`.
- **Plan**: Fix the comment.
- **Fix**: 26 Nov, branch `docs/badge-tiers`. Reading `battle/rules.js` showed the old comment was half right: in play a skill only earns tiers 1-7 (`tier <= MAX_DIFFICULTY`, already in the received code: `newTier <= 7`), and `battleRules.test.js` checks that level 160 gives no badge. Only Parent Privilege gives all 8 tiers. The comment now says both. Not changed: `full_set` (8 badges) can therefore only unlock through Parent Privilege; whether tier 8 should be won in play is a game decision, left open.
- **Issue**: #48
- **Status**: fixed

### DEBT-P-21: Stray comma on profile cards
- **Where**: `src/components/profile/ProfileCard.jsx`, `P{id},`
- **Category**: bug
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: The player sees « P2, Player 2, ».
- **Evidence**: Open settings; tests have to look for the text `Player 2,`.
- **Plan**: Remove the comma, update the test selector.
- **Fix**: 26 Nov, branch `fix/profile-comma`. Both commas removed (`P{id},` and `{name},`): the card now reads « P2 Player 2 ♥ LEVEL 12 ». Tests changed first: `persistence.test.jsx` now looks for `P2` and `Player 2` (3 tests failed before the fix); `profile-actions.test.jsx` looked for `Lina,` and now for `Lina`.
- **Issue**: #49
- **Status**: fixed

### DEBT-P-22: Icon-only buttons have no accessible name
- **Where**: `src/App.jsx:1211-1290`
- **Category**: bug
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: S
- **Impact**: Settings, cosmetics and menu buttons cannot be used with a screen reader, and tests cannot find them by role (fullscreen has an `aria-label`).
- **Evidence**: `getByRole('button', { name: /settings/i })` finds nothing.
- **Plan**: Add `aria-label` (translated once i18n lands).
- **Fix**: 26 Nov, branch `fix/button-names`. Nine icon-only buttons of the Platform zone had no name: settings, cosmetics, achievements (menu icon), bug report, the two arrows of the carousel (`App.jsx`), the check that saves a new profile name (`ProfileCard.jsx`) and the close cross of the reset and parental windows. Each now has a translated `aria-label` (`menu.buttons.*`, English and French). Test first: `buttonNames.test.jsx` lists the buttons without text, `aria-label` or `title` in four states: the menu at start (closed drawers included), the profile name being edited, the reset window and the parental window (both rendered on their own). Before the fix it found these 9 across the four states (6 in the menu, the check in the name being edited, one cross in each window); after the fix, none. It also finds the settings button with `getByRole('button', { name: /settings/i })`.
- **Fix 2**: 26 Nov, branch `fix/rename-button`. The pencil that starts renaming (`ProfileCard.jsx`) was an icon with a click: no name, no keyboard access, invisible to the test. It is now a `<button>` named « Rename profile » / « Renommer le profil » (`menu.buttons.rename`). Test first: `buttonNames.test.jsx` finds it by role and name and opens the name field with it; it failed before.
- **Left open**: the − and + difficulty buttons of the skill cards (`SkillCard.jsx`, Game zone, shown once difficulty 2 is unlocked) still have no name. Other states (battle, games, toasts) are not checked by the test. No real screen reader was tried.
- **Issue**: #50
- **Status**: open (Platform zone done on 26 Nov; the Game zone buttons are left)

### DEBT-P-23: Bug report window is empty
- **Where**: `src/components/modals/BugReportModal.jsx`, opened from the menu (`src/App.jsx:1304`)
- **Category**: bug
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: The menu offers « Discovered a bug? », but the window only says « Whoa... That sucks... »: no form, no link, nothing is sent. A player who finds a bug has no way to tell us.
- **Evidence**: Read the component: a title, one sentence, a backdrop that closes it.
- **Plan**: Link to the GitHub bug issue template, or remove the menu entry until a Bug Reporting feature is planned.
- **Issue**: #51
- **Status**: open

### DEBT-P-24: Reset keeps the profile's cosmetics
- **Where**: `src/App.jsx:297` (`handleReset`)
- **Category**: bug
- **Severity**: low
- **Likelihood**: medium
- **Risk**: 2 (low × medium)
- **Priority**: P3
- **Effort**: S
- **Impact**: « Delete all progress » removes skills, theme and stats, but not `borderEffect_pN` and `borderColor_pN`. The profile starts again at level 1 with a border its badges no longer unlock.
- **Evidence**: `tests/characterization/platform/profile-actions.test.jsx`, test « garde les cosmétiques du profil »: after reset and reload, `borderEffect_p1` is still `rainbow`.
- **Plan**: Decide with Tom whether cosmetics are progress. If yes, remove both keys in the reset and flip the test.
- **Issue**: #52
- **Status**: tested

### DEBT-P-25: Difficulty 2 unlocks before the level 20 boss is beaten
- **Where**: `src/App.jsx:675` (`unlockedDifficulty`), `src/utils/gameUtils.js:112` (`getExpectedDifficulty`)
- **Category**: bug
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: Two rules for the same thing. The selector uses `floor(level / 20) + 1`, so difficulty 2 is open at level 20, before the boss. The XP formulas use `floor((level - 1) / 20) + 1`, which still expects difficulty 1 there. The player can pick a harder difficulty than the game expects for one level.
- **Evidence**: `tests/characterization/platform/progression.test.jsx`, test « niveau 20 : la difficulté 2 est déjà débloquée, avant le boss ».
- **Plan**: Agree with Tom on one rule (the code comments say « after the boss »), expose it from `gameUtils.js` and use it in `App.jsx`, then flip the test.
- **Issue**: #53
- **Status**: tested

### DEBT-P-26: Parental check is a quiz any child can pass
- **Where**: `src/components/ui/ParentalVerificationModal.jsx:8`, `src/App.jsx:937` (`handleParentVerified`)
- **Category**: security
- **Severity**: medium
- **Likelihood**: medium
- **Risk**: 4 (medium × medium)
- **Priority**: P2
- **Effort**: M
- **Impact**: The answer is the hard-coded word FLOPPY DISK. Passing it sets the current profile's 6 skills to level 200, difficulty 7 and all 8 badges, and there is no way to undo it except a full reset. A child who learns the word skips the whole game.
- **Evidence**: `tests/characterization/platform/parental-verification.test.jsx`: « floppy disk » in any case is accepted, and the profile is maxed out.
- **Plan**: Accepted for the school project if the client agrees; otherwise a parent PIN chosen on first use. In both cases add a way to leave parent mode.
- **Issue**: #54
- **Status**: tested

### DEBT-P-27: Boss toast shows the boss level, not the level reached
- **Where**: `src/hooks/useBattle.js` (`celebrate`)
- **Category**: bug
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: After beating the level 20 boss the player is level 21, but the toast says « LEVEL 20 REACHED! ».
- **Evidence**: `tests/characterization/platform/progression.test.jsx`, test « vaincre le boss du niveau 20 ».
- **Plan**: Pass the new level, or reword the toast to « Boss defeated! » (with i18n), then flip the test.
- **Issue**: #55
- **Status**: tested

### DEBT-P-28: Dragging a card cancels itself when released on the card
- **Where**: `src/hooks/useCarousel.js` (`moveDrag`, `clickCard`)
- **Category**: bug
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: Drag the centre card by 140 px and release: the carousel moves one card, then the browser sends a `click` to the card just dragged, now a side card, and `clickCard` moves it back. The menu seems to ignore the gesture. Part of what makes it feel sluggish.
- **Evidence**: 24 Nov, in Electron with real mouse events, 3 tries out of 3, on `legacy-baseline` and on `dev`: released on the card, the centre card never changes; after a 600 ms pause or released outside the card, it does.
- **Plan**: In the Improve performance mission (menu): ignore the click that ends a drag, with a test first.
- **Fix**: 24 Nov, branch `fix/carousel-drag`. `useCarousel` remembers that a drag moved the carousel and ignores the click that ends it; the next press forgets it. Tests first: 4 failed before the fix (`useCarousel.test.js`, `carouselDrag.test.jsx`). Electron, real mouse events, 24 Nov, centre card changed, `dev` → fix, same counts at full speed and slowed down 4 times: dragged left and released on the card 0/5 → 5/5, dragged right 0/5 → 5/5. Released outside the card, plain clicks and a click right after a drag: 5/5 on both. With a 600 ms pause: 5/5 on both, except one try of the fix at full speed (4/5), cause not found, not seen again in 50 more tries of the fix (25/25 on `dev`). Not covered: a drag that starts and ends on the fight button of the card may still press it (as before), and touch screens were not tested.
- **Issue**: none
- **Status**: fixed

### DEBT-P-29: Every gesture of the menu draws the closed drawers again
- **Where**: `src/components/drawers/MenuDrawer.jsx`, `CosmeticsDrawer.jsx`, `src/components/ui/GlobalStyles.jsx`
- **Category**: performance
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: `App.jsx` holds all the state (DEBT-P-11), so each step of the carousel drew the three closed drawers and the 1,200-line style sheet again: more than half of the render time.
- **Evidence**: React profiler in Electron, [`docs/metrics/menu-renders.md`](metrics/menu-renders.md).
- **Plan**: `React.memo` where the profile justifies it, not everywhere.
- **Fix**: 24 Nov, branch `perf/menu-renders`. `React.memo` on the three components whose props were already stable: 5 clicks 84 → 38 ms, 1 drag 14 → 7 ms. Test first: `menuRenders.test.jsx` (2 failed before). Left: `SettingsDrawer` (from 7 ms gained to 2 ms lost per series of gestures, for changes in the save hook) and the 7 skill cards (Game zone).
- **Issue**: none
- **Status**: fixed

### DEBT-P-30: The glow of the auras is drawn again at every frame
- **Where**: `src/components/ui/GlobalStyles.jsx`, `aura-*-cycle` keyframes on `.mob-with-aura-container::before`
- **Category**: performance
- **Severity**: medium
- **Likelihood**: high
- **Risk**: 6 (medium × high)
- **Priority**: P1
- **Effort**: S
- **Impact**: the keyframes change `box-shadow` (up to 165 px of blur, on an element that also turns). The compositor cannot animate it, so each aura is painted again at every frame, menu at rest, received version included. The frame counter does not see it: 120 FPS on the Mac.
- **Evidence**: A/B in the same launch, 4 launches, full speed, median: processor used to draw 103 → 46 % of a core and 1,355 → 31 ms of drawing in 5 s when only the rotation is kept. One-off probe, not kept.
- **Plan**: fade two still shadows with `opacity`, which the compositor can animate. Re-measure with `npm run perf`.
- **Fix**: 24 Nov, branch `perf/aura-glow`. First shadow still, second one faded over it with `opacity` (lava, gradient, nature); plasma and frost lose a cycle that their `clip-path` almost hid. Look, frozen at four moments, mob hidden ([before / after](metrics/aura-glow.jpg)): average gap 0 to 3.2 out of 255 for the three, 0.32 for frost, 0.08 for plasma, 0 for the auras that did not change. Fewer colors in between: accepted. Probe, 6 launches: processor used to draw 95 → 46.5 % of a core, lower in each launch. Test first: `auraAnimations.test.jsx` (8 of 9 failed before). `npm run perf`, 9 launches: 111 → 49 %, better, the ranges do not overlap. Report: [`perf-aura-glow`](metrics/perf-aura-glow.md). Not measured: memory of the second glow on the graphics card. The `.aura-*` classes and their keyframes, that nothing used, were deleted afterwards (DEBT-P-16).
- **Issue**: none
- **Status**: fixed

### DEBT-P-31: Closed drawers keep their animations running
- **Where**: `src/components/drawers/CosmeticsDrawer.jsx` (13 animated borders), `SettingsDrawer.jsx` (profile cards: heart, 3 scrolling rows)
- **Category**: performance
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: a closed drawer is only moved off-screen; its animations run all the time and are painted at each frame.
- **Evidence**: `document.getAnimations()`, menu at rest. Same probe as P-30, auras already still: main thread 541 → 347 ms in 5 s, no painting left (605 → 0) when they are paused.
- **Plan**: stop them while the drawer is closed.
- **Fix**: 24 Nov, branch `perf/closed-drawers`. A closed drawer gets the class `drawer-closed`, that pauses every animation inside; they go on when it opens (checked in Electron: 13 of 13 and 4 of 4 run when open, 0 when closed). Compared in the same launch, 6 launches, work of the page in 5 s: today 538 ms, paused 388, `content-visibility: hidden` 385 (same gain, but lays out the content again at the opening), `visibility: hidden` 854 (worse). `npm run perf`, 9 launches: page 19.8 → 15.2 % of a core, better; drawing not conclusive. Test first: `closedDrawers.test.jsx` (4 of 5 failed before). Report: [`perf-closed-drawers`](metrics/perf-closed-drawers.md). No limit in the budget: the page of the same `dev` read 15 to 20 % in different sessions.
- **Issue**: none
- **Status**: fixed

### DEBT-P-32: Border and glow of the cards are painted at each frame of a carousel step
- **Where**: `src/components/skills/SkillCard.jsx` (card, Game zone)
- **Category**: performance
- **Severity**: low
- **Likelihood**: high
- **Risk**: 3 (low × high)
- **Priority**: P2
- **Effort**: S
- **Impact**: `transition-all` on the card animated `border-color` and `box-shadow` for 500 ms, two cards at each step; neither can be left to the compositor.
- **Evidence**: one-off probe in the same launch, 8 steps, 6 launches, median, before → after. Full speed: drawing 480 → 144 ms, page 531 → 479 ms. Slowed down 4 times: 387 → 87 ms, 1,654 → 1,418 ms. Lower in each launch.
- **Fix**: 25 Nov, branch `perf/carousel`. Transition removed from the card: border and glow change at once (also when the player picks a border color or reaches a level tier). `npm run perf`, 9 launches: not conclusive on every line (slow frames of the carousel 0.6 → 0.3 %, 120 FPS before and after; [`perf-carousel`](metrics/perf-carousel.md)). Test first: `carouselTransitions.test.jsx`.
- **Accepted**: the slots still animate `filter` (darkening and blur of the side cards) and `z-index`. Limiting them too gave almost nothing (page 479 → 459 ms, drawing 144 → 133 ms at full speed) and would remove a fade the player sees.
- **Issue**: none
- **Status**: fixed

### Triage done (16 Nov)

The items found while mapping are now P-10 to P-22. « No tests and no lint step in CI » was not numbered: it was fixed before triage (CI, quality gates in ADR-0001, characterization tests).

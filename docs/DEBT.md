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
- **Severity**: high | medium | low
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

## Summary

| ID | Title | Category | Severity | Effort | Issue | Status |
|---|---|---|---|---|---|---|
| DEBT-G-01 | UI and mob sounds never play | bug | high | S | #1 | open |
| DEBT-G-02 | BGM `.wav` files are too heavy | performance | medium | M | #3 | open |
| DEBT-G-03 | Speech recognition unverified in Electron | bug | high | M | #7 | open |
| DEBT-G-04 | Memory game match/mismatch sounds point to missing files | bug | medium | S | #9 | open |
| DEBT-G-05 | 3 of 4 themes have missing images | bug | high | S | #10 | open |
| DEBT-G-06 | Mob sound mapping incomplete | bug | low | S | #11 | open |
| DEBT-G-07 | Missing assets fail silently | maintainability | medium | S | #12 | open |
| DEBT-G-08 | 32 asset paths point to files that do not exist | tooling | medium | S | #13 | open |
| DEBT-G-09 | `SkillCard` holds every mini-game | maintainability | high | L | #14 | open |
| DEBT-G-10 | `SkillCard` timers are never cleared | bug | medium | M | #15 | open |
| DEBT-G-11 | `SkillCard` plays audio without `soundManager` | maintainability | low | S | #16 | open |
| DEBT-G-12 | Randomness cannot be controlled in game rules | testability | medium | M | #17 | open |
| DEBT-G-13 | `gameData.jsx` mixes content, assets and config | maintainability | medium | M | #18 | open |
| DEBT-G-14 | Dead code in the Jeu zone | dead code | low | S | #19 | open |
| DEBT-G-15 | `PhantomEvent` reads clock and storage directly | testability | low | S | #20 | open |
| DEBT-G-16 | Origin and license of game assets undocumented | legal | medium | M | #21 | open |
| DEBT-P-01 | Errors swallowed on first launch | bug | low | S | #2 | open |
| DEBT-P-02 | No Content-Security-Policy in Electron | security | medium | S | #4 | open |
| DEBT-P-03 | `electron/` excluded from lint | tooling | low | S | #5 | open |
| DEBT-P-04 | Public release on every push to `main` | tooling | medium | S | #6 | open |
| DEBT-P-05 | CI on Node 20, project on Node 24 | tooling | low | S | #8 | open |

---

## Zone Jeu (Tom)

`src/components/skills/`, `src/components/PhantomEvent.jsx`, `src/constants/gameData.jsx`, `src/constants/assets.js`, `src/utils/gameUtils.js`, `src/utils/mobDisplayUtils.js`, `src/utils/soundManager.js`, `public/assets/`.

### Bugs the player can see

#### DEBT-G-01: UI and mob sounds never play
- **Where**: `src/utils/soundManager.js:17-26` (`UI_SOUNDS`), `:248-285` (`playMobHurt`, `playMobDeath`, `playMobSay`)
- **Category**: bug
- **Severity**: high
- **Effort**: S
- **Impact**: no click, hit, fail, level-up, death, notification or mob sound in the whole game. Only the BGM and the Simon notes work.
- **Evidence**: the code loads `assets/sounds/ui/<name>.wav` and `assets/sounds/mob/<mob>/<sound>.wav`; the files are in `public/assets/sounds/ui/ui/` and `public/assets/sounds/mob/mob/<mob>/`. The 8 UI paths all fail the existence check (see DEBT-G-08). Already broken in the original archive.
- **Plan**: test that every path in `UI_SOUNDS` and every `MOB_FOLDER_MAP` folder exists under `public/`; then move the folders up one level (no code change), not the other way round.
- **Issue**: #1
- **Status**: open

#### DEBT-G-03: Speech recognition unverified in Electron
- **Where**: `src/App.jsx:999-1101` (`startVoiceListener`), `docs/MICROPHONE_FEATURE.md`
- **Category**: bug
- **Severity**: high (the Reading skill is unplayable without it)
- **Effort**: M
- **Impact**: the Reading skill is answered by voice only. `docs/MICROPHONE_FEATURE.md` says it works in the desktop app; nobody checked.
- **Evidence**: to do. Expected risk: `webkitSpeechRecognition` exists in Electron's Chromium but relies on Google's online speech service, which Electron builds do not ship keys for; it usually ends with a `network` error. Also needs microphone permission handling in `electron/main.cjs` (Imran's zone).
- **Plan**: run the packaged app, start a Reading battle, record what `recognition.onerror` gets. If it fails, the speech adapter (Notion task "Adapters audio + micro") gets a fallback: type the word or tap "I read it".
- **Issue**: #7
- **Status**: open

#### DEBT-G-04: Memory game match/mismatch sounds point to missing files
- **Where**: `src/constants/gameData.jsx:4` (`BASE_ASSETS.audio`), used in `src/components/skills/SkillCard.jsx:228, 338, 374, 409, 417`
- **Category**: bug
- **Severity**: medium
- **Effort**: S
- **Impact**: no sound when the player finds or misses a pair.
- **Evidence**: `BASE_ASSETS.audio` lists 10 files (`assets/sounds/match_success.wav`, `mismatch.wav`, `click.wav`, `bgm_1.wav`…); none exists. Only `match` and `mismatch` are used.
- **Plan**: covered by the asset existence test (DEBT-G-08). Fix: point `match`/`mismatch` to real sounds (e.g. `ui/successful_hit.wav`, `ui/fail.wav`) through `soundManager`, delete the 8 unused keys.
- **Issue**: #9
- **Status**: open

#### DEBT-G-05: 3 of 4 themes have missing images
- **Where**: `src/constants/gameData.jsx:175-213` (`THEME_CONFIG`)
- **Category**: bug
- **Severity**: high (Thèmes is one of our 4 features)
- **Effort**: S
- **Impact**: with the K-pop, Pokémon or Spy theme, the memory card backs show the 📦 placeholder; the Spy theme also has no logo.
- **Evidence**: `assets/themes/kpop_memorycard.jpg`, `pokemon_memorycard.jpg`, `spy_memorycard.jpg` and `spy_logo.png` do not exist in `public/assets/themes/`. Only Minecraft is complete.
- **Plan**: asset existence test (DEBT-G-08) per theme, then a theme contract test (every theme has the same keys and existing files) before adding new themes.
- **Issue**: #10
- **Status**: open

#### DEBT-G-06: Mob sound mapping incomplete
- **Where**: `src/utils/soundManager.js:29-81` (`MOB_FOLDER_MAP`)
- **Category**: bug
- **Severity**: low (hidden by DEBT-G-01 today)
- **Effort**: S
- **Impact**: once DEBT-G-01 is fixed, some mobs stay silent.
- **Evidence**: mapped but no folder on disk: Witch, Warden, Creaking. Mobs in `gameData` with no mapping: Bogged, Breeze, Parched, Herobrine. 9 folders on disk never used: husk, illusionist, silverfish, stray, vex, vindicator, zoglin, zombie_villager, zombified_piglin.
- **Plan**: test that every mob in `HOSTILE_MOBS`, `BOSS_MOBS`, `MINIBOSS_MOBS` has a sound folder or is explicitly listed as silent.
- **Issue**: #11
- **Status**: open

#### DEBT-G-10: `SkillCard` timers are never cleared
- **Where**: `src/components/skills/SkillCard.jsx:260-421`, e.g. `playSequence` at `:297-317`
- **Category**: bug
- **Severity**: medium
- **Effort**: M
- **Impact**: closing a battle during the Simon sequence or a memory flip lets the timers keep running: notes keep playing and state updates hit an unmounted or reset card.
- **Evidence**: 14 `setTimeout` in `SkillCard`, 0 `clearTimeout`, no cleanup returned from effects. `PhantomEvent.jsx` does it right (`:105-110`). To reproduce: start Patterns, close the battle while the sequence plays.
- **Plan**: characterization test with fake timers (Vitest) that unmounts mid-sequence and asserts no more notes; then keep timer ids in a ref and clear them on unmount/end.
- **Issue**: #15
- **Status**: open

### Code that slows us down

#### DEBT-G-07: Missing assets fail silently
- **Where**: `src/utils/soundManager.js:127, 136, 185, 255, 269, 283` and `SkillCard.jsx` (`.play().catch(() => {})`), `src/components/ui/SafeImage.jsx:8-17`
- **Category**: maintainability
- **Severity**: medium
- **Effort**: S
- **Impact**: this is why DEBT-G-01, G-04 and G-05 went unnoticed: a broken sound does nothing, a broken image becomes a 📦 box, nothing is logged.
- **Evidence**: every `play()` ends with an empty `catch`; `SafeImage` swallows `onError`.
- **Plan**: in development, log the failing path once (`console.warn` behind `import.meta.env.DEV`). Keep the silent fallback for players.
- **Issue**: #12
- **Status**: open

#### DEBT-G-08: 32 asset paths point to files that do not exist
- **Where**: `src/constants/gameData.jsx` (14), `src/constants/assets.js` (10), `src/utils/soundManager.js` (8)
- **Category**: tooling
- **Severity**: medium
- **Effort**: S
- **Impact**: root check missing behind DEBT-G-01, G-04, G-05. Nothing prevents a new broken path.
- **Evidence**: script that extracts every `'assets/…'` string in `src/` (248 static paths) and checks `public/`: 32 missing. Paths built with templates (`${folder}`) are not covered.
- **Plan**: turn it into a Vitest test (`assets.test.js`) that runs in CI. Later: build paths from one `assetPath()` helper so template paths are checked too.
- **Issue**: #13
- **Status**: open

#### DEBT-G-09: `SkillCard` holds every mini-game
- **Where**: `src/components/skills/SkillCard.jsx:65-778`
- **Category**: maintainability
- **Severity**: high (blocks the Trivia feature)
- **Effort**: L
- **Impact**: one component of 611 lines with complexity 107 (the worst in the project) renders the card and runs Simon, Memory, Writing, Reading, Math and Cleaning, with `challengeType` branches in the JSX and 21 props. Adding Trivia means adding branches to it.
- **Evidence**: `docs/metrics/baseline.md` (most complex and longest functions). `generateChallenge` in `App.jsx:383-420` duplicates the same `type ===` chain.
- **Plan**: characterization tests per mini-game first; then one component per game in `src/games/<game>/` behind a common interface (`{ challenge, onAnswer, difficulty }`) and a registry `{ math: MathGame, … }` that `SkillCard` and `generateChallenge` both use. Trivia becomes one new entry.
- **Issue**: #14
- **Status**: open

#### DEBT-G-11: `SkillCard` plays audio without `soundManager`
- **Where**: `src/components/skills/SkillCard.jsx:102, 228, 338, 374, 409, 417`
- **Category**: maintainability
- **Severity**: low
- **Effort**: S
- **Impact**: 6 `new Audio()` calls duplicate `soundManager`'s job (volume, error handling). Any change to audio (adapter, mute, preload) has to be done twice.
- **Evidence**: `grep -n "new Audio" src/components/skills/SkillCard.jsx`
- **Plan**: add `playAxolotlNote`, `playMatch`, `playMismatch` to `soundManager`; done as part of the audio adapter.
- **Issue**: #16
- **Status**: open

#### DEBT-G-12: Randomness cannot be controlled in game rules
- **Where**: `src/utils/gameUtils.js` (23 `Math.random`), `SkillCard.jsx` (5), `PhantomEvent.jsx` (3), `mobDisplayUtils.js` (1), `soundManager.js` (1)
- **Category**: testability
- **Severity**: medium
- **Effort**: M
- **Impact**: `generateMathProblem`, `getReadingWord`, `getWordForDifficulty`, mob picking cannot be tested with fixed inputs; tests can only check shapes and ranges.
- **Evidence**: `docs/metrics/baseline.md`, side effects table. The damage/HP/XP formulas (`gameUtils.js:93-165`) are already pure and testable as is.
- **Plan**: test the pure formulas now; pass a `random` function (default `Math.random`) to the generators, using the random adapter from Imran's task "Adapters horloge, aléatoire".
- **Issue**: #17
- **Status**: open

#### DEBT-G-13: `gameData.jsx` mixes content, assets and config
- **Where**: `src/constants/gameData.jsx` (416 lines)
- **Category**: maintainability
- **Severity**: medium
- **Effort**: M
- **Impact**: mobs, word lists, difficulty tables, asset paths, themes and skill definitions live in one file imported by 8 modules (highest fan-in). Adding a theme or a game touches it. It is `.jsx` but holds no JSX.
- **Evidence**: `docs/metrics/baseline.md`, dependencies section.
- **Plan**: split into `src/themes/` (one file per theme + contract), `src/games/*/content`, `src/constants/mobs.js`. Done together with the theme feature.
- **Issue**: #18
- **Status**: open

#### DEBT-G-14: Dead code in the Jeu zone
- **Where**: `src/constants/assets.js` (whole file), exports `generateMobWithAura` (`mobDisplayUtils.js:32`), `getItemsForLength` (`gameUtils.js:321`), `WRITING_ITEMS_BY_LENGTH`, `MOB_KEYS`, `formatDisplayName` (`gameData.jsx`), `UI_SOUND_NAMES`, `playMobSay` (`soundManager.js`), 8 unused keys of `BASE_ASSETS.audio`
- **Category**: dead code
- **Severity**: low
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
- **Effort**: S
- **Impact**: the cooldown (`phantomEvent_lastSpawn_v1`) cannot be tested without waiting real minutes or mocking globals.
- **Evidence**: `Date.now()` ×2, `localStorage` ×2, `Math.random()` ×3.
- **Plan**: use the clock, storage and random adapters once Imran's task lands.
- **Issue**: #20
- **Status**: open

### Weight and risk

#### DEBT-G-02: BGM `.wav` files are too heavy
- **Where**: `public/assets/sounds/bgm/`
- **Category**: performance
- **Severity**: medium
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
- **Effort**: M
- **Impact**: the game uses names and images from existing franchises (Minecraft mobs and blocks, Pokémon and K-pop themes) and sounds of unknown origin, and `build-exe.yml` publishes it as a public release. Nobody knows what may be redistributed.
- **Evidence**: no `LICENSE`, no credits file, no source for any asset.
- **Plan**: list assets by origin in `docs/ASSETS.md`; ask the client what they own; replace or remove what cannot be shipped before any public release. New themes we add use original or free-licensed assets only.
- **Issue**: #21
- **Status**: open

### Checked, no problem found

- The 37 hard-coded Nightmare/PEMDAS math answers (`gameUtils.js:190-210`) are all correct (checked by evaluating each expression).
- Generated math problems: subtraction never goes negative, division is always exact.
- Damage, mob HP and XP formulas (`gameUtils.js:93-165`) are pure functions: good first targets for tests.

---

## Zone Plateforme (Imran)

`src/App.jsx`, `src/components/drawers/`, `modals/`, `profile/`, `ui/`, `src/constants/achievements.js`, `src/utils/achievementUtils.js`, `electron/`, `.github/`, configs.

### DEBT-P-01: Errors swallowed on first launch
- **Where**: `src/App.jsx:172-200`
- **Category**: bug
- **Severity**: low
- **Effort**: S
- **Impact**: `Failed to parse theme` / `Failed to parse stats` warnings on a clean install; `JSON.parse(null)` is relied on to fall back to defaults.
- **Evidence**: clear `localStorage`, launch, read the console.
- **Plan**: TODO
- **Issue**: #2
- **Status**: open

### DEBT-P-02: No Content-Security-Policy in Electron
- **Where**: `electron/main.cjs`, `index.html`
- **Category**: security
- **Severity**: medium
- **Effort**: S
- **Impact**: Electron warns about it; any injected script would run without restriction.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #4
- **Status**: open

### DEBT-P-03: `electron/` excluded from lint
- **Where**: `eslint.config.js`
- **Category**: tooling
- **Severity**: low
- **Effort**: S
- **Impact**: the main process is never checked.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #5
- **Status**: open

### DEBT-P-04: Public release on every push to `main`
- **Where**: `.github/workflows/build-exe.yml`
- **Category**: tooling
- **Severity**: medium
- **Effort**: S
- **Impact**: every merge publishes a public GitHub Release.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #6
- **Status**: open

### DEBT-P-05: CI on Node 20, project on Node 24
- **Where**: `.github/workflows/build-exe.yml`, `.nvmrc`
- **Category**: tooling
- **Severity**: low
- **Effort**: S
- **Impact**: CI does not build with the same Node as the team.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #8
- **Status**: open

### To triage (found while mapping, for Imran to confirm)

- [ ] Switching profile does not reload `stats`, `selectedBorder` and `borderColor`; the save effect then writes the previous profile's stats and cosmetics into the new profile (`App.jsx:925` + `283`, `292`).
- [ ] `handleSuccessHit` is 268 lines with complexity 17; the `setSkills` callback inside it (`App.jsx:569`) has complexity 24.
- [ ] All state lives in `App.jsx` (28 `useState`, one 1,172-line function); the whole save blob is rewritten on every change.
- [ ] Same `localStorage` key read and parsed in 4 functions; no schema version.
- [ ] `setTimeout` in effects without cleanup (`App.jsx:1103`, `1106`).
- [ ] Volumes are not saved between launches.
- [ ] 28 `console.*` calls left in `App.jsx`.
- [ ] Dead code: `MenuDrawer_old.jsx` (also 214 of the 324 duplicated lines), `src/assets/react.svg`, `getAllAchievements`, `getAchievementsByCategory`.
- [ ] `GlobalStyles.jsx`: 1,217-line function returning CSS in a JS string.
- [ ] `generateChallenge` (`App.jsx:383`) repeats the `type ===` chain of `SkillCard` (see DEBT-G-09).
- [ ] No tests and no lint step in CI.

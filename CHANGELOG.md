# Changelog

Every change since the version we received (tag `legacy-baseline`, 12 Nov 2026), grouped by pull request. Debt items (`DEBT-G-xx`, `DEBT-P-xx`) refer to [`docs/DEBT.md`](docs/DEBT.md). Player-visible changes are marked **(player)**; everything else keeps the game behaving exactly as before.

Add a line in the same PR as the change, under **Unreleased**.

## Unreleased

Nothing yet.

## 2 Dec 2026: final delivery

`dev` merged into `main` for the defence. Covers every pull request merged on `dev` from 23 Nov to 30 Nov.

### Translation
- **(player)** Microphone texts in French (`menu.mic`: state, « tap to speak », « skip »). **Fixed:** « Mic permission denied » and « Mic not available » were taken for a wrong word and flashed red; the state of the microphone is now kept apart from what was heard. The lint rule on hardcoded texts covers `src/games/reading`.
- i18n core (`src/i18n/`, ADR-0006): `t()` with English fallback, languages found from `src/i18n/locales/<code>/`, chosen language saved (`language_v1`). No text translated yet: nothing changes on screen.
- Platform texts go through `t()` (`src/i18n/locales/en/menu.json`): home, level-up toast, death and restore screens, achievements, cosmetics and settings drawers, reset, bug report and parental modals, profile cards. Same English texts on screen: every test passes unchanged. A lint rule (`no-restricted-syntax`) now refuses a hardcoded text in these files. The word to type to confirm a reset comes from the language file.
- Platform data texts go through `t()`: achievement names, descriptions and tier names (`achievements.json`), border effects and badge names (`cosmetics.json`). They leave `src/constants/achievements.js` and `CosmeticsDrawer.jsx`, so English lives in one place. Two "Locked"/"Unlocked" labels written in a ternary, missed by the lint rule, now go through `t()`; the rule also catches that case and template-literal `title`s. A pseudo-language test renders the game with every text wrapped in ⟪ ⟫ and fails on any data text left out. Same English on screen: every existing test passes unchanged.
- Default profile name (« Player 1 ») comes from the language file, in the language of the moment when a profile is created or reset. Saved names never change, even when the language does (ADR-0006). Same names in English.
- Last hardcoded Platform texts in `App.jsx` go through `t()`: fullscreen button label (`title`, `aria-label`) and loot box items (« New Rank! », « Phantom Bonus! », now stored as a key and translated when shown), and the Phantom fly-by (`PhantomEvent.jsx`: image `alt`, « +1 Level! »). The lint rule now covers `src/components/ui/*.jsx` and `PhantomEvent.jsx` too, refuses a text in a ternary inside `alt`, `title`, `placeholder` or `aria-label`, the case that let the fullscreen label through. Left for the Game zone: skill names, theme names, `SkillCard` texts. The Phantom fly-by gets its first test: line coverage 87.9 % → 89.1 %, ratchet raised to 89 / 88 / 85 / 80.
- **(player)** French version of the Platform zone (`src/i18n/locales/fr/`) and a language picker in Settings, one button per language folder, each name written in its own language. The choice is common to every profile and saved (`language_v1`); a French browser opens the game in French, and `<html lang>` follows the choice (screen readers). Words the player must type follow the language: « EFFACER » to confirm a reset, « DISQUETTE » for the parental check (`menu.parental.answer`, it was hardcoded). Game zone texts (skill cards, skill and theme names, reading words) stay in English until `games.json` and `themes.json` exist.
- How to add a language: [`docs/add-a-language.md`](docs/add-a-language.md), linked from the README. Two French tests listed the languages exactly and broke when a third folder appeared (checked with a temporary copy of `en/`); they now follow the folders, so adding a language really means adding a folder. Two new checks on the language files: every folder has a `meta.json` (without it the parity test skipped the language), and the words to type are written in uppercase (« Effacer » or « Straße » could never be confirmed).
- **(player)** **Fixed:** the loot box showed the skill name in English (« Enchanting Table ») in a French game. It now stores the skill id and shows `games.skills.<id>.fantasyName`, the same text as the skill card (« Table d'enchantement »). The two pseudo-language tests of the loot box (boss beaten, Phantom caught) failed before.

### Performance
- **(player)** The cards no longer animate their border and glow at each step of the carousel (DEBT-P-32): they change at once; the slide, the transparency and the darkening are kept. Work of the drawing process for 8 steps, full speed, one Mac, one-off probe: 480 → 144 ms. `npm run perf`: not conclusive on this machine ([report](docs/metrics/perf-carousel.md)).
- Closed drawers pause their animations (DEBT-P-31): 13 animated borders, a heart and 3 scrolling rows ran off-screen all the time. `dev` → this change, menu at rest, one Mac ([report](docs/metrics/perf-closed-drawers.md)): processor used by the page 19.8 → 15.2 % of a core (better), drawing 50.9 → 50.9 % (not conclusive). Nothing changes on screen, except that the animations are still for the 300 ms a drawer slides out.
- **(player)** The glow of the auras no longer makes the game draw again at every frame (DEBT-P-30): `box-shadow` was animated, a still shadow and a second one faded with `opacity` replace it. `dev` → this change, menu at rest, one Mac ([report](docs/metrics/perf-aura-glow.md)): processor used to draw 111 → 49 % of a core (better), slow frames of the carousel 1.2 → 0.4 % (better), page 15.4 → 17 % (not conclusive), nothing else changes. The lava, gradient and nature auras have fewer colors in between ([before / after](docs/metrics/aura-glow.jpg)). Budget: new limit on the drawing process (70 %), slow frames of the carousel lowered from 5 to 2 %.
- `npm run perf` also measures the processor used at rest, by the page and by the drawing process: the work of `blur` and shadows that frames per second do not show. Received version → `dev`, menu at rest, processor at full speed, one Mac ([report](docs/metrics/perf-at-rest.md)): page 16.5 → 16.9 % of a core, drawing 91 → 113 %, both **not conclusive** (52 to 149 % between launches: the auras are drawn at random). Found with it, in both versions: the glow of the auras is drawn again at every frame (DEBT-P-30) and closed drawers keep their animations running (DEBT-P-31). No change in the game yet.
- Performance budget ([ADR-0008](docs/adr/0008-performance-budget.md)): `npm run perf` fails when a limit is passed. Received version → today, one Mac, processor slowed down 4 times, network on ([report](docs/metrics/perf-latest.md)): first paint 764 → 384 ms, blank window 463 → 80 ms, requests to the Internet 4 → 1, images in the page 199 → 8, menu ready 764 → 709 ms (not conclusive).
- **(player)** Loading screen with a real percentage, in `index.html` so that it is there before any script; the game is split from a 4 kB entry point and loaded behind it ([how](docs/architecture-current.md#4-startup-step-by-step)). The percentage counts finished steps (React, game code, first drawing, then fonts, background and images of the window), a missing file never blocks, and once drawn the game opens after 8 s at worst. Code that cannot be loaded shows a message instead of a still bar. The Electron window opens in the color of the loading screen. Measured `dev` → this change, processor slowed down 4 times ([report](docs/metrics/perf-loading-screen.md)): first paint 656 → 369 ms, blank window 371 → 91 ms, menu ready 662 → 647 ms (not conclusive: no cost seen). Four more small files at startup (the split bundle). The number stays still during the first drawing of the game, one block of about 80 % of the wait on a slow processor.
- **(player)** Lighter startup. The images of the three drawers (settings, achievements, cosmetics) wait for their first opening (`src/hooks/useWasOpened.js`), and the VT323 font is served by the game instead of Google (`src/assets/fonts/`, SIL Open Font License). Measured `dev` → this change, on one Mac with the processor slowed down 4 times and the network on ([report](docs/metrics/perf-startup-weight.md)): files loaded at startup 15.4 → 1.6 MB, menu ready 873 → 627 ms (an earlier run, before the texture was deferred too: 835 → 642), images in the page 230 → 8, requests to the Internet 4 → 1. Cost: the first opening of the settings creates 211 images, one frame of about 70 ms instead of 25 ([two launches](docs/metrics/drawers-opening.md)). The weight of `book.gif` is moved to that first opening (and to the achievements drawer), not removed. Still asked to the Internet: the texture of the skill cards (Game zone).
- `npm run perf` measures startup and menu smoothness in the real Electron game, two versions in turn, and writes `docs/metrics/perf-latest.md` (first report kept in `perf-first.md`) ([how](docs/metrics/README.md#performance)). First result, received version → `dev`, on one Mac with the processor slowed down 4 times and the network on: 15.6 MB of files are loaded at startup instead of 2.9 MB, 12.2 MB of it for one GIF, the Trivia icon (#75). The menu is ready 84 ms later (735 → 819 ms, p = 0.0036), but a second run of 6 launches gave +47 ms, not conclusive: the weight is certain, the delay is not. No change in the game yet.
- **(player)** **Fixed:** a second achievement toast (or loot box) stays its whole duration. The timer of the first one removed it too early (DEBT-P-13).
- The closed achievements and cosmetics drawers and the style sheet are no longer drawn again at each gesture of the menu (`React.memo`, DEBT-P-29). React time, processor slowed down 4 times: 5 clicks on the next card 84 → 38 ms, 1 drag 14 → 7 ms ([measures](docs/metrics/menu-renders.md)); frame rates not conclusive on this machine, 120 Hz before and after.
- **(player)** **Fixed:** dragging a card and releasing it on the card now changes the card (DEBT-P-28). The click sent at the end of the drag moved the carousel back, in the received version too. Found while measuring, checked with real mouse events in Electron: 0/5 → 5/5 in both directions.

### New game
- **(player)** **#75** Trivia mini-game (Game zone): questions from the Open Trivia Database, offline questions when the API does not answer. Games are plugged in through a registry ([`docs/ADD_A_GAME.md`](docs/ADD_A_GAME.md)); the CI limits Vitest to 2 workers.
- **#90** One component per mini-game, all plugged in through the registry (DEBT-G-09, Game zone): `SkillCard.jsx` 747 → 377 lines.

### Themes
- **#71** Each theme has its own manifest, checked when it is loaded ([ADR-0007](docs/adr/0007-theme-manifests.md), DEBT-G-13, Game zone).
- **(player)** **#67** Combat mobs wear themed costumes for K-pop, Pokemon and Spy (Game zone).
- **(player)** **#73** **Fixed:** the menu no longer moves when the theme changes, the logo has a fixed height (Game zone).
- **(player)** **#65** **Fixed:** the Spy theme shows its own background (DEBT-G-19, Game zone).

### Documentation
- ADR-0009: the mini-game registry (decision of 23 Nov, written down afterwards). ADR-0004 status updated: `App.jsx` uses the speech adapter.
- README « Not done, and why » (the old « Known issues » listed fixed bugs) and the residual debt in [`docs/DEBT.md`](docs/DEBT.md#residual-debt-for-the-next-team): the entries left (20 on 27 Nov), why, and where to start. Plans and evidence of P-01, P-02 and P-03 written (they said « TODO »), old line numbers corrected.
- Runbook: what to do when the Trivia API does not answer, checked in Electron with the API blocked.
- « Code health: before and after » in [`docs/DEBT.md`](docs/DEBT.md#code-health-before-and-after) measured again on 30 Nov (`npm run metrics`, `e054331`): 785 tests, line coverage 96.87 %, duplication 0.97 %, 55 side-effect calls. [`docs/metrics/latest.md`](docs/metrics/latest.md) regenerated.

### Saves
- **(player)** **Fixed:** music and sound volumes are kept between launches (DEBT-P-14), for all profiles (`bgmVolume_v1`, `sfxVolume_v1`). A missing or unreadable value, or a blocked storage, gives the old defaults, 30 % and 50 %.
- **(player)** **Fixed:** a save that cannot be read is kept under `<key>_broken` instead of being lost under the default values (DEBT-P-01). Key names and save format do not change.
- **(player)** **Fixed:** the profile cards in Settings showed a stray comma after the number and the name (« P2, Player 2, »). They now read « P2 Player 2 » (DEBT-P-21).
- **(player)** **Fixed:** nine icon-only buttons of the Platform zone had no name for screen readers: settings, cosmetics, achievements, bug report, the two arrows of the carousel, the check that saves a profile name and the close cross of the reset and parental windows (DEBT-P-22). They now have a translated `aria-label` (`menu.buttons.*`, English and French), checked by a test (menu at start, name being edited, reset and parental windows). Left: the − and + difficulty buttons of the skill cards (Game zone). The rename pencil of the profile card is now a real button, named and usable with the keyboard.

### Microphone
- **(player)** **Fixed:** after a silence (or when another tab takes the microphone), the Reading card showed « Listening... » with a dead mic button. It now says « Mic Off » and the button starts listening again. The microphone no longer restarts on its own: it did only after being started by hand, and then without end.
- **(player)** **Fixed:** when the microphone fails, the Reading card says it, stops listening, and the mic button tries again (DEBT-G-03). In the desktop app it showed « Listening... » for ever with a dead button; after switching it off and on, it restarted without end, and it could start again after the battle. After a death the microphone stayed open and the next Reading battle did not listen: it is now turned off at death. Coverage ratchet 96 / 96 / 95 / 91.

### Game rules
- The challenges (math, reading, writing) are drawn from the injected `random`, no longer from `Math.random` (DEBT-G-12): a test gives the draws. Same draws as before with the same seed. `Math.random` in `gameUtils.js` 23 → 6, lint ratchet 93 → 76.
- The mobs and auras (new profile, old save, next mob, card) are drawn from the injected `random` too (DEBT-G-12). Same draws as before with the same seed. `Math.random` in `gameUtils.js` 6 → 1 (dead code). Ratchets: lint 76 → 69, coverage 95 / 95 / 93 / 89.
- The Phantom reads the injected storage, clock and random (DEBT-G-15): its waiting times, direction and clicks are tested with fixed values (timers still faked by the tests). Loading the game and one Reading battle, twice with the same seed, give the same result. Ratchets: lint 69 → 66, coverage 95 / 95 / 94 / 89.
- The music picks its tracks with the injected `random` (DEBT-G-12). Its player is made by `App.jsx` (`createBGMManager`), it was a single instance kept by the module (`getBGMManager`). Same tracks as before with the same seed. It stops when the game is removed (hot reload in development). Start, volume and stop are tested. Lint ratchet 66 → 65.
- Trivia draws its offline question and the order of the answers from the game's `random` (DEBT-G-12), no longer from one made by the deck. Offline, a seeded game asks the same questions with the answers in the same order; the questions of the API come from the network, so they cannot be replayed. The draws after a Trivia question shift, with no effect for the player (the game has no seed).

### Quality gates
- `electron/` is linted too (DEBT-P-03): CommonJS, Node globals, ESLint and SonarJS recommended rules as errors. `electron/main.cjs` had nothing to fix.
- ESLint refuses `Math.random` outside `src/services/random.js` (DEBT-G-12, fixed). The last other call was in `getItemsForLength`, dead code, deleted (49 lines, DEBT-G-14). Ratchets: lint 65 → 63, coverage 96 / 96 / 94 / 90.
- Unused `.aura-*` styles deleted from `GlobalStyles.jsx`; no rule in use changes (DEBT-P-16).
- No more `console.log` in the game, one of them wrote what the child said to the microphone (DEBT-P-15); ESLint refuses new ones.
- Dead code of the Platform zone deleted (DEBT-P-16, 240 lines): duplication 1.36 → 0.99 %, lint 95 → 94, line coverage 93.77 → 94.9 %. Ratchets: duplication 6 → 2 %, lint 94, coverage 94 / 94 / 93 / 88.
- Coverage ratchet raised to 90 / 89 / 86 / 82 (gain of #75, not taken then), then 90 / 89 / 87 / 82 (tests of the drawers) and 90 / 90 / 88 / 82 (loading screen) and lint ratchet lowered to 123 (3 unused imports removed from `App.jsx`).
- SonarJS findings are errors in `src/platform` too. The folder was in the 80 % coverage rule but missing from the strict lint list, so a new smell there was only a warning (no smell found in its code today). Lint ratchet lowered 138 → 126, the measured count: theme manifests (#71) removed 15 warnings without lowering it, and the slack let 3 new ones in with Trivia (#75).

## 23 Nov 2026: sounds and themes

- **#60** (Game zone) **Fixed (player):** UI and mob sounds play again, the sound folders were moved to where the code loads them (DEBT-G-01); memory match/mismatch sounds use existing files (DEBT-G-04); each theme has its own card back, and Spy has a logo (DEBT-G-05).
- **#61** Current architecture with diagrams, testing strategy in the README, this changelog, the runbook, ADR-0005, ADRs linked to the debt items, pull request template with before/after metrics.

## 20 Nov 2026: `App.jsx` split into hooks

- **#59** `usePersistence`: the game save of the open profile (skills, theme, stats, cosmetics) moves out of `App.jsx`. The backward-compatibility code for old saves becomes a rule table (`fillMissingFields`), checked equal to the old code on 402 generated saves. A regression introduced inside this PR (an old save whose completion failed went back to level 1) was found by the test written for the diff-coverage gate, and fixed before merge: it never reached `dev`. DEBT-P-11.
- **#58** `useCarousel` and `useAchievements` out of `App.jsx`, frozen first by 9 characterization tests (sounds included). DEBT-P-11.
- **#57** Microphone goes through the `speech` service; one place reads and writes a profile save, with a `version` field (DEBT-P-12, fixed); `useProfiles` hook (DEBT-P-11). **Fixed (player):** switching profile no longer overwrites the new profile's stats and border with the previous profile's (DEBT-P-10), and records today's login for the opened profile.
- `App.jsx`: 1,493 → 1,188 lines; lint warnings 147 → 138; line coverage 78 % → 87 %.
- Metrics re-measured after #58 and #59 (`docs/metrics/latest.*`, commits `33b19b2`, `24d1ba5`), pushed directly to `dev` without a pull request. From now on they go in the PR they measure.

## 18 Nov 2026: I/O adapters

- **#34** Clock, random (seeded) and storage go through injected services (`ServicesProvider`, ADR-0003). Tests become deterministic.
- **#32** Speech adapter: the Web Speech API is touched in one module only, and the reading answer check is shared (DEBT-G-03, speech ADR).
- **#33** Characterization tests: rename, reset, progression, parental check. Found DEBT-P-23 to P-27.
- **#56** Debt register entries linked to GitHub issues #35 to #55.

## 16 Nov 2026: safety net

- **#29** Characterization tests: profiles, save, achievements. Found DEBT-P-10.
- **#30** Debt register, Platform zone (DEBT-P-01 to P-22).
- **#24** Quality gates: coverage ratchet, ESLint + SonarJS static analysis, duplication (jscpd), dependency audit.
- **#25** No branch protection (no admin rights): team rule « every change through a pull request » written down, DEBT-P-09.
- **#26** Diff coverage gate: 100 % of new files, 80 % of changed lines; ADR-0001 (why these gates).
- **#22** CI on the Epitech self-hosted runners.
- **#23, #28** Formatting and CI fixes.
- **#31** Repository hygiene: pull request and issue templates.
- Test setup (Vitest, Testing Library, v8 coverage) and the first CI workflow.
- Characterization tests for assets, challenge generators and mini-games (Game zone). Found DEBT-G-17, G-18.
- All game audio goes through one adapter, `src/services/audio.js` (DEBT-G-11, ADR-0002). Pushed directly to `dev`, without a pull request.

## 12–13 Nov 2026: diagnosis

- First push: the project exactly as received (`legacy-baseline`).
- README: install, run, build; Node version pinned; `electron:watch` script.
- Code map (`docs/architecture.md`), `npm run metrics` and its baseline (`docs/metrics/baseline.md`).
- Debt register, Game zone (DEBT-G-01 to G-16), risk matrix and attack plan.

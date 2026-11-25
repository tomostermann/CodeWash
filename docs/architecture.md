# Architecture: code map

Snapshot of the legacy code as imported (tag `legacy-baseline`). This file describes what **is**, not what should be. Problems spotted while mapping are listed in [`DEBT.md`](DEBT.md).

> **Current architecture** (after the refactoring, with up-to-date diagrams): [`architecture-current.md`](architecture-current.md).

## 1. Overview

```
index.html
└── src/main.jsx            React root
    └── src/App.jsx         1,492 lines: all game state, persistence, battles, voice, layout
        ├── components/     UI (receives everything through props)
        ├── utils/          game rules, sounds, achievements
        └── constants/      static game data (mobs, words, themes, skills)

electron/main.cjs           Desktop shell: opens a BrowserWindow on dist/ (or --dev-server=<url>)
scripts/electron-watch.mjs  Dev launcher: Vite dev server + Electron with hot reload
.github/workflows/          One workflow: Windows .exe build + public release on push to main
```

There is no router, no global store (Context/Redux) and no backend. **`App.jsx` owns all state** and passes it down as props. Everything is saved in the browser's `localStorage`.

## 2. Files by size

| Lines | File | Role | Zone |
|---:|---|---|---|
| 1,492 | `src/App.jsx` | State, persistence, battle logic, voice recognition, render tree | Plateforme |
| 1,302 | `src/components/ui/GlobalStyles.jsx` | One `<style>` string of global CSS (animations, themes) | Plateforme |
| 778 | `src/components/skills/SkillCard.jsx` | Skill card + every mini-game (Simon, memory, writing, reading UI…) | Jeu |
| 416 | `src/constants/gameData.jsx` | Assets, mobs, words, difficulty content, `THEME_CONFIG`, `SKILL_DATA` | Jeu |
| 363 | `src/utils/gameUtils.js` | Mob picking, damage/HP/XP formulas, challenge generation | Jeu |
| 322 | `src/components/drawers/CosmeticsDrawer.jsx` | Themes and border effects | Plateforme |
| 318 | `src/constants/achievements.js` | Achievement definitions and tiers | Plateforme |
| 287 | `src/utils/soundManager.js` | BGM shuffle, UI sounds, mob sounds, volumes | Jeu |
| 262 | `src/components/drawers/MenuDrawer.jsx` | Stats, badges, achievements panel | Plateforme |
| 231 | `src/components/drawers/MenuDrawer_old.jsx` | **Dead**: never imported, deleted on 25 Nov | — |
| 217 | `src/utils/achievementUtils.js` | Default stats, unlock and tier checks | Plateforme |
| 150 | `src/components/PhantomEvent.jsx` | Random flying "phantom" bonus event | Jeu |
| 142 | `src/components/profile/ProfileCard.jsx` | Profile switch/rename | Plateforme |
| 125 | `src/components/ui/ParentalVerificationModal.jsx` | Math question gate for parents | Plateforme |
| 107 | `src/components/modals/ResetModal.jsx` | Reset confirmation | Plateforme |
| ≤ 93 | `PixelHeart`, `AchievementToast`, `SettingsDrawer`, `MobWithAura`, `mobDisplayUtils`, `assets.js`, `SafeImage`, `BugReportModal`, `main.jsx` | Small UI pieces and helpers | mixed |

Total `src/`: about 7,200 lines, 2 files (App.jsx and SkillCard.jsx) hold 31 % of them.

## 3. Dependency graph

```mermaid
graph TD
  main[main.jsx] --> App[App.jsx]

  App --> SkillCard
  App --> PhantomEvent
  App --> MenuDrawer
  App --> SettingsDrawer
  App --> CosmeticsDrawer
  App --> ResetModal
  App --> BugReportModal
  App --> AchievementToast
  App --> GlobalStyles
  App --> PixelHeart
  App --> SafeImage

  SettingsDrawer --> ProfileCard
  ProfileCard --> ParentalVerificationModal
  SkillCard --> ParentalVerificationModal
  SkillCard --> MobWithAura
  MobWithAura --> SafeImage

  App --> gameUtils
  App --> soundManager
  App --> achievementUtils
  App --> mobDisplayUtils
  App --> gameData

  SkillCard --> gameData
  SkillCard --> soundManager
  SkillCard --> gameUtils
  SkillCard --> mobDisplayUtils
  PhantomEvent --> gameData
  PhantomEvent --> soundManager
  MenuDrawer --> gameData
  MenuDrawer --> achievements
  MenuDrawer --> achievementUtils
  MenuDrawer --> gameUtils
  CosmeticsDrawer --> gameData
  CosmeticsDrawer --> achievements
  ProfileCard --> gameData
  AchievementToast --> achievements

  gameUtils --> gameData
  achievementUtils --> achievements
```

Observations:

- The graph is a **star around `App.jsx`**: it imports 11 components and 5 utility/constant modules. No component imports another feature component.
- `gameData.jsx` is imported by 7 modules: changing a mob, a word list or a theme touches the whole app.
- No cycles.
- **Never imported** (dead code): `src/constants/assets.js`, `src/components/drawers/MenuDrawer_old.jsx`, `src/assets/react.svg`.
- **Exported but never used outside their file**: `generateMobWithAura`, `getItemsForLength`, `getExpectedDifficulty`, `getDifficultyMultiplier` (only used internally), `WRITING_ITEMS_BY_LENGTH`, `MOB_KEYS`, `formatDisplayName`, `getAllAchievements`, `getAchievementsByCategory`, `UI_SOUND_NAMES`, `playMobSay`.

## 4. Inside `App.jsx`

### 4.1 State (28 `useState`, 5 `useRef`)

| Group | State | Persisted? |
|---|---|---|
| Profiles | `currentProfile`, `profileNames`, `parentStatus` | yes, own keys |
| Progress | `skills` (per skill: level, xp, difficulty, badges, mob HP, current mob, auras…), `activeTheme`, `stats` | yes, one key per profile |
| Battle | `battlingSkillId`, `battleDifficulty`, `challengeData`, `playerHealth`, `damageNumbers`, `bossHealing`, `lootBox`, `showDeathOverlay`, `showLevelRestored` | no |
| Voice | `isListening`, `spokenText` + `recognitionRef`, `challengeDataRef` | no |
| Carousel | `selectedIndex`, `isDragging`, `dragStartX` | no |
| UI panels | `isMenuOpen`, `isSettingsOpen`, `isCosmeticsOpen`, `isResetOpen`, `isBugReportOpen`, `isFullscreen`, `achievementToast` | no |
| Audio | `bgmVol`, `sfxVol` + `bgmManager` ref | **no** (reset at each launch) |
| Cosmetics | `selectedBorder`, `borderColor` | yes, per profile |
| Misc | `damageIdRef`, `loginTrackedRef` | no |

Derived with `useMemo`: `unlockedBorders` (from badges), `unlockedAchievements` (from stats + skills).

### 4.2 Effects (9 `useEffect`)

| Line | Trigger | What it does |
|---:|---|---|
| 283 | skills, profile, theme, names, parent status, stats | Writes **everything** to `localStorage` on every change |
| 292 | border, color, profile | Writes cosmetics to `localStorage` |
| 335 | `bgmVol` | Sets BGM volume |
| 340 | `sfxVol` | Sets SFX volume |
| 345 | `challengeData` | Mirrors state into `challengeDataRef` for the speech callback |
| 350 | mount | Listens to `fullscreenchange` |
| 1103 | `lootBox` | Hides the loot box after 4 s (`setTimeout`, no cleanup) |
| 1106 | `achievementToast` | Hides the toast after 6 s (`setTimeout`, no cleanup) |
| 1113 | mount | Records today's date in `stats.loginDates` |

### 4.3 Functions

| Lines | Function | Notes |
|---|---|---|
| 55–240 | `getStorageKey`, `loadSkills`, `loadTheme`, `loadStats`, `getProfileStats` | Persistence. Each re-reads and re-parses the same key; fallback to the old `heroSkills_v23` key for profile 1 |
| 383–420 | `generateChallenge` | `if (type === …)` chain for the 6 skills |
| 422–442 | `checkAchievements` | Compares old/new stats, shows a toast |
| **444–806** | **`handleSuccessHit`** | **~360 lines**: right/wrong answer, damage, mob HP, death, level up, badges, loot, boss heal, encounter type, stats, achievements, sounds. Main hotspot |
| 807–862 | `setSkillDifficulty`, `handleThemeChange`, `handleBorderChange` | |
| 864–892 | `handlePhantomLevelAward` | Reward from `PhantomEvent` |
| 894–923 | `startBattle`, `endBattle` | Starts BGM and the voice listener for reading |
| 925–983 | `handleSwitchProfile`, `handleRenameProfile`, `handleParentVerified`, `handleReset` | Switch reloads skills and theme but **not** `stats` nor cosmetics. Reset writes `localStorage` directly then `window.location.reload()` |
| 985–1101 | `stopVoiceRecognition`, `startVoiceListener`, `toggleMicListener` | `webkitSpeechRecognition` only, matching through `HOMOPHONES` |
| 1129–1176 | `getVisibleItems`, drag handlers, `handleCardClick` | Skill carousel |
| 1177–… | `getAuraForSkill`, then the JSX render | `SkillCard` gets 21 props |

## 5. Where state lives

| Data | Owner | Storage | Key(s) |
|---|---|---|---|
| Current profile | `App` | localStorage | `currentProfile_v1` |
| Profile names | `App` | localStorage | `heroProfileNames_v1` |
| Parent verified | `App` | localStorage | `heroParentStatus_v1` |
| Skills + theme + stats | `App` | localStorage, one JSON blob | `heroSkills_v23_p{1,2,3}` (+ legacy `heroSkills_v23` for profile 1) |
| Border effect / color | `App` | localStorage | `borderEffect_p{n}`, `borderColor_p{n}` |
| Phantom cooldown | `PhantomEvent` | localStorage | `phantomEvent_lastSpawn_v1` |
| Mini-game progress (Simon, memory grid…) | `SkillCard` local state | memory only | — |
| SFX volume | `soundManager` module variable | memory only | — |
| BGM player | `soundManager` singleton | memory only | — |

No schema version and no migration besides the `heroSkills_v23` fallback.

## 6. Side effects and I/O

Counted by `npm run metrics` on `src/` (see [`metrics/baseline.md`](metrics/baseline.md)). These are the calls to wrap behind adapters (clock, random, storage, audio, speech) before writing tests.

| Kind | Count | Files |
|---|---:|---|
| `Math.random` | 35 | gameUtils 23, SkillCard 5, PhantomEvent 3, App 2, soundManager 1, mobDisplayUtils 1 |
| `localStorage` | 30 | App 28, PhantomEvent 2 |
| `setTimeout` / `setInterval` | 30 | SkillCard 14, App 13, PhantomEvent 3 |
| Audio (`new Audio`, `.play()`) | 25 | soundManager 12, SkillCard 12 (**bypasses soundManager**), App 1 |

> **Update (DEBT-G-11, `refactor/audio-speech-adapters`)**: audio now has a single entry point. `src/services/audio.js` is the only module that creates `Audio` elements; `soundManager` uses it, and `SkillCard` calls `soundManager` (`playAxolotlNote`, `playMatch`, `playMismatch`). See [ADR-0002](adr/0002-audio-adapter.md). Speech recognition follows the same pattern: `src/services/speech.js`, [ADR-0004](adr/0004-speech-adapter.md) (App.jsx still calls `webkitSpeechRecognition` directly until Imran switches it).
| `console.*` | 28 | App only |
| `Date.now` / `new Date` | 4 | PhantomEvent 2, achievementUtils 1, App 1 |
| Speech recognition | 4 | App only (`window.webkitSpeechRecognition`) |
| Fullscreen / reload | 4 | App only |
| `createPortal` | 2 | SkillCard, ParentalVerificationModal |

Total: 156 side-effect calls (fullscreen and portals not counted), most of them in `App.jsx`, `SkillCard.jsx` and `gameUtils.js`.

## 7. Assets

- Served from `public/assets/` and referenced with **relative string paths** (`assets/...`) spread over `gameData.jsx`, `soundManager.js` and `SkillCard.jsx`.
- Sounds on disk: `sounds/axolotl/*.wav`, `sounds/bgm/*.wav`, `sounds/ui/*.wav`, `sounds/mob/<mob>/*.wav` (moved up one level for DEBT-G-01).
- Paths in code that do **not** match the disk:
  - `soundManager` → `sounds/ui/x.wav`, `sounds/mob/<mob>/…` (extra `ui/` and `mob/` folder on disk);
  - `BASE_ASSETS.audio` in `gameData.jsx` pointed to `sounds/match_success.wav`, `sounds/mismatch.wav`… none of these files existed. Removed with DEBT-G-04: match/mismatch now reuse `ui/successful_hit.wav` and `ui/fail.wav`.

## 8. Electron and build

- `electron/main.cjs` (60 lines): one `BrowserWindow` 1280×720, `contextIsolation: true`, `nodeIntegration: false`, no preload, no CSP. Loads `dist/index.html`, or the URL given with `--dev-server=`. Devtools shortcuts are blocked when packaged.
- `vite.config.js` builds to `dist/` with `base: './'` (relative paths) so `file://` works in Electron.
- `electron-builder` config is in `package.json` (`build` key).
- CI: `.github/workflows/build-exe.yml` builds the Windows `.exe` on Node 20 and publishes a GitHub Release on every push to `main`. No lint, no tests in CI.

## 9. Hotspots (confirmed by `npm run metrics`)

1. `App.jsx` → `handleSuccessHit` (~360 lines, game rules mixed with UI state and sounds).
2. `SkillCard.jsx`: 6 mini-games in one component, `challengeType` branches in the JSX, its own audio and timers.
3. `App.jsx` persistence: same key read and parsed in 4 places, written on every state change.
4. `gameData.jsx`: content, assets and config mixed in one file imported by 7 modules.
5. `gameUtils.js`: pure formulas mixed with `Math.random` (23 calls), so not testable as is.

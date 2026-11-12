# Debt register

Every known problem in the legacy code, before anything is fixed. Code map: [`architecture.md`](architecture.md). Baseline: tag `legacy-baseline`.

## How to use this file

- **One entry = one problem.** It gets an ID, a GitHub issue (label `debt` + zone), a test that shows it, then a fix.
- **IDs**: `DEBT-G-xx` for the Jeu zone (Tom), `DEBT-P-xx` for the Plateforme zone (Imran). Numbers are never reused.
- **Status**: `open` → `tested` (a test reproduces it) → `fixed` (test green, PR merged) / `wontfix` (with a reason).

### Entry format

```md
### DEBT-G-00: short title
- **Where**: `path/file.js:line`
- **Category**: bug | security | performance | maintainability | dead code | tooling | docs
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
| high | Broken feature, data loss, or security hole |
| medium | Wrong behavior in some cases, or blocks testing/refactoring |
| low | Cost to read or maintain, no visible effect for the player |

## Summary

| ID | Title | Category | Severity | Effort | Status |
|---|---|---|---|---|---|
| DEBT-G-01 | UI and mob sounds never play | bug | high | S | open |
| DEBT-G-02 | BGM `.wav` files are too heavy | performance | medium | M | open |
| DEBT-G-03 | Speech recognition unverified in Electron | bug | medium | M | open |
| DEBT-P-01 | Errors swallowed on first launch | bug | low | S | open |
| DEBT-P-02 | No Content-Security-Policy in Electron | security | medium | S | open |
| DEBT-P-03 | `electron/` excluded from lint | tooling | low | S | open |
| DEBT-P-04 | Public release on every push to `main` | tooling | medium | S | open |
| DEBT-P-05 | CI on Node 20, project on Node 24 | tooling | low | S | open |

---

## Zone Jeu (Tom)

`src/components/skills/`, `src/components/PhantomEvent.jsx`, `src/constants/gameData.jsx`, `src/utils/gameUtils.js`, `src/utils/mobDisplayUtils.js`, `src/utils/soundManager.js`, `public/assets/`.

### DEBT-G-01: UI and mob sounds never play
- **Where**: `src/utils/soundManager.js:17-60`
- **Category**: bug
- **Severity**: high
- **Effort**: S
- **Impact**: no click, hit, level-up or mob sound for the player.
- **Evidence**: code loads `assets/sounds/ui/x.wav` and `assets/sounds/mob/<mob>/…`; files are in `sounds/ui/ui/` and `sounds/mob/mob/<mob>/`. Already broken in the original archive.
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### DEBT-G-02: BGM `.wav` files are too heavy
- **Where**: `public/assets/sounds/bgm/`
- **Category**: performance
- **Severity**: medium
- **Effort**: M
- **Impact**: up to 50 MB per track (~200 MB total), so a heavy repo (`.git` ~205 MB), build (`dist/` 252 MB) and installer.
- **Evidence**: `du -sh public/assets/sounds/bgm`
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### DEBT-G-03: Speech recognition unverified in Electron
- **Where**: `src/App.jsx:985-1101`
- **Category**: bug
- **Severity**: medium
- **Effort**: M
- **Impact**: the Reading skill may not work in the desktop app; `docs/MICROPHONE_FEATURE.md` says it does, nobody checked.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### To triage (found while mapping, see `architecture.md`)

- [ ] Memory game match/mismatch sounds point to files that do not exist (`BASE_ASSETS.audio` in `gameData.jsx:4`).
- [ ] `SkillCard.jsx` plays audio with `new Audio` directly (12 calls), bypassing `soundManager` and its SFX volume.
- [ ] `SkillCard.jsx` (778 lines) holds 6 mini-games; `challengeType` branches in JSX; 21 props.
- [ ] `gameUtils.js`: 23 `Math.random` calls inside the rules, no way to test with a fixed seed.
- [ ] `gameData.jsx` mixes content, asset paths and config; imported by 7 modules.
- [ ] Asset paths are hard-coded strings in 3 files.
- [ ] Dead exports: `generateMobWithAura`, `getItemsForLength`, `WRITING_ITEMS_BY_LENGTH`, `MOB_KEYS`, `formatDisplayName`, `UI_SOUND_NAMES`, `playMobSay`.
- [ ] `PhantomEvent.jsx` reads `Date.now` and `localStorage` directly.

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
- **Issue**: #
- **Status**: open

### DEBT-P-02: No Content-Security-Policy in Electron
- **Where**: `electron/main.cjs`, `index.html`
- **Category**: security
- **Severity**: medium
- **Effort**: S
- **Impact**: Electron warns about it; any injected script would run without restriction.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### DEBT-P-03: `electron/` excluded from lint
- **Where**: `eslint.config.js`
- **Category**: tooling
- **Severity**: low
- **Effort**: S
- **Impact**: the main process is never checked.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### DEBT-P-04: Public release on every push to `main`
- **Where**: `.github/workflows/build-exe.yml`
- **Category**: tooling
- **Severity**: medium
- **Effort**: S
- **Impact**: every merge publishes a public GitHub Release.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### DEBT-P-05: CI on Node 20, project on Node 24
- **Where**: `.github/workflows/build-exe.yml`, `.nvmrc`
- **Category**: tooling
- **Severity**: low
- **Effort**: S
- **Impact**: CI does not build with the same Node as the team.
- **Evidence**: TODO
- **Plan**: TODO
- **Issue**: #
- **Status**: open

### To triage (found while mapping, for Imran to confirm)

- [ ] Switching profile does not reload `stats`, `selectedBorder` and `borderColor`; the save effect then writes the previous profile's stats and cosmetics into the new profile (`App.jsx:925` + `283`, `292`).
- [ ] `handleSuccessHit` is ~360 lines (`App.jsx:444-806`).
- [ ] All state lives in `App.jsx` (28 `useState`); the whole save blob is rewritten on every change.
- [ ] Same `localStorage` key read and parsed in 4 functions; no schema version.
- [ ] `setTimeout` in effects without cleanup (`App.jsx:1103`, `1106`).
- [ ] Volumes are not saved between launches.
- [ ] 28 `console.*` calls left in `App.jsx`.
- [ ] Dead code: `MenuDrawer_old.jsx`, `src/constants/assets.js`, `src/assets/react.svg`, `getAllAchievements`, `getAchievementsByCategory`.
- [ ] `GlobalStyles.jsx`: 1,302 lines of CSS in a JS string.
- [ ] No tests and no lint step in CI.

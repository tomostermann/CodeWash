# ADR-0005: Split `App.jsx` into platform hooks, keep the save format

- **Status**: Accepted
- **Date**: 2026-11-20
- **Deciders**: Imran Nogueira (author), Tom Ostermann (review in the PRs)
- **Related**: DEBT-P-10, DEBT-P-11, DEBT-P-12, ADR-0003, PR #57, #58, #59

## Context

`App.jsx` held the whole game in one 1,493-line component: 31 `useState` calls, every save, the carousel, the achievements toast and the battle logic (DEBT-P-11). The same save key was read and parsed in four functions, with no format version (DEBT-P-12). A profile switch reloaded only part of the state, so the save effect wrote the old profile's stats into the new one (DEBT-P-10, data loss).

Constraints: the saves of real players must keep loading; the Game zone (battle logic, mini-games) belongs to Tom; every step must keep the characterization tests green.

## Decision

1. **One module owns the save format**: `src/platform/profileSave.js` reads and writes a profile save. It adds a `version: 1` field under the **same key** (`heroSkills_v23_pN`); a save without `version` reads as version 1, so no migration is needed.
2. **Platform state moves into hooks**, one per concern, each tested alone with `renderHook` and fake services:
   - `useProfiles`: open profile, names, parental check;
   - `usePersistence`: skills, theme, stats, cosmetics, their save, `loadProfile` for a switch;
   - `useAchievements`: unlocked list and toast;
   - `useCarousel`: center card, drag, side arrows.
3. Hooks get I/O through `useServices()` (ADR-0003), never from a browser global.
4. **The battle logic stays in `App.jsx`** until the Game zone extracts it (`useBattle`, Tom).
5. Each hook is extracted only after characterization tests through `<App />` cover its behavior; the PR that moves the code changes no test assertion, except the one bug fix it announces.

## Options considered

| Option | For | Against |
|---|---|---|
| **Hooks + one save module, same key (chosen)** | No player save touched; each piece testable alone; small PRs | `App.jsx` is not pure composition until `useBattle` exists |
| Merge the 6 storage keys into one versioned entry | One read, one write | Needs a migration of every save: a bug there erases a child's progress. Breaks the characterization tests that prove nothing changed |
| A global store (Redux, Zustand) | Standard tool | New dependency and new concepts for a project that only needs local state; rewrites every component's props |
| One big `useGameState` hook | One move | Mixes profiles, saves and game progress: as hard to test and review as `App.jsx` |

## Consequences

- `App.jsx`: 1,493 → 1,188 lines (`npm run metrics`), `useState` calls 31 → 19 (`grep -c "useState("`), lint warnings 147 → 138.
- DEBT-P-10 and DEBT-P-12 fixed; DEBT-P-11 in progress (battle logic left).
- **Contract to respect**: `usePersistence().loadProfile(id)` must be called in the same event handler as `setCurrentProfile(id)`. Called alone, the next render writes the new profile's data into the old one (a test in `tests/unit/hooks/usePersistence.test.jsx` proves it).
- The old-save compatibility code is now a rule table (`fillMissingFields`); its order of random draws is frozen by a snapshot test.
- To undo: each step is one merged PR; revert it (`docs/RUNBOOK.md`, section 6).

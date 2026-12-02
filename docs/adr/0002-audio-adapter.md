# ADR-0002: Audio goes through one adapter

- **Status**: accepted
- **Date**: 2026-11-16
- **Zone**: Jeu (Tom)
- **Debt**: DEBT-G-11 (fixed), DEBT-G-07 (sounds part)

## Context

The game played sounds from two places: `soundManager.js` and `SkillCard.jsx` (6 direct `new Audio()` calls, its own volume handling). Every call ended with `.play().catch(() => {})`, so a missing file did nothing and nobody noticed: this is how the wrong UI and mob sound paths (DEBT-G-01) and the missing memory game sounds (DEBT-G-04) stayed hidden.

Tests could only replace the global `Audio` constructor, and any audio change (mute, preload, new format for DEBT-G-02) had to be made in several files.

## Decision

1. `src/services/audio.js` exports `createAudioService({ createAudio, warn, isDev })`. It is the only module that creates `Audio` elements.
   - `play(src, volume)` plays a one-shot sound and resolves to `true` or `false`. It never rejects: a missing sound must not break the game.
   - `createTrack(src)` and `resume(element, src)` are for the background music, which keeps one element alive.
   - In development, a failing path is reported once with `console.warn`. In production, players see nothing (same as before).
2. `soundManager.js` keeps the sound catalog (ids → paths, volumes) and uses the service. `setAudioService(service)` swaps it (tests, future mute mode).
3. Game components only call `soundManager` functions (`playClick`, `playAxolotlNote`, `playMatch`, `playMismatch`…), never `Audio`.

The public API of `soundManager` used by `App.jsx` did not change, so this refactor touches no Plateforme file.

## Consequences

- Tests inject a fake `createAudio` or a fake service: `tests/unit/audio.test.js`, `tests/unit/soundManager.test.js`.
- Broken sound paths now show up in the dev console, which makes the fixes for DEBT-G-01 and G-04 visible.
- Changing the audio format (DEBT-G-02) or adding preloading is a change in one place.
- Side-effect calls counted by `npm run metrics` went from 156 to 137.
- Not covered: images. `SafeImage` (Plateforme zone) still hides broken images; same pattern to apply with Imran.

## Alternatives considered

- **Keep stubbing the global `Audio` in tests**: works, but leaves the duplication and the silent failures.
- **A React context for audio**: not needed today. `soundManager` is already a module singleton used outside React, and the setter is enough for tests. Can be revisited if several audio configurations are needed at the same time. (25 Nov: the music player is no longer part of that singleton, `App.jsx` makes it, see ADR-0003.)

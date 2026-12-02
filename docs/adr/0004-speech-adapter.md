# ADR-0004: Speech recognition goes through one adapter

- **Status**: accepted (adapter done; `App.jsx` uses it through `useServices().speech` since the switch by Imran)
- **Date**: 2026-11-16
- **Zone**: Jeu (Tom), with one change in App.jsx (Plateforme, Imran)
- **Debt**: DEBT-G-03
- **Number**: written as « ADR-002 », the same number as the audio ADR; renamed on 25 Nov, the decision did not change

## Context

The Reading skill is answered by voice. `App.jsx` creates `window.webkitSpeechRecognition` itself, sets its handlers, normalizes the transcript and judges the answer inline (`startVoiceListener`, ~80 lines). `SkillCard` repeats the same answer rule to show the red "wrong" frame. Nothing could be tested without a browser and a microphone.

We also checked the desktop app (`scripts/check-electron-speech.cjs`): in Electron 39, recognition starts and then always fails with `network`, because it relies on Google's online service and Electron has no keys for it. The code did not handle that error.

## Decision

1. `src/services/speech.js` exports `createSpeechService({ getRecognitionClass, lang })`. It is the only module that touches the Web Speech API.
   - `isAvailable()`: is there a recognition class at all.
   - `listen({ onStart, onResult, onError, onEnd })` starts continuous listening and returns `{ stop() }`, or `null` when speech is not available. `onResult` gets the last transcript, normalized (upper case, no punctuation). `stop()` never throws.
   - `onError(code, kind)` gets the raw code and a kind the game can act on: `ignore`, `permission`, `no-microphone`, `service-unavailable`, `start-failed`, `unknown`.
2. The answer rule moves to `checkReadingAnswer(spoken, answer)` in `gameUtils.js`: `'correct'` (word or homophone), `'wrong'` (2+ characters), `'ignore'` (noise). `SkillCard` uses it now; `App.jsx` will use it when it switches to the adapter (done on 20 Nov, `823874a`).
3. Battle logic (auto-restart, `handleSuccessHit`, React state) stays in the caller. The adapter knows nothing about the game.
4. Only `webkitSpeechRecognition` is looked up, like the original code, so behavior does not change.

## Consequences

- Speech handling is tested with a fake recognition class (`tests/unit/speech.test.js`), no `window` stubbing in game code.
- The "right word" rule exists once instead of twice.
- The `network` failure in Electron now has a name (`service-unavailable`), which is what the Reading fallback will react to.
- Until Imran applies the App.jsx change, `App.jsx` still calls the API directly: the adapter is ready but only half used. (Applied on 20 Nov, `823874a`: `App.jsx` gets `speech` from `useServices()`.)

## Alternatives considered

- **Keep the code in App.jsx and only fix the Electron error**: fixes the symptom, keeps 80 untestable lines in the biggest file of the repo.
- **An offline engine (Vosk, whisper.cpp) in the Electron main process now**: real voice in the desktop app, but heavy (models of 50+ MB, native build per OS) and out of scope for the refactoring phase. The adapter makes it a drop-in later: a new `getRecognitionClass` or a second service with the same `listen` contract.
- **React context for speech**: same reasoning as ADR-001, not needed for one consumer.

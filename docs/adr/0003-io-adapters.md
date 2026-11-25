# ADR-0003: Clock, random and storage go through injected adapters

- **Status**: Accepted (applied by PR #34)
- **Date**: 2026-11-18
- **Deciders**: Imran Nogueira (author), Tom Ostermann (review in the PR)
- **Related**: DEBT-P-12, DEBT-P-19, DEBT-G-12, ADR-0002, contract 4 of the project page

## Context

`App.jsx` read and wrote `localStorage` directly in 25 places, read the date with `new Date()` and drew damage positions with `Math.random()`. Its logic could only be tested by faking browser globals: the characterization tests clear `localStorage`, mock `Math.random` and fake `Date` before every test (`tests/characterization/platform/`). A forgotten mock leaks into the next test, and nothing tells the reader which part of the app touches the outside world.

Contract 4 of the project page fixes the interfaces: `clock.now()`, `random.next()` (seedable), `storage.get/set/remove`, `audio.play(id)`, `speech.listen()`, "injected by React context or parameter, never imported directly in the logic". Audio and speech are in the Jeu zone (ADR-0002, Tom). This ADR covers the other three.

Constraint: no behavior change. The 201 existing tests must pass without being edited.

## Decision

1. One factory per adapter in `src/services/`, same style as `audio.js`, each with a fake for tests:

   | File | Real | Fake | Interface |
   |---|---|---|---|
   | `clock.js` | `createClock()` | `createFakeClock(start)` with `set`, `advance` | `now()`, `today()` (`YYYY-MM-DD`, UTC) |
   | `random.js` | `createRandom({ seed })`: `Math.random` without seed, mulberry32 with one | `createSequenceRandom([...])` | `next()` in [0, 1) |
   | `storage.js` | `createStorage()` on `localStorage` | `createMemoryStorage(initial)` with `dump()` | `get`, `set`, `remove`, string values |

2. `src/services/config.js` holds the storage key names (`STORAGE_KEYS`) and `isDev`. A key name change wipes every save, so they live in one place and a test freezes them.
3. React components get them with `useServices()` (`servicesContext.js`). The default value of the context is the real services, so `main.jsx` needs no provider and the existing tests run unchanged. A test wraps the tree in `<ServicesProvider services={{ storage, clock }}>` to replace only what it needs.
4. Plain functions take the value as a parameter instead: `recordLoginDate(dates, clock.today())`. `undefined` overrides are ignored, and the provider expects a stable object (JSDoc).
5. `random.js` is the only file allowed to call `Math.random` (one commented `eslint-disable` for `sonarjs/pseudo-random`).

## Options considered

| Option | For | Against |
|---|---|---|
| Keep faking globals (`vi.spyOn(Math, 'random')`, fake `Date`, `localStorage.clear()`) | Nothing to write | Mocks leak between tests, the dependencies stay invisible, the contract is not met |
| `vi.mock('../services/storage')` in tests | No change in the app | Tests depend on module paths; still a hidden global import in the logic |
| Module singleton with a setter, like `soundManager` (ADR-0002) | Works outside React, simple | Shared state between tests; two app instances could not have different storages |
| Parameters only, no context | Most explicit | `App.jsx` and its future hooks would pass three services through every prop; a context is the React way for app-wide dependencies |
| **Factories + React context with real defaults** (chosen) | Fakes per test, no global state, zero change for callers without a provider | One more file to read for newcomers |

## Consequences

- `App.jsx` has no direct `localStorage`, `Date` or `Math.random` call left. `tests/unit/services/services-provider.test.jsx` renders `<App />` with a memory storage and a fake clock and checks that nothing reaches the real `localStorage`.
- DEBT-P-19 is fixed: the login effect only calls `recordLoginDate` with the date from the clock; the duplicated « already recorded? » check is gone.
- DEBT-P-12 is only started: key names are in one place, but the save is still parsed in four functions. The hooks split (`refactor/app-hooks`) will add a single load/save with a version field.
- DEBT-G-12 (Jeu zone): the challenges (math, reading, writing), then the mobs and auras, take the injected `random` since 25 Nov. The music too; its player is made by `App.jsx` (`createBGMManager`) instead of being a single instance of the module. Trivia too: `createChallenge(difficulty, random)` reaches its deck. It can be replayed offline only: the questions of the API come from the network.
- Still reading globals in the Plateforme zone: `window.location.reload` in the reset (not an adapter of the contract). In the Jeu zone: `gameUtils.js` (only `getItemsForLength`, dead code, DEBT-G-14).
- To undo: replace `useServices()` by direct calls; the save format did not change.

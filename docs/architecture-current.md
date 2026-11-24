# Architecture: current state

What the code looks like **now**, after the refactoring. The map of the code as it was received is [`architecture.md`](architecture.md) (tag `legacy-baseline`); keep it as the "before" picture. Update this file in the PR that changes the structure.

Last update: 23 Nov 2026, `dev` at `24d1ba5` (metrics measured on `1db5015`).

## 1. Layers

The rule: **React code never touches a browser API directly**. It asks a service, and tests swap the service for a fake ([ADR-0003](adr/0003-io-adapters.md)). Audio is the exception: `soundManager.js` imports its adapter directly ([ADR-0002](adr/0002-audio-adapter.md)), so tests mock `soundManager`. The graph shows the main imports, not every one (constants and display helpers are left out).

```mermaid
graph TD
  subgraph UI["UI (React components)"]
    App[App.jsx<br/>composition + battle logic]
    Comp[components/<br/>SkillCard, drawers, modals]
  end

  subgraph Hooks["src/hooks: platform and interface state"]
    useProfiles
    usePersistence
    useAchievements
    useCarousel
    useWasOpened
  end

  subgraph Domain["Rules (pure functions)"]
    profileSave[platform/profileSave.js<br/>save format, version]
    gameUtils[utils/gameUtils.js<br/>damage, XP, challenges]
    achievementUtils[utils/achievementUtils.js]
  end

  subgraph Services["src/services: I/O adapters injected by useServices()"]
    storage
    clock
    random
    speech
  end

  soundManager[utils/soundManager.js] --> audio[services/audio.js<br/>imported directly, not injected]

  subgraph Browser["Browser / Electron"]
    LS[(localStorage)]
    Date[Date]
    MathR[Math.random]
    WebSpeech[webkitSpeechRecognition]
    HTMLAudio[HTMLAudioElement]
  end

  App --> Comp
  App --> Hooks
  App --> gameUtils
  App --> soundManager
  usePersistence --> profileSave
  usePersistence --> achievementUtils
  useAchievements --> achievementUtils
  useAchievements --> soundManager
  usePersistence --> gameUtils
  Hooks -->|useServices| Services
  App -->|useServices| Services
  profileSave --> storage
  storage --> LS
  clock --> Date
  random --> MathR
  speech --> WebSpeech
  audio --> HTMLAudio
```

| Layer | Folder | Knows about | Tested with |
|---|---|---|---|
| UI | `App.jsx`, `components/` | hooks, services, rules | characterization tests through `<App />` (`tests/characterization/`, `tests/components/`) |
| Platform state | `src/hooks/` | services, rules | `renderHook` + fake services (`tests/unit/hooks/`), 100 % lines |
| Rules | `src/platform/`, `src/utils/` | nothing from React | plain unit tests (`tests/unit/`) |
| I/O adapters | `src/services/` | one browser API each | unit tests with an injected fake backend (`tests/unit/services/`) |
| Themes | `src/themes/` | nothing (data + checks) | one manifest per theme, checked when the game loads ([ADR-0007](adr/0007-theme-manifests.md)); `tests/unit/themes.test.js` |

## 2. How services are injected

```mermaid
graph LR
  Provider["ServicesProvider<br/>(services={...})"] --> Ctx[ServicesContext]
  Ctx --> Hook["useServices()"]
  Hook --> A[App.jsx]
  Hook --> H[hooks]
  Default["createServices()<br/>real adapters"] -.no provider.-> Ctx
  Test["tests: createMemoryStorage(),<br/>fixed clock, seeded random"] -.provider.-> Provider
```

- In the app there is no provider: `useServices()` returns the real adapters.
- In a test, `<ServicesProvider services={{ storage, clock }}>` replaces only what the test needs; the rest stays real.
- `random` is a seeded generator (mulberry32): with a seed, a test gets the same mobs every run.

## 3. One save, step by step

What happens when the player wins a hit, then switches profile. This is the path protected by `tests/characterization/platform/persistence.test.jsx` and `tests/unit/hooks/usePersistence.test.jsx`.

```mermaid
sequenceDiagram
  participant P as Player
  participant App as App.jsx
  participant UP as usePersistence
  participant PS as profileSave
  participant S as storage service

  P->>App: correct answer
  App->>UP: setSkills / setStats
  UP->>PS: writeProfileSave(profile, {skills, theme, stats})
  PS->>S: set("heroSkills_v23_pN", {version: 1, ...})

  P->>App: switch to profile 2
  App->>UP: loadProfile(2)  (same handler)
  App->>App: setCurrentProfile(2)
  UP->>PS: readProfileSave(2)
  PS->>S: get("heroSkills_v23_p2")
  Note over App,UP: one render: the save effect writes profile 2's own data (DEBT-P-10 fixed)
```

## 4. What is still in `App.jsx`

| Part | Lines (approx.) | Plan |
|---|---|---|
| Battle logic: `handleSuccessHit`, `startBattle`, `endBattle`, phantom event | ~400 | `useBattle` (Game zone, Tom), DEBT-P-11 / G-items |
| Voice listener (uses the `speech` service) | ~100 | moves with `useBattle` |
| Layout: drawers, modals, carousel markup | ~500 | stays: this is composition |

## 5. Numbers

From `npm run metrics` (`docs/metrics/`):

| | Received (12 Nov) | Now (20 Nov) |
|---|---|---|
| `App.jsx` lines (`npm run metrics`) | 1,493 | 1,188 |
| `useState(` calls in `App.jsx` (`grep -c`) | 31 | 19 |
| Source files | 24 | 37 |
| Test files | 0 | 24 |
| Line coverage | n/a | 87 % |

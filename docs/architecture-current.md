# Architecture: current state

What the code looks like **now**, after the refactoring. The map of the code as it was received is [`architecture.md`](architecture.md) (tag `legacy-baseline`); keep it as the "before" picture. Update this file in the PR that changes the structure.

Last update: 26 Nov 2026, `dev` at `07bc983` (metrics measured on the same commit).

## 1. Layers

The rule: **React code never touches a browser API directly**. It asks a service, and tests swap the service for a fake ([ADR-0003](adr/0003-io-adapters.md)). Audio is the exception: `soundManager.js` imports its adapter directly ([ADR-0002](adr/0002-audio-adapter.md)), so tests mock `soundManager`. The graph shows the main imports, not every one (constants and display helpers are left out).

```mermaid
graph TD
  subgraph UI["UI (React components)"]
    App[App.jsx<br/>composition, music, microphone]
    Comp[components/<br/>SkillCard, drawers, modals]
    I18n[i18n/<br/>t, language files en, fr]
  end

  subgraph Games["src/games: mini-games"]
    registry[registry.js<br/>one entry per game]
    rules[battle/rules.js<br/>hit, defeat, death]
    triviaDeck[trivia/triviaDeck.js]
  end

  Themes[themes/<br/>one manifest per theme]

  subgraph Hooks["src/hooks: platform and interface state"]
    useProfiles
    usePersistence
    useAchievements
    useCarousel
    useBattle
    useWasOpened
    useStartup
    useAutoClear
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

  trivia[services/trivia.js<br/>default, can be passed in]

  soundManager[utils/soundManager.js] --> audio[services/audio.js<br/>imported directly, not injected]

  subgraph Browser["Browser / Electron"]
    LS[(localStorage)]
    Date[Date]
    MathR[Math.random]
    WebSpeech[webkitSpeechRecognition]
    HTMLAudio[HTMLAudioElement]
    Fetch[fetch: opentdb.com]
  end

  App --> Comp
  App --> Hooks
  App --> I18n
  App --> gameUtils
  App -->|createBGMManager random| soundManager
  Comp --> registry
  Comp --> Themes
  Comp --> I18n
  useBattle --> rules
  useBattle --> registry
  rules --> gameUtils
  registry --> triviaDeck
  triviaDeck --> trivia
  trivia --> Fetch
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
| Mini-games | `src/games/` | rules, services (passed in) | one folder per game, listed in `registry.js` ([`ADD_A_GAME.md`](ADD_A_GAME.md)); `tests/components/gamePanels.test.jsx`, `tests/unit/gamesRegistry.test.js` |
| Rules | `src/platform/`, `src/utils/`, `src/games/battle/rules.js` | nothing from React | plain unit tests (`tests/unit/`) |
| Translation | `src/i18n/` | the storage service (chosen language) | `tests/unit/i18n/`, including a pseudo-language that shows any text not going through `t()` ([ADR-0006](adr/0006-in-house-i18n.md)). One file per area in `locales/<code>/`: `menu`, `achievements`, `cosmetics`, `games` (cards and battle panels), `themes` (theme card and costume names, read through `themes/themeText.js`, which falls back to the manifest's name). Adding a language: [`add-a-language.md`](add-a-language.md) |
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
- `random` is a seeded generator (mulberry32): with a seed, a test gets the same mobs every run. Since 25 Nov `Math.random` is refused by ESLint everywhere in `src/` except `services/random.js` (tests may still use it) ([ADR-0003](adr/0003-io-adapters.md)); the music manager gets `random` from `App` (`createBGMManager({ random })`) instead of being a global instance.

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

## 4. Startup, step by step

```mermaid
sequenceDiagram
  participant E as electron/main.cjs
  participant H as index.html
  participant M as main.jsx (4 kB)
  participant G as start.jsx + App
  E->>H: opens the window at once, in the color of the loading screen
  H->>H: draws the loading screen, 0 %
  H->>M: runs the entry point
  M->>M: waits for one drawn frame
  M->>G: loads React (5 %), then the game (40 %), one drawn frame after each
  G->>G: draws the game behind the loading screen (95 %)
  G->>G: waits for the fonts, the theme background and the images in the window (95 to 100 %)
  G->>H: removes the loading screen
```

- The loading screen is in `index.html`, not in the bundle: it is there before any script. `src/services/loadingScreen.js` is the only code that touches it.
- `src/main.jsx` imports neither React nor the game, or they would block the page before its first paint (checked by `tests/components/start.test.jsx`).
- The percentage is made of finished steps, never of elapsed time. The weights of the steps come from measured durations (`src/services/startup.js`). The first drawing of the game is one block: the bar glides during it, the number does not move.
- It is a progress by steps, not a forecast of the time left: on a slow processor the number stays at 40 % for most of the wait.
- A missing file counts as finished, and once the game is drawn it opens after 8 s at worst (`src/hooks/useStartup.js`). Code that cannot be loaded, or a crash of the first drawing, shows a message in both languages (`fail` in `loadingScreen.js`). Code that never finishes loading is not covered.
- The Electron window is shown at once, not at `ready-to-show`. Measured on 24 Nov (6 launches each, same session, processor slowed down 4 times, reports not kept): shown at once, window 325 ms and first paint 404 ms; `ready-to-show`, window 396 ms and first paint 376 ms. The player gets a sign about 70 ms earlier, and a window that never appears is not possible.
- The game is `inert` while it is covered: no keyboard focus, no screen reader.
- What the page shows is read once, after the first drawing: an image added later is not waited for.

## 5. What is still in `App.jsx`

| Part | Lines (approx.) | Plan |
|---|---|---|
| Battle wiring: `startBattle` / `endBattle` add the click sound, the music and the microphone around `useBattle`; phantom event | ~90 | stays. The battle rules moved out on 25 Nov: `src/games/battle/rules.js` (pure) and `src/hooks/useBattle.js` (state, sounds), DEBT-P-11 fixed |
| Voice listener (uses the `speech` service) | ~75 | stays for now: it answers through `useBattle`'s `answer`. Only the current listening counts (`isCurrent()`); after a silence the card says « Mic Off » and the button starts it again, no automatic restart (G-03) |
| Layout: drawers, modals, carousel markup | ~290 | stays: this is composition |

## 6. Numbers

From `npm run metrics` (`docs/metrics/`):

| | Received (12 Nov) | 20 Nov | Now (26 Nov) |
|---|---|---|---|
| `App.jsx` lines (`npm run metrics`) | 1,493 | 1,188 | 744 |
| `useState(` calls in `App.jsx` (`grep -c`) | 31 | 19 | 13 |
| Source files | 24 | 37 | 83 |
| Test files | 0 | 24 | 61 |
| Line coverage | n/a | 87 % | 96.9 % |
| Lint warnings (cap of `lint:ci`) | n/a | 138 | 63 |
| Duplicated lines | 5.95 % | n/a | 0.99 % |

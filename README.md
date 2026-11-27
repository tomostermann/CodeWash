# Level Up RPG

Educational game for children: each skill (Reading, Math, Writing, Cleaning, Memory, Patterns, Trivia) is a mini-game where you beat mobs and bosses by answering challenges. It runs in the browser or as a desktop app (Electron), in English or French, with six themes (Minecraft, K-pop, Pokemon, Spy, Sci-Fi, Fantasy).

![Main menu](screenshots/image1.png)

This repository is the **CodeWash** project: a legacy, vibe-coded codebase that we are stabilizing and cleaning up. The untouched original version is tagged `legacy-baseline`.

## Prerequisites

| Tool | Version | Check |
|---|---|---|
| Node.js | 20.19 or newer (24 recommended, see `.nvmrc`) | `node -v` |
| npm | comes with Node | `npm -v` |

With [nvm](https://github.com/nvm-sh/nvm), `nvm use` picks the right version from `.nvmrc`.

Tested on macOS (Apple Silicon) with Node 24.15 and npm 11.16.

## Install

```bash
nvm use
npm ci
```

`npm ci` installs the exact versions from `package-lock.json`. Use it instead of `npm install` so everybody runs the same dependencies.

## Run

| Goal | Command | Notes |
|---|---|---|
| Play in the browser (development) | `npm run dev` | Opens on http://localhost:5173, hot reload |
| Play in the desktop app (development) | `npm run electron:watch` | Starts Vite and opens Electron on it, hot reload. Close the window to stop both |
| Play the built desktop app | `npm run electron:dev` | Builds to `dist/` then opens Electron on it. No hot reload: rerun after each change |
| Production build (web) | `npm run build` | Output in `dist/` |
| Preview the production build | `npm run preview` | Serves `dist/` |
| Lint | `npm run lint` | ESLint + SonarJS (shows warnings). `npm run lint:ci` fails like the CI |
| Tests | `npm test` | Vitest, once. `npm run test:watch` reruns on every change |
| Coverage | `npm run coverage` | Tests + coverage report in `coverage/` (open `coverage/index.html`) |
| Format | `npm run format` | Prettier. `npm run format:check` only checks, like the CI |
| Code health metrics | `npm run metrics` | Writes `docs/metrics/latest.md`, compared with the baseline. See [`docs/metrics/README.md`](docs/metrics/README.md) |
| Performance | `npm run perf` | Starts the real game in Electron and measures it: writes `docs/metrics/perf-latest.md`, compared with the received version (`--base` to change). Opens a window many times, about 5 minutes. See [`docs/metrics/README.md`](docs/metrics/README.md#performance) |
| Add or check a theme | `npm run theme:new -- <id> "<Name>"`, `npm run theme:check` | Creates a theme with placeholder pictures; says what is missing in every theme. See [`docs/ADD_A_THEME.md`](docs/ADD_A_THEME.md) |

The microphone is used by the Reading mini-game. Your OS will ask for microphone permission the first time. See [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md).

## Build the desktop app

### Windows (the target platform)

The game is shipped as a portable Windows executable, `LevelUpRPG-Portable.exe`. It **cannot be built from a Mac or Linux machine** here: electron-builder needs Wine to finish the Windows build, and its Wine does not run on Apple Silicon.

The Windows build is done by GitHub Actions ([.github/workflows/build-exe.yml](.github/workflows/build-exe.yml)) on a Windows runner:

- it runs on every push to `main`, on every `v*` tag, or by hand from the **Actions** tab (**Run workflow**);
- the `.exe` is available as the `LevelUpRPG-Windows-Portable` artifact of the run;
- a public GitHub Release is published **only** when a version tag is pushed:

```bash
git tag v1.0.0
git push origin v1.0.0
```

### macOS (local check)

To check that packaging works on your machine without Windows:

```bash
npm run build
npx electron-builder --mac --dir
```

The app is created in `release/mac-arm64/Level Up RPG.app` (unsigned, about 530 MB).

## Project structure

```txt
src/
├── main.jsx           # Entry point: loading screen first, then start.jsx (see docs/architecture-current.md)
├── start.jsx          # Mounts the game inside I18nProvider
├── Game.jsx           # The game and the loading screen that covers it until it is ready
├── App.jsx            # Composition: profiles, carousel, drawers, music, microphone (744 lines, was 1 493, `npm run metrics`)
├── components/        # Skill card, drawers, modals, profile card, UI, Phantom fly-by
├── games/             # One folder per mini-game, listed in registry.js; battle/rules.js: hit, defeat, death (pure)
├── hooks/             # Platform state: useProfiles, usePersistence, useAchievements, useCarousel, useBattle; drawers: useWasOpened; startup: useStartup; messages: useAutoClear
├── i18n/              # t(), language files in locales/<code>/ (en, fr): menus, cards, battle panels, themes; chosen language (I18nProvider)
├── platform/          # Save format (profileSave.js, versioned)
├── services/          # I/O adapters, injected: storage, clock, random, speech, audio, trivia; startup: startup, preloader, loadingScreen
├── themes/            # One manifest per theme (minecraft, kpop, pokemon, spy, scifi, fantasy), checked by validateTheme.js; themeText.js: translated names
├── constants/         # Game data, achievements, asset paths
└── utils/             # Game rules, sounds, achievements
tests/
├── characterization/  # Freeze the behavior of critical flows through <App />
├── components/        # Mini-games
└── unit/              # Rules, services, hooks
public/assets/         # Images, sounds, themes
electron/main.cjs      # Electron window
scripts/               # metrics, perf, diff coverage, electron:watch, theme:new, theme:check
docs/                  # Debt register, ADRs, architecture, metrics, runbook
```

## Documentation

| I want to… | Read |
|---|---|
| Understand the code as it is now (layers, services, save, startup) | [docs/architecture-current.md](docs/architecture-current.md) |
| See the code as it was received | [docs/architecture.md](docs/architecture.md) (tag `legacy-baseline`) |
| Add a mini-game | [docs/ADD_A_GAME.md](docs/ADD_A_GAME.md), written from the Trivia game |
| Add a theme (no coding needed) | [docs/ADD_A_THEME.md](docs/ADD_A_THEME.md): `npm run theme:new`, then `npm run theme:check` |
| Add a language | [docs/add-a-language.md](docs/add-a-language.md) |
| Know why a choice was made | [docs/adr/](docs/adr/README.md): static analysis, audio, I/O adapters, speech, `App.jsx` split, i18n, theme manifests, performance budget |
| Know what is broken or left to do | [docs/DEBT.md](docs/DEBT.md), with the before/after numbers |
| Fix something that broke | [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| Read the numbers (code health, performance) | [docs/metrics/README.md](docs/metrics/README.md) |
| See what changed since the received version | [CHANGELOG.md](CHANGELOG.md) |
| Open a pull request | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Understand the microphone | [docs/MICROPHONE_FEATURE.md](docs/MICROPHONE_FEATURE.md) |

## Testing strategy

Run everything with one command: `npm test` (or `npm run coverage` for the report). No test needs the network, a microphone or a real clock, so the suite gives the same result on every run.

**1. Characterization tests first.** Before refactoring a flow, we write tests that record what the code does **today**, through the real `<App />`, without judging it. They are in `tests/characterization/`. If the refactoring changes any behavior, one of them turns red.

A known bug is frozen too, with a test named « BUG figé » that asserts the wrong value. Example, DEBT-P-10 (switching profile overwrote the new profile's stats):

1. `persistence.test.jsx` asserted the bug: `expect(stats.totalMobsDefeated).toBe(5) // should stay 99`.
2. The fix PR flipped the assertion to `toBe(99)` and ran it: red (`expected 5 to be 99`), which proves the test sees the bug.
3. The code was fixed until it turned green.

**2. Unit tests for every extracted piece.** Each hook, service and rule moved out of `App.jsx` has its own tests (`tests/unit/`), with fake services instead of the browser.

**3. Deterministic by design.** Time, randomness, storage and the microphone are not called directly: they are services injected through `ServicesProvider` (`src/services/`, [ADR-0003](docs/adr/0003-io-adapters.md)). A test passes a fixed clock, a seeded random, an in-memory storage or a fake microphone.

**4. Coverage rules, enforced by the CI** (see Quality gates below): 100 % of the lines of a new file and 80 % of the changed lines of an existing file, checked on every pull request by `scripts/diff-coverage.mjs`. Run it locally with `npm run coverage && npm run coverage:diff`.

## Continuous integration

Every pull request to `dev` or `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml): lint, format check, tests with coverage, then the web build. The coverage table is shown in the run summary and the full report is the `coverage-report` artifact. A red CI means no merge. The gates are listed below.

### Quality gates

Each gate fails the CI. **Team rule: every change goes through a pull request, merged only when the check is green; no direct push to `dev` or `main`.** GitHub does not enforce it: students have no admin rights to add branch protection, and we chose not to ask for them (accepted debt, see DEBT-P-09).

| Gate | Command | Rule |
|---|---|---|
| Tests | `npm run coverage` | Every test passes |
| Coverage, whole project | `npm run coverage` | Never below the measured level (ratchet in `vitest.config.js`, history in its comments: 23 % lines on 16 Nov, 86 % lines, 85 % statements, 82 % functions, 78 % branches on 20 Nov; 96 % lines, 96 % statements, 95 % functions, 91 % branches on 25 Nov) |
| Coverage, new code | `npm run coverage` | 80 % in every folder created by the refactoring: `src/services`, `src/hooks`, `src/platform`, `src/i18n`, `src/games`, `src/themes` |
| Diff coverage (pull requests) | `npm run coverage && npm run coverage:diff` | 100 % of the executable lines of a new file in `src/`, 80 % of the lines changed in an existing file, compared with `origin/dev` |
| Static analysis | `npm run lint:ci` | ESLint + **SonarJS** (the SonarQube rules, run in the CI as an ESLint plugin): cognitive complexity, duplicated branches, uncontrolled randomness, unused code… 0 errors. Legacy findings are warnings, capped at their current count (`--max-warnings 63` on 25 Nov once the randomness was injected, 95 that morning after the battle left `App.jsx`, 123 on 24 Nov, 138 on 20 Nov and 147 before, lowered in every PR that removes some). New code (`src/services`, `src/hooks`, `src/platform`, `src/i18n`, `src/games`, `src/themes`) and the Electron main process (`electron/`): SonarJS findings are errors |
| Duplication | `npm run duplication` | jscpd, at most 2 % duplicated lines in `src/` (limit 6 % until 25 Nov; 5.95 % on 12 Nov, 5.29 % on 23 Nov, 0.99 % on 25 Nov) |
| Dependencies | `npm run audit:prod` | No high or critical vulnerability in the dependencies shipped with the game |
| Format | `npm run format:check` | Prettier (see DEBT-P-06 for the excluded legacy files) |

Why these tools and thresholds: [ADR-0001](docs/adr/0001-static-analysis-and-quality-gates.md).

**Ratchets go one way.** When a refactoring raises the coverage or removes warnings, lower `--max-warnings` and raise the thresholds in the same PR, so the gain cannot be lost. Lowering a threshold is debt: write it in `docs/DEBT.md` with the reason.

### CI runners

GitHub-hosted runners are disabled for the Epitech organization: a job on `ubuntu-latest` fails in a few seconds without running. The CI runs on the **self-hosted runners provided by Epitech** to the organization (`runs-on: self-hosted`), which use the school's credits. Do not register a personal machine as a runner.

If CI jobs stay **queued**, no Epitech runner is available for the repository: check **Settings → Actions → Runners** (runners shared by the organization) and ask the teaching team.

The Windows build (`build-exe.yml`) still targets `windows-latest` and cannot run until a Windows runner exists. See DEBT-P-07.

## Not done, and why

Every known problem is in the [debt register](docs/DEBT.md), with a GitHub issue for most of them. What is left, why, and where to start: [Residual debt](docs/DEBT.md#residual-debt-for-the-next-team). What a player or the next team meets first:

- **Voice does not work in the desktop app** (DEBT-G-03). Electron has no access to Google's speech service, which Chrome uses. The card says « Mic not available »; use « Skip / Manual Success ».
- **No `.exe` from the CI** (DEBT-P-07): it needs a Windows runner. Build it by hand on Windows with `npm run electron:build`.
- **Electron is outdated** (DEBT-P-08): upgrading it means checking the desktop app by hand.
- **Heavy music** (DEBT-G-02): 6 `.wav` tracks, 190 MB, slow to clone and to package. Not loaded at startup.
- **Assets without a known license** (DEBT-G-16): do not publish the game before the client answers.
- **Never measured by us**: Windows, touch screens, graphics card memory.

Why these stay: some need a decision from the client or outside the team, some need a manual check we could not do, the rest came after riskier work.

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm ci` fails on engine version | Run `nvm use` (or install Node 20.19+) |
| `wine64: bad CPU type in executable` | You tried a Windows build on a Mac: use the GitHub Actions workflow instead |
| Port 5173 already in use | Stop the other dev server, or run `npm run dev -- --port 5174` |
| Microphone does nothing | Check the OS microphone permission for your browser / Electron |

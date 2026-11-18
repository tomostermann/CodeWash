# Level Up RPG

Educational game for children: each skill (Reading, Math, Writing, Cleaning, Memory, Patterns) is a mini-game where you beat mobs and bosses by answering challenges. It runs in the browser or as a desktop app (Electron).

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
├── App.jsx            # Main component: state, profiles, battles, menu (1 500 lines)
├── main.jsx           # React entry point
├── components/        # Skill cards (mini-games), drawers, modals, UI
├── constants/         # Game data, themes, achievements, asset paths
└── utils/             # Game logic, sounds, achievements
public/assets/         # Images, sounds, themes
electron/main.cjs      # Electron window
scripts/               # Developer scripts (electron:watch)
docs/                  # Documentation
```

## Continuous integration

Every pull request to `dev` or `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml): lint, format check, tests with coverage, then the web build. The coverage table is shown in the run summary and the full report is the `coverage-report` artifact. A red CI means no merge. The gates are listed below.

### Quality gates

Each gate fails the CI. **Team rule: every change goes through a pull request, merged only when the check is green; no direct push to `dev` or `main`.** GitHub does not enforce it: students have no admin rights to add branch protection, and we chose not to ask for them (accepted debt, see DEBT-P-09).

| Gate | Command | Rule |
|---|---|---|
| Tests | `npm run coverage` | Every test passes |
| Coverage, whole project | `npm run coverage` | Never below the measured level (ratchet in `vitest.config.js`: 23 % lines, 23 % statements, 16 % functions, 17 % branches on 16 Nov) |
| Coverage, new code | `npm run coverage` | 80 % in every folder created by the refactoring: `src/services`, `src/hooks`, `src/i18n`, `src/games`, `src/themes` |
| Diff coverage (pull requests) | `npm run coverage && npm run coverage:diff` | 100 % of the executable lines of a new file in `src/`, 80 % of the lines changed in an existing file, compared with `origin/dev` |
| Lint + static analysis | `npm run lint:ci` | ESLint and SonarJS rules (complexity, duplication, uncontrolled randomness…). 0 errors. Legacy findings are warnings, capped at their current count (`--max-warnings 147`, lowered as warnings disappear). New code: SonarJS findings are errors |
| Duplication | `npm run duplication` | jscpd, at most 6 % duplicated lines in `src/` (5.95 % on 16 Nov) |
| Dependencies | `npm run audit:prod` | No high or critical vulnerability in the dependencies shipped with the game |
| Format | `npm run format:check` | Prettier (see DEBT-P-06 for the excluded legacy files) |

Why these tools and thresholds: [ADR-0001](docs/adr/0001-static-analysis-and-quality-gates.md).

**Ratchets go one way.** When a refactoring raises the coverage or removes warnings, lower `--max-warnings` and raise the thresholds in the same PR, so the gain cannot be lost. Lowering a threshold is debt: write it in `docs/DEBT.md` with the reason.

### CI runners

GitHub-hosted runners are disabled for the Epitech organization: a job on `ubuntu-latest` fails in a few seconds without running. The CI runs on the **self-hosted runners provided by Epitech** to the organization (`runs-on: self-hosted`), which use the school's credits. Do not register a personal machine as a runner.

If CI jobs stay **queued**, no Epitech runner is available for the repository: check **Settings → Actions → Runners** (runners shared by the organization) and ask the teaching team.

The Windows build (`build-exe.yml`) still targets `windows-latest` and cannot run until a Windows runner exists. See DEBT-P-07.

## Known issues

Found while launching the original project. Each one is tracked as a GitHub issue and will go into the technical debt register (`docs/DEBT.md`).

- **UI and mob sounds never play.** The code loads `assets/sounds/ui/click.wav` and `assets/sounds/mob/<mob>/hurt.wav`, but the files are in `assets/sounds/ui/ui/` and `assets/sounds/mob/mob/<mob>/`. Only the background music works.
- **Errors on first launch.** With no save yet, the console shows `Failed to parse theme` and `Failed to parse stats`. They are caught and harmless, but they hide real errors.
- **Very heavy music files.** The 6 background tracks are uncompressed `.wav`, up to 50 MB each (about 200 MB in total). They slow down cloning, building and startup.
- **No Content-Security-Policy.** Electron prints a security warning in development.
- **`electron/` is not linted.** It is excluded in `eslint.config.js`.
- **Speech recognition in Electron is unverified.** The microphone doc says it works in the `.exe`, but Chromium's speech recognition usually needs Google services that Electron does not provide.

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm ci` fails on engine version | Run `nvm use` (or install Node 20.19+) |
| `wine64: bad CPU type in executable` | You tried a Windows build on a Mac: use the GitHub Actions workflow instead |
| Port 5173 already in use | Stop the other dev server, or run `npm run dev -- --port 5174` |
| Microphone does nothing | Check the OS microphone permission for your browser / Electron |

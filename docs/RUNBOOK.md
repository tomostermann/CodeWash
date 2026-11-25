# Runbook: what to do when something breaks

For the person who takes over the project. Each entry: **symptom → check → fix**. Commands run from the repository root. Install and run steps are in the [README](../README.md); this file is for when they do not work.

## 1. The CI is red

The CI ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) stops at the first failing step. Open the run, find the red step, then run the same command locally:

| Red step | Run locally | Usual cause and fix |
|---|---|---|
| Lint + static analysis | `npm run lint:ci` | **Errors**: fix them (new code has no exception). **« Too many warnings »**: your change added a SonarJS warning in legacy code. Fix it; never raise `--max-warnings` (it is a ratchet, see [ADR-0001](adr/0001-static-analysis-and-quality-gates.md)) |
| Duplication | `npm run duplication` | More than 2 % duplicated lines in `src/`. Extract the copied block into a function |
| Dependency audit | `npm audit --omit=dev` | A shipped dependency has a high/critical vulnerability. `npm audit fix`, or update the package and rerun the tests |
| Format | `npm run format:check` | Run `npm run format`, commit the result |
| Tests + coverage | `npm run coverage` | A test failed, or a coverage threshold in `vitest.config.js` is no longer met. Add tests; lowering a threshold is debt (write it in `docs/DEBT.md`) |
| Diff coverage | `npm run coverage && npm run coverage:diff` | A **new** file in `src/` is not 100 % covered, or less than 80 % of the **changed** lines of an existing file are. The output lists the uncovered lines |
| Build | `npm run build` | A broken import or syntax error that the tests do not load |

**The CI job stays « queued » forever.** The repository runs on the Epitech self-hosted runners (GitHub-hosted runners are disabled for the organization). No runner is free or none is shared with the repo: check *Settings → Actions → Runners*, then ask the teaching team. Do not register a personal machine.

**`gh pr checks --watch` stops a command chain.** It exits with an error when a check fails or is still pending, so a chained `gh pr merge` does not run. Check with `gh pr checks <PR>` and `gh pr view <PR> --json state`.

## 2. A test fails

| Symptom | Check | Fix |
|---|---|---|
| A characterization test (`tests/characterization/`) turns red after a refactoring | Read the assertion: it records what the game did before | Your change altered behavior. Undo it, or, if the change is a wanted bug fix, flip the assertion in the same PR and say so (see « BUG figé » in the README) |
| A test passes alone but fails in the full run | Shared state: `localStorage`, fake timers, mocks | Every test file must clear `localStorage` and restore mocks in `beforeEach`/`afterEach`. Use injected services (`ServicesProvider`) rather than globals |
| A test depends on the date or randomness | Look for `Date`, `Math.random` in the code under test | Inject `clock` / `random` through `ServicesProvider` (fixed clock, seeded random). See [ADR-0003](adr/0003-io-adapters.md) |
| A snapshot test fails (`__snapshots__/`) | `npx vitest run <file>` shows the diff | If the change is intended, update with `npx vitest run <file> -u` and explain why in the PR. A snapshot that fails on an unrelated change hides a real regression: read the diff first |

## 3. A player lost their progress

Saves live in the browser's `localStorage` (in the desktop app, Electron's storage for the app). Keys are listed in [`src/services/config.js`](../src/services/config.js):

| Key | Content |
|---|---|
| `heroSkills_v23_p1` … `_p3` | Skills, theme, stats of a profile, `{ version: 1, skills, theme, stats }` |
| `heroSkills_v23` | Old save from before profiles; read by profile 1 only |
| `currentProfile_v1`, `heroProfileNames_v1`, `heroParentStatus_v1` | Open profile, names, parental check |
| `borderEffect_pN`, `borderColor_pN` | Cosmetics of a profile |

Check, in the browser dev tools (*Application → Local Storage*) or in the Electron dev tools:

1. Is the key there? If not, the save was never written or was reset (the Reset button removes the profile's key, then reloads).
2. Is it valid JSON? A broken save is ignored on load (`Failed to parse saved skills` in the console) and the default values are written over it, but its raw text is kept under `<key>_broken` (example: `heroSkills_v23_p2_broken`, DEBT-P-01). Repair that JSON by hand, put it back under the normal key while the game is closed, then delete the copy: the first copy is never replaced by a later one. The Reset button deletes it.
3. Old save without `version`: it is read as version 1; nothing to do.

**Never rename a storage key**: every existing save would look empty. Changing the save format = bump `SAVE_VERSION` in `src/platform/profileSave.js` and add a migration in `readProfileSave`, with a test that loads the old format.

## 4. The game misbehaves

| Symptom | Check | Fix / reference |
|---|---|---|
| No UI or mob sounds | DevTools console: `[audio] cannot play "…"` | Asset path wrong or file missing (the folders were fixed in #60, DEBT-G-01). The `KNOWN_MISSING` list in `tests/unit/assets.test.js` names the files known to be missing |
| Microphone does nothing (Reading game) | OS microphone permission; console `[Speech Recognition] Error: not-allowed` | Allow the microphone. In the desktop app, speech recognition may not work at all (DEBT-G-03); the « Skip / Manual Success » button still lets the child play |
| Reading: the right word is refused | The spoken text shown under the word | Comparison is upper-case, punctuation removed (`normalizeTranscript` in `src/services/speech.js`), with homophones from `HOMOPHONES`. Add the missing homophone |
| Trivia API down: the same questions come back | DevTools console: `[trivia] using offline questions (<reason>)`, see the table below | Nothing to do during class: the game goes on with the questions in `src/games/trivia/offlineQuestions.js`, and asks the API again when it needs more |
| White screen on start | Console error at load | Usually a broken import after a merge: `npm run build` and `npm test` reproduce it |
| Slow start, heavy app | `npm run metrics`, `dist/` size | Uncompressed music, about 200 MB (DEBT-G-02) |

**Trivia: what the reason means** (`TriviaError` in [`src/services/trivia.js`](../src/services/trivia.js), questions from `opentdb.com`):

| Reason | Meaning | Fix |
|---|---|---|
| `offline` | No network, or the school filter blocks the site | Open `https://opentdb.com` in a browser on the same computer; ask for the site to be allowed |
| `timeout` | No answer in 5 s | Slow network: nothing to do, or raise `timeoutMs` |
| `rate-limit` | Too many requests from the same address (a class behind one connection) | Wait; the offline questions are used meanwhile |
| `http`, `bad-response` | The API is broken or has changed | Compare its answer with `normalizeQuestion`; the tests in `tests/unit/trivia.test.js` use a fake `fetch` |
| `no-results` | Not enough questions for this category and level | Change `KID_CATEGORIES` or ask for fewer questions |

To see the offline mode: cut the network, start the game, open the Trivia card. Checked on 25 Nov in Electron with `opentdb.com` blocked: the message `(offline)` in the console, a question and four answers on the card.

## 5. Build and release

| Symptom | Fix |
|---|---|
| `npm ci` fails on the engine version | `nvm use` (Node 20.19+, see `.nvmrc`) |
| Windows `.exe` does not build | [`build-exe.yml`](../.github/workflows/build-exe.yml) needs a Windows runner, which the organization does not provide (DEBT-P-07). The workflow still runs on every push to `main` (and needs that Windows runner); the release is only published on a `v*` tag (DEBT-P-04) |
| `wine64: bad CPU type` on a Mac | You tried a Windows build on macOS: use the workflow instead |

## 6. Rolling back

A pull request was merged with a merge commit, so it can be undone alone with `-m 1`:

```bash
git switch dev && git pull
git switch -c revert/<short-name>
git revert -m 1 <merge-commit-sha>
```

A commit pushed directly to `dev` (not a merge: the audio adapter `cf5a9a7`, the Game zone tests `c0e3f00`, the metrics `33b19b2` and `24d1ba5`) is reverted **without** `-m 1`: `git revert <sha>`.

Then open a pull request: the CI checks the revert like any change. The untouched original version is the tag `legacy-baseline`.

## 7. Who knows what

| Zone | Owner | Files |
|---|---|---|
| Game (mini-games, themes, assets, game rules) | Tom Ostermann | see [`CONTRIBUTING.md`](../CONTRIBUTING.md) |
| Platform (save, profiles, hooks, services, CI, tests, i18n) | Imran Nogueira | see [`CONTRIBUTING.md`](../CONTRIBUTING.md) |

Open debt items, with their GitHub issue, are in [`docs/DEBT.md`](DEBT.md).

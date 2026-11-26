# ADR-0009: Mini-games live in a registry, one folder per game

- **Status**: Accepted
- **Date**: 2026-11-23
- **Deciders**: Tom
- **Zone**: Jeu (Tom)
- **Related**: DEBT-G-09 (fixed), mission New game (Trivia), PR of `feat/trivia` and `feat/skillcard-registry`
- **Note**: the decision was taken and applied on 23 Nov (commits `89356dd`, `1282212`) without an ADR. Imran wrote this record on 26 Nov from the code, the commits and `docs/ADD_A_GAME.md`; Tom re-reads it.

## Context

`SkillCard.jsx` held every mini-game (DEBT-G-09): one component of 611 lines (in a file of 747) with a complexity of 107, the worst of the project. It rendered the card and ran Simon, Memory, Writing, Reading, Math and Cleaning through `challengeType` branches in the JSX, with 21 props. Some challenges were made in `gameUtils.js` (`generateMathProblem`…), far from the panel that shows them; `math/game.js` still reuses that function from there.

The New game mission asks for a new mini-game (Trivia, through the provided API). Adding it the old way meant one more branch in `SkillCard`, `App.jsx` and `gameUtils.js`, and no way to test a game without rendering the whole card.

## Decision

1. Each game is one folder `src/games/<game>/` that exports an object with:
   - `id`, the same value as `challengeType` in `SKILL_DATA`;
   - `Panel`, the React component shown during the battle. It receives the challenge, `onAnswer`, the difficulty, the theme and, for Reading, the speech state. It knows nothing about levels, XP or achievements.
   - `createChallenge(difficulty, random)`, which is synchronous and draws only from the injected `random` (ADR-0003), so that a test controls the draws.
   - optionally `onFocus` and `layout: 'full'`.
2. `src/games/registry.js` lists the games in `GAMES`. `buildRegistry` checks each one against this contract (`validateGame`), and refuses an invalid game or an id used twice: the load stops with a clear error.
3. `SkillCard` (to render the panel) and `useBattle` (to create a challenge) only call `getGame(challengeType)`. Neither knows which games exist.
4. Adding a game = one new folder + one line in `GAMES`, explained in [`docs/ADD_A_GAME.md`](../ADD_A_GAME.md).

## Options considered

| Option | For | Against |
|---|---|---|
| Keep the branches in `SkillCard`, add Trivia as one more | Smallest change | The worst component of the project grows; every new game touches 3 files |
| One component per game, chosen by a `switch` in `SkillCard` | Splits the JSX | `SkillCard` still has to know every game; the challenge stays in `gameUtils.js` |
| **Registry of games with a checked contract** (chosen) | One place to add a game; each game is tested alone; an invalid game fails at load, not during a battle | One more level of indirection to read; the contract must be kept up to date in `registry.js` |

## Consequences

- `SkillCard` went from 747 to 377 lines on 23 Nov (DEBT-G-09) and only renders `game.Panel`.
- Trivia was added as a folder, without touching the other games (mission New game).
- `tests/unit/gamesRegistry.test.js` (10 tests) checks the contract, the refusals and that every card of `SKILL_DATA` has its game.
- Left in `SkillCard`: which mob each card shows, and the − and + difficulty buttons (DEBT-P-22, still without an accessible name).
- To undo: put the panels back into `SkillCard`. Only `SkillCard` and `useBattle` call `getGame`.

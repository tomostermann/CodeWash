# Add a mini-game

For the developer who adds the next mini-game. Written from a real case: the **Trivia** game (multiple-choice questions from an API), added in November 2026. Every step links to the Trivia file that does it, so you can copy it.

A mini-game is a **card** in the carousel and a **battle panel** shown when the player presses the card's button. The game around it (levels, XP, mob health, hearts, bosses, achievements, save) is already there: your game never touches it.

## 1. How a game plugs in

```text
SKILL_DATA (gameData.jsx)          the card: name, colors, button, challengeType
        │ challengeType
        ▼
src/games/registry.js  ──getGame(challengeType)──►  your game { id, Panel, createChallenge, onFocus?, layout? }
        │                                                 │
        ├─ App.jsx      generateChallenge() → game.createChallenge(difficulty)
        └─ SkillCard    battle → <game.Panel challenge onAnswer difficulty theme speech />
                        card in front → game.onFocus(difficulty)
```

The registry checks each game when the app loads ([`validateGame`](../src/games/registry.js)): a game that breaks the contract stops the load with a clear message, instead of failing in the middle of a battle.

## 2. The contract

| Field | Type | What it does |
|---|---|---|
| `id` | string | Same value as `challengeType` in `SKILL_DATA`. Lowercase, digits, `-`, `_` |
| `Panel` | React component | Battle panel. Props: `challenge` (from `createChallenge`) and `onAnswer`; also `difficulty` (1-7), `theme` (active theme manifest) and `speech` (`{ spokenText, micStatus, isListening, onMicClick }`) for the games that need them |
| `createChallenge` | `(difficulty, random) => challenge` | Next question for a difficulty from 1 to 7, drawn from `random` (`{ next }`). **Synchronous**: the battle opens at once |
| `onFocus` | `(difficulty) => void`, optional | Called while the card is in the middle of the carousel. Use it to get ready (Trivia fetches questions) |
| `layout` | `'full'`, optional | The panel takes the whole card during the battle: no mob, no HP bar (Memory) |

What `Panel` does with `onAnswer`:

- `onAnswer(challenge.answer)` → the player hits the mob (damage, XP, next challenge).
- `onAnswer('WRONG')` → a miss: the player loses a heart, or the boss heals fully.
- `onAnswer('WIN', damage)` → for games with no right answer to type, that set their own damage (Patterns: round × 1.5).

That is all the panel knows. It never reads levels, XP or achievements, so it can be tested alone ([`TriviaPanel.test.jsx`](../tests/components/TriviaPanel.test.jsx)).

## 3. Step by step

Replace `mygame` by your game's id.

1. **Folder**: create `src/games/mygame/`.
2. **Challenge**: write `createChallenge(difficulty, random)`. Return a plain object, for example `{ type: 'mygame', question, answer, ... }`. The panel is remounted for each new `challenge.question`, so give every challenge a different `question`. Trivia: [`triviaDeck.js`](../src/games/trivia/triviaDeck.js) (`next`).
3. **Panel**: write `MyGamePanel.jsx` with props `{ challenge, onAnswer }`. Every text the player reads goes through `t()` from `useI18n()` (`src/i18n/i18nContext.js`): put the strings under `games.mygame.*` in `src/i18n/locales/en/games.json` and `fr/games.json`. Cleaning: [`CleaningPanel.jsx`](../src/games/cleaning/CleaningPanel.jsx). Reuse the look of the other cards: dark box `bg-black/40 border-2 border-[#555]`, buttons with a bottom shadow (`shadow-[0_4px_0_...] active:translate-y-[4px]`). Play sounds through `src/utils/soundManager.js`, never with `new Audio` ([ADR-0002](adr/0002-audio-adapter.md)). Trivia: [`TriviaPanel.jsx`](../src/games/trivia/TriviaPanel.jsx).
4. **Registry entry**: export the game object from `src/games/mygame/game.js`. Keep it in its own file: code that only needs the data (like `tests/setup.js`) must be able to import it without loading the panel and its sounds. Trivia: [`game.js`](../src/games/trivia/game.js).
5. **Register it**: add it to the list in [`src/games/registry.js`](../src/games/registry.js): `buildRegistry([triviaGame, myGame])`.
6. **Card**: add one line to `SKILL_DATA` in [`src/constants/gameData.jsx`](../src/constants/gameData.jsx), with `challengeType: 'mygame'`, `hasChallenge: true`, a `mobOffset` (previous + 4) and an icon in `BASE_ASSETS.skillIcons`. Copy the `trivia` line. Then add the card's texts to `src/i18n/locales/en/games.json` and `fr/games.json`, under `skills.mygame`: `name`, `fantasyName`, `actionName`, `taskDescription`. The card reads them from there, not from `SKILL_DATA`; a test fails if they are missing ([`gameZone.test.jsx`](../tests/unit/i18n/gameZone.test.jsx)), and another if a language lacks a key that English has ([`locales.test.js`](../tests/unit/i18n/locales.test.js)).
7. **Themes**: every theme names every card. Add `mygame` to `THEME_SKILL_IDS` in [`src/themes/validateTheme.js`](../src/themes/validateTheme.js), then `skills.mygame: { name, boss }` in each manifest of `src/themes/`. A theme without it is left out at load time with a warning. To translate a theme's card name, add `<themeId>.skills.mygame` to `src/i18n/locales/<code>/themes.json`; without it the card shows the manifest's name ([`themeText.js`](../src/themes/themeText.js)).
8. **Tests**: see section 4.
9. **Docs**: one line in `docs/RECAP_TOM.md` or the README, and an ADR if you made a design choice someone could question.

## 4. Tests

The CI asks for **100 % coverage of new files** and 80 % of changed lines (`scripts/diff-coverage.mjs`).

| What | How | Trivia example |
|---|---|---|
| Game rules (challenge, difficulty) | Plain unit tests, random passed in (`createSequenceRandom`) | [`tests/unit/trivia.test.js`](../tests/unit/trivia.test.js) |
| Panel | Render it alone, click, check `onAnswer` | [`tests/components/TriviaPanel.test.jsx`](../tests/components/TriviaPanel.test.jsx) |
| Whole game | Render `<App />`, open the card, answer | [`tests/components/TriviaBattle.test.jsx`](../tests/components/TriviaBattle.test.jsx) |
| Registry | Already covered: [`tests/unit/gamesRegistry.test.js`](../tests/unit/gamesRegistry.test.js) checks every game against `SKILL_DATA` | — |

Adding a card changes what some characterization tests recorded (number of cards, which card is left of Reading). Update them in the same PR and say so: it is a wanted change, not a regression. Trivia changed `carousel-toast.test.jsx`, `persistence.test.jsx` and `usePersistence.test.jsx`.

## 5. Network, randomness, time

- **Network**: put the API behind an adapter in `src/services/` that takes `fetch` as a parameter and turns every failure into an error with a reason ([`trivia.js`](../src/services/trivia.js)). The game must still work offline: Trivia falls back to [local questions](../src/games/trivia/offlineQuestions.js). **No test may reach the network**: `tests/setup.js` gives Trivia an offline API before each test.
- **Randomness**: `createChallenge` receives a `random`. Draw with `pickOne(list, random)` or `integerBetween(min, max, random)` (`src/services/random.js`) instead of calling `Math.random`, so tests can fix the draw. Trivia keeps its own `random` only for a call without one. Example: [`gameUtils.random.test.js`](../tests/unit/gameUtils.random.test.js).
- **Content for children**: check what an API really returns. Without a category filter, Open Trivia DB mixed in questions about adult video games; Trivia now only asks for Animals, Science & Nature, Geography and General Knowledge (`KID_CATEGORIES`).

## 6. Checklist before the PR

```bash
npm run lint:ci && npm run duplication && npm run format:check && npm run coverage && npm run build
```

- [ ] The card shows in the carousel, in every theme, with its theme name
- [ ] A right answer hits the mob, a wrong one costs a heart
- [ ] The game works with the network cut (if it uses one)
- [ ] New files 100 % covered, no test reaches the network
- [ ] Characterization tests updated and explained in the PR

## Known limits

- All seven games are in the registry (DEBT-G-09 fixed on 23 Nov): read any folder of `src/games/` as an example. `src/games/shared/` holds what several panels use (the challenge box, the wrong-answer flash).
- `SkillCard` still picks the mob shown on a card by `config.id` (chest for cleaning, farm for memory), and hides the battle side panel for memory and cleaning the same way.
- Game texts are translated (English, French) since 25 Nov. Still in English: the Trivia questions, which come from the API, and the Minecraft mob names.

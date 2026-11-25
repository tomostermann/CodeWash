# ADR-0007: One manifest per theme, checked when the game loads

- **Status**: Accepted
- **Date**: 2026-11-23
- **Deciders**: Tom
- **Related**: DEBT-G-13 (themes part), DEBT-G-05, DEBT-G-19, contract 6 of the project plan

## Context

The 4 themes lived in one `THEME_CONFIG` object in the middle of `src/constants/gameData.jsx`, next to the mobs, word lists and difficulty tables (DEBT-G-13). Nothing said what a theme must hold. A theme with a missing card back (DEBT-G-05) or the wrong background (DEBT-G-19) loaded without any error, and the player only saw a 📦 box or the Minecraft picture.

`THEME_CONFIG` and `THEMES_LIST` are read by Plateforme files (`App.jsx`, `CosmeticsDrawer.jsx`, `ProfileCard.jsx`), so their shape must not change.

## Decision

1. Each theme is one file in `src/themes/` (`minecraft.js`, `kpop.js`, `pokemon.js`, `spy.js`) that exports a manifest:
   - `id`, `name`;
   - `images`: `background`, `logo`, `cardBack`;
   - `skills`: one name per mini-game;
   - `costumes` (optional): the 8 mob costumes, built with `costumeSet()` from `src/themes/costumes.js`;
   - `mobImages` (optional): fallback mob images (Minecraft only).
2. `src/themes/validateTheme.js` holds the contract and returns one message per problem.
3. `src/themes/index.js` loads the manifests in `THEME_MANIFESTS`:
   - an invalid theme is left out with a `console.warn`, and the game runs with the others;
   - a second theme with the same id is left out;
   - if the default theme (`minecraft`) is invalid, loading throws, because it is the fallback of the whole game.
4. `index.js` builds `THEME_CONFIG` and `THEMES_LIST` in the old shape. `gameData.jsx` re-exports them, so no Plateforme file changes.

Adding a theme = one manifest file, its images in `public/assets/themes/`, one line in `THEME_MANIFESTS`.

## Options considered

| Option | For | Against |
|---|---|---|
| Keep `THEME_CONFIG` in `gameData.jsx`, add a test only | Smallest change | The game still loads a broken theme; adding a theme still touches the shared file |
| Manifests + check at load (chosen) | One file per theme, broken theme isolated, rules written in one place | One more folder, a small adapter (`toThemeConfig`) to keep the old shape |
| JSON manifests loaded at runtime | Editable without code | Needs fetching and error handling at startup; costumes are built by a function |
| A schema library (zod, yup) | Rich error messages | New dependency for about 10 rules |

## Consequences

- `tests/unit/themes.test.js` checks every manifest against the contract, and checks that broken manifests are refused. `tests/unit/assets.test.js` and `tests/unit/mobCostumes.test.js` check that the files exist.
- Before the switch, `THEME_CONFIG` and `THEMES_LIST` were dumped to JSON, and the same dump after the switch was identical.
- The check runs in the browser, so it cannot see whether an image file exists: that stays the job of the tests.
- Not done yet: image sizes, music per theme and theme-specific mini-game content are not part of the manifest. They will be added as optional fields with their own rules.
- To undo: move the manifests back into `gameData.jsx`; no other file depends on `src/themes/` except `SkillCard.jsx` (`getMobCostume`).

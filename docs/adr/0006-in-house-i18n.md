# ADR-0006: A small in-house i18n, languages found from their folder

- **Status**: Accepted
- **Date**: 2026-11-23
- **Deciders**: Imran Nogueira (author), Tom Ostermann (review in the PR)
- **Related**: mission Translation, project page structure (`src/i18n/`, `locales/{en,fr}/menu.json` Platform, `games.json` + `themes.json` Game), ADR-0003

## Context

Every text of the game is written in English inside the components (79 JSX texts counted on 23 Nov by walking the components with the Babel parser, a one-off script; the guard test of the next PR turns this count into a CI check. Plus achievement names, skill and theme names, and the reading game's word lists). The Translation mission asks for:

- the language can be changed from the main menu, from a list of available languages;
- the whole game in a new language, no text left untranslated;
- **no hardcoded text: adding a language requires no change to the code**;
- the process to add a language is documented;
- tests, with no regression.

Constraints: the two zones (Platform, Game) translate their own texts without touching each other's files; every new file needs 100 % line coverage (checked on the PR by the diff-coverage gate; `src/i18n/` was at 100 % lines and branches); the save must keep working; we must be able to explain every line at the defense.

## Decision

A small module in `src/i18n/`, four files, about 170 lines with comments, no dependency:

| File | Role |
|---|---|
| `translator.js` | Pure function: `t('namespace.path', { param })` → text of the chosen language. Missing key: English text and one console warning; missing in English too: the key itself (the game stays usable, the gap is visible). `{name}` placeholders, own keys only |
| `locales.js` | Finds the languages with Vite's `import.meta.glob('./locales/*/*.json')`. **A new folder `locales/<code>/` with a `meta.json` (`{ "name": "Deutsch" }`) adds a language to the menu, with no code change** |
| `i18nContext.js` | `useI18n()` → `{ t, language, setLanguage, languages }`; without a provider, English (components tested alone keep working); `pickLanguage`: saved choice, else browser language (`fr-FR` → `fr`), else English |
| `I18nProvider.jsx` | Holds the language, saves it through the `storage` service (key `language_v1`, shared by all profiles). A blocked storage never stops the game: the language still changes for the session |

Rules:

- One JSON file per namespace and per zone: `menu.json`, `achievements.json`, `cosmetics.json` (Platform), `games.json` and `themes.json` (Game). Data texts (achievement names, effects, badges) are keyed by the data's id, so the data files keep no text. Nobody edits the other zone's file.
- English is the reference: a test fails if a shipped language does not have **exactly** the keys of English, or if a translation changes a `{param}` name.

## Options considered

| Option | For | Against |
|---|---|---|
| **In-house module (chosen)** | No dependency; 100 % tested; adding a language = a folder; every line explainable | No plural rules or date formats (none needed: short menu and game texts); we maintain it |
| i18next + react-i18next | Standard, mature: plurals, detection, namespaces, lazy loading | Two shipped dependencies and their API for a few hundred short strings; adding a language still needs code to register it, unless we write the same folder discovery |
| Browser `Intl` only | Built in | Formats numbers and dates; it does not translate texts |
| One JSON per language (no namespaces) | Simplest | Both zones edit the same file: merge conflicts, and ownership of `CONTRIBUTING.md` broken |

## Consequences

- A language is shipped by adding `src/i18n/locales/<code>/` (procedure in the « Add a language » doc, next PR).
- Texts still hardcoded are found by a guard test (next PR), so « no hardcoded text » is checked by the CI, not by hand.
- The reading game asks children to read **English words** and listens in `en-US`: a full new language also needs translated word lists and the speech language (Game zone, `games.json`).
- A default profile name (« Player 1 ») is data, not interface text: it is written in the language of the moment when the profile is created or reset, then never translated again. Retranslating it on screen would also rename a player who chose to keep « Player 1 », and the name box would show a text different from the saved one.
- To undo: components call `t()`, so swapping in i18next later only changes `src/i18n/`.

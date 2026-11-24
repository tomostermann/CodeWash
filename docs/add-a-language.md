# Add a language

A language is a folder in `src/i18n/locales/`. Add the folder and the game finds it: no import to write, no list to update, no component to change ([ADR-0006](adr/0006-in-house-i18n.md)).

What the player gets, with nothing else to do:

- a button with the language name in **Settings** (`LanguagePicker`);
- the game opens in that language when the browser is set to it (`fr-FR`, `fr_BE` and `FR` all match `fr`);
- `<html lang>` follows the choice, so screen readers pronounce it right;
- the choice is saved (`language_v1`) and shared by every profile.

## Steps

1. **Pick the code.** The ISO 639 code, lowercase: `de`, `es`, `it`. It must be the first part of what browsers report in `navigator.language` (`de-DE` → `de`), otherwise the automatic choice will not find it. Regional variants are not supported: a `pt-br` folder is never picked automatically, because `pt-BR` is read as `pt`.

2. **Copy the English folder.**

   ```bash
   cp -R src/i18n/locales/en src/i18n/locales/de
   ```

   English is the reference: it has every key, and every other language is checked against it.

3. **Name the language in `meta.json`,** in the language itself, as a speaker would look for it:

   ```json
   { "name": "Deutsch" }
   ```

   Without `meta.json` the texts load but the language has no button.

4. **Translate the values, never the keys.** In every JSON file of the folder:
   - keep `{number}`, `{tier}`, `{keyword}`… exactly as they are: the code fills them in;
   - keep the ids used as keys (`achievements.first_steps…`, `cosmetics.badges.<Title>`): they point to the game data;
   - the words the player types are written in **UPPERCASE**: `menu.reset.keyword` (« EFFACER » in French) and `menu.parental.answer` (« DISQUETTE »). The input fields take their length from the word, so a longer word just works. The player's input is uppercased before the comparison, so avoid letters that change when uppercased (`ß` becomes `SS`) or that a keyboard cannot easily produce (Turkish `İ`).
   - the game font (VT323, `src/assets/fonts/`) has the Latin and extended Latin letters. Other alphabets, and the Vietnamese accents, show in the default monospace font.

5. **Run the language tests.**

   ```bash
   npx vitest run tests/unit/i18n
   ```

   `locales.test.js` fails if the folder has no `meta.json`, if the new language misses a key, has an extra one or changed a `{parameter}`, or if a word to type is not in uppercase. It names the language and the key. Nothing else should fail: if another test breaks, it depends on the list of languages and must be fixed, not the language.

6. **Look at it in the game.** `npm run dev`, open **Settings**, click the new language. Long words can overflow a button: shorten the translation rather than the layout.

## Good to know

- **A missing key does not break the game.** The text falls back to English and the console warns once per key. The test above refuses it anyway, so a release never ships with holes.
- **Default profile names** (« Player 1 », `menu.profile.defaultName`) are written in the language of the moment the profile is created or reset. A saved name never changes afterwards, even when the language does: it is the player's name, not a label.
- **Game zone texts stay in English for now.** Skill and theme names, reading words (`src/themes/`), `SkillCard` labels and the microphone language (`en-US` in `src/services/speech.js`) are not in the language files yet. They will move to `games.json` and `themes.json` in each language folder; until then a new language shows them in English.
- **Removing a language** = deleting its folder. A player who had saved it falls back to the browser language, then English.

# Add a theme

For someone who does not code: an artist, a teacher, the client. You will copy pictures into folders, change a few words between quotes, and type 3 commands. About one hour, most of it drawing.

A theme changes how the game **looks**: the background, the logo, the name of each card, the 8 enemies and the back of the Memory cards. It does not change the mini-games, the rules or the sounds.

| A theme being made (placeholder pictures) | The same game with a finished theme (Fantasy) |
|---|---|
| ![Placeholder theme](images/add-a-theme/2-placeholder-theme.jpg) | ![Finished theme](images/add-a-theme/3-finished-theme.jpg) |

## 0. Before you start

- The game must run on your computer: follow **Install** in the [README](../README.md#install) once.
- Open a terminal **in the project folder** (in VS Code: menu **Terminal → New Terminal**). Every command below is typed there, then **Enter**.

## 1. Create the theme

Pick two names:

- an **id**: small letters only, no spaces, for example `ocean` or `dark-forest`. It is used for folder names;
- the **name** players see, for example `Ocean`.

```bash
npm run theme:new -- ocean "Ocean"
```

The command creates every file the theme needs, with grey placeholder pictures, and adds the theme to the game:

```text
Creating the theme "Ocean" (ocean):
  + src/themes/ocean.js
  + public/assets/themes/ocean/background.svg
  + public/assets/themes/ocean/logo.svg
  ...
Done. "Ocean" is already in the game, with placeholder pictures.
```

Start the game to see it:

```bash
npm run dev
```

Open http://localhost:5173, click the ✨ button at the top left, and pick your theme at the bottom of **Theme selection** (the list scrolls):

![The theme list](images/add-a-theme/1-theme-list.jpg)

Each placeholder says which picture it stands for. Leave `npm run dev` running: the game updates by itself every time you save a file.

## 2. Replace the pictures

Your pictures go in `public/assets/themes/<id>/` (here `public/assets/themes/ocean/`). **Keep the same file names**: drop your file on top of the placeholder and replace it.

| File | Where players see it | Size | Format |
|---|---|---|---|
| `background.svg` | Behind everything, and in the theme list | Landscape, **at least 1024 px wide** (1024 × 576 is good) | JPEG under 500 kB, or SVG |
| `logo.svg` | Above « LEVEL UP! » | 800 × 300, wide | PNG or SVG with a **transparent** background |
| `card-back.svg` | Back of the cards in the Memory game | 200 × 300, standing | PNG or SVG |
| `mobs/<kind>.svg` (8 files) | The enemy on each card and in battles | 200 × 200, square | **SVG only**, transparent background |

**If your picture is a PNG or a JPEG** (background, logo, card back), its name ends in `.png` or `.jpg`, not `.svg`. Then open `src/themes/<id>.js` and change the end of its line, for example `background: 'assets/themes/ocean/background.jpg'`. The enemies must stay SVG: drawing software such as Inkscape, Illustrator, Affinity or Figma saves in SVG (**Export → SVG**).

**The 8 enemies.** The game has 28 enemies; a theme dresses them with 8 drawings. Draw each kind so it fits the enemies it replaces:

| File | Kind | Replaces | Ideas from the other themes |
|---|---|---|---|
| `grunt` | Common enemy | Zombie, Skeleton, Drowned, Bogged | Henchman, Alien Trooper, Goblin |
| `brute` | Strong fighter | Piglin, Hoglin, Pillager | Bodyguard, Troll |
| `critter` | Small creature | Creeper, Slime, Spider, Magma Cube | Robo Spider, Space Blob, Mushroom Sprite |
| `caster` | Magic user | Witch, Evoker, Enderman, Breeze | Hypnotist, Dark Wizard |
| `flyer` | Flies | Blaze, Ghast, Phantom, Guardian | Spy Drone, UFO, Giant Bat |
| `miniboss` | Big enemy | Creaking, Ravager, Elder Guardian, Wither Skeleton | Tank Bot, Stone Golem |
| `boss` | Boss | Ender Dragon, Wither | Dr. Monocle, Dragon |
| `overlord` | Final boss | Warden, Herobrine | The Mastermind, Shadow King |

**Only use pictures you made or have the right to use.** No characters or logos from games, films or brands: the game may be published (see DEBT-G-16 in [DEBT.md](DEBT.md)).

## 3. Write the names

Three files hold the names. Change **only the words between quotes** `'...'` or `"..."`, and keep every comma and brace.

**`src/themes/<id>.js`**: the theme name, the 8 enemy names and the 7 card names, in English.

```js
    name: 'Ocean',                    // shown in the theme list
    costumes: costumeSet('ocean', {
        grunt: 'Minion',              // ← 'Pirate'
        ...
    skills: {
        reading: { name: 'Reading' }, // ← { name: 'Message in a Bottle' }
```

**`src/i18n/locales/en/themes.json`**: the same English names, in the `"ocean"` block. The game reads the names from here; `theme:check` tells you if they differ from the theme file.

**`src/i18n/locales/fr/themes.json`**: the French names, in the `"ocean"` block. Same keys, French words:

```json
  "ocean": {
    "skills": {
      "reading": "Message dans une bouteille",
```

## 4. Check

```bash
npm run theme:check
```

It looks at every theme and tells you what is missing, which file to open and what to change. When everything is right:

```text
✔ ocean (src/themes/ocean.js)
All 7 themes are ready.
```

With problems, the line under each ✘ says how to fix it:

```text
✘ ocean (src/themes/ocean.js)
    ✘ src/themes/ocean.js: skills.math.name is missing
      → Write the name of the "math" card between the quotes, for example math: { name: 'Treasure Map' }.
    ✘ mob "boss": public/assets/themes/ocean/mobs/boss.svg is missing
      → Put the picture at public/assets/themes/ocean/mobs/boss.svg, or change its path in the manifest.
```

Lines starting with `!` are advice: the theme works, but something could look wrong (a blurry background, a heavy file, French names not translated yet).

A missing name or picture does not break the game: it leaves that theme out of the list and keeps the others. A missing comma or quote does: the game stops on its loading screen with an error message until it is fixed. `theme:check` says where to look in both cases.

## 5. Hand it over

Run the tests once, then give your work to a developer, or open a pull request if you know how ([CONTRIBUTING.md](../CONTRIBUTING.md)):

```bash
npm test
```

Files to hand over: `src/themes/<id>.js`, the folder `public/assets/themes/<id>/`, and the two `themes.json` files. `src/themes/index.js` changed too (one line added by `theme:new`).

- [ ] `npm run theme:check` shows ✔ for your theme
- [ ] `npm test` passes
- [ ] Every picture is yours or free to use
- [ ] You looked at each card and at a battle in the game

## Sounds and music

They are shared by all themes: a theme cannot change them yet. Adding music per theme is planned as an optional field of the theme file ([ADR-0007](adr/0007-theme-manifests.md)).

## Remove a theme

Delete `src/themes/<id>.js` and the folder `public/assets/themes/<id>/`, remove its 2 lines from `src/themes/index.js` (the `import` and the name in `THEME_MANIFESTS`) and its block from the two `themes.json` files. `npm run theme:check` then `npm test` tell you if something was left behind. The default theme, `minecraft`, cannot be removed.

## For developers

- A theme is a manifest checked when the game loads ([ADR-0007](adr/0007-theme-manifests.md), `src/themes/validateTheme.js`). `theme:check` runs the same check, then what the browser cannot: files present, picture sizes, theme listed in `index.js`, names in both languages.
- Both commands are in `scripts/theme-tools.mjs` (pure functions) with `scripts/theme-check.mjs` and `scripts/theme-new.mjs` around them; tests in `tests/unit/themeTools.test.js`. `theme:check` exits with code 1 when a theme has an error, so it can run in the CI.
- The tests also check every theme: contract (`tests/unit/themes.test.js`), pictures (`tests/unit/mobCostumes.test.js`, `tests/unit/assets.test.js`), translations (`tests/unit/i18n/locales.test.js`).
- The manifest's `skills.<id>.boss` field, present in the older themes, is shown nowhere: `theme:new` leaves it out.
- Sci-Fi and Fantasy (25 Nov) were made by hand before these commands existed. The commands were tried on a theme « Ocean », created, checked with two mistakes added, shown in the game, then removed: the screenshots above come from it.

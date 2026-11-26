// npm run theme:new -- <id> "<Name>": creates a theme that works at once, with placeholder
// pictures to replace. Guide: docs/ADD_A_THEME.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { isThemeFile, newThemeFiles, newThemeProblem, newThemeTranslations, registerTheme } from './theme-tools.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const [id, name] = process.argv.slice(2)
const existing = readdirSync(join(ROOT, 'src/themes')).filter(isThemeFile).map((file) => file.replace(/\.js$/, ''))

const problem = newThemeProblem(id, name, existing) ?? (existsSync(join(ROOT, 'public/assets/themes', id)) ? `The folder public/assets/themes/${id} already exists.` : null)
if (problem) {
  console.error(`✘ ${problem}`)
  process.exit(1)
}

const write = (path, content) => {
  mkdirSync(dirname(join(ROOT, path)), { recursive: true })
  writeFileSync(join(ROOT, path), content)
  console.log(`  + ${path}`)
}

console.log(`Creating the theme "${name}" (${id}):`)
for (const [path, content] of Object.entries(newThemeFiles(id, name))) write(path, content)

const indexPath = 'src/themes/index.js'
write(indexPath, registerTheme(readFileSync(join(ROOT, indexPath), 'utf8'), id))

for (const language of ['en', 'fr']) {
  const path = `src/i18n/locales/${language}/themes.json`
  const texts = JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
  texts[id] = newThemeTranslations()
  write(path, `${JSON.stringify(texts, null, 2)}\n`)
}

console.log(`
Done. "${name}" is already in the game, with placeholder pictures.
Next: replace the pictures in public/assets/themes/${id}/, change the names in src/themes/${id}.js
and in src/i18n/locales/{en,fr}/themes.json, then run: npm run theme:check`)

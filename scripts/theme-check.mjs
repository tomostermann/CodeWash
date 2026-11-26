// npm run theme:check: checks every theme of src/themes/ and says what is missing.
// Guide: docs/ADD_A_THEME.md. Exit code 1 when a theme has a problem (✘).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkTheme, formatReport, isThemeFile } from './theme-tools.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const THEMES = join(ROOT, 'src/themes')
// A hand-edited JSON file often loses a comma or a quote: say which file and which line.
const readJson = (path) => {
  try {
    return JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
  } catch (error) {
    const line = /line (\d+)/.exec(error.message)?.[1]
    console.error(`✘ ${path} cannot be read${line ? ` (around line ${line})` : ''}: ${error.message}`)
    console.error('  → Look for a missing comma or quote at the end of the line before, or one too many before a }.')
    process.exit(1)
  }
}

const readAsset = (path) => {
  const full = join(ROOT, 'public', path)
  return typeof path === 'string' && existsSync(full) ? readFileSync(full) : null
}

const indexSource = readFileSync(join(THEMES, 'index.js'), 'utf8')
const translations = {
  en: readJson('src/i18n/locales/en/themes.json'),
  fr: readJson('src/i18n/locales/fr/themes.json'),
}

// Node does not give the line of a syntax error in a module. Its message quotes the
// unexpected word ("Unexpected identifier 'brute'"): the first line holding it is the spot.
const lineOf = (error, file) => {
  const word = /'([^']+)'/.exec(error.message)?.[1]
  if (!word) return ''
  const index = readFileSync(join(THEMES, file), 'utf8').split('\n').findIndex((text) => text.includes(word))
  return index >= 0 ? ` (around line ${index + 1})` : ''
}

const results = []
for (const file of readdirSync(THEMES).filter(isThemeFile).sort()) {
  let manifest
  try {
    manifest = (await import(pathToFileURL(join(THEMES, file)).href)).default
  } catch (error) {
    results.push({
      id: file.replace(/\.js$/, ''),
      file,
      errors: [{
        message: `src/themes/${file} cannot be read${lineOf(error, file)}: ${error.message}`,
        fix: 'Usually a missing comma at the end of the line before, or a missing quote or brace.',
      }],
      warnings: [],
    })
    continue
  }
  results.push(checkTheme({ file, manifest, indexSource, translations, readAsset }))
}

console.log(formatReport(results))
process.exitCode = results.some((result) => result.errors.length > 0) ? 1 : 0

// npm run theme:check et theme:new (scripts/theme-tools.mjs) : ce que voit quelqu'un qui
// ajoute un thème sans coder. Chaque problème doit dire quel fichier ouvrir et quoi changer.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  checkTheme,
  formatReport,
  imageSize,
  isThemeFile,
  newThemeFiles,
  newThemeProblem,
  newThemeTranslations,
  registerTheme,
  toIdentifier,
} from '../../scripts/theme-tools.mjs'
import spy from '../../src/themes/spy.js'
import { validateTheme } from '../../src/themes/validateTheme.js'

const ROOT = resolve(import.meta.dirname, '../..')
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8')
const INDEX = read('src/themes/index.js')
const TRANSLATIONS = {
  en: JSON.parse(read('src/i18n/locales/en/themes.json')),
  fr: JSON.parse(read('src/i18n/locales/fr/themes.json')),
}

// Charge un manifeste généré comme le ferait le jeu. Vite n'importe que des fichiers du
// projet : le dossier temporaire est donc dans node_modules/ (ignoré par git), effacé à la fin.
const TEMP = resolve(ROOT, 'node_modules/.theme-tools-test')
mkdirSync(TEMP, { recursive: true })
afterAll(() => rmSync(TEMP, { recursive: true, force: true }))
const loadGenerated = async (source) => {
  const costumes = resolve(ROOT, 'src/themes/costumes.js')
  const file = join(mkdtempSync(join(TEMP, 'theme-')), 'manifest.mjs')
  writeFileSync(file, source.replace("from './costumes.js'", `from '${costumes}'`))
  return (await import(/* @vite-ignore */ file)).default
}

// Tous les fichiers existent : un PNG de 1024 px, petit.
const png = (width, bytes = 100) => {
  const buffer = Buffer.alloc(Math.max(bytes, 32))
  buffer.write('\x89PNG', 0, 'latin1')
  buffer.writeUInt32BE(width, 16)
  buffer.writeUInt32BE(500, 20)
  return buffer
}
const allPresent = () => png(1024)

const check = (overrides = {}) =>
  checkTheme({
    file: 'spy.js',
    manifest: spy,
    indexSource: INDEX,
    translations: TRANSLATIONS,
    readAsset: allPresent,
    ...overrides,
  })

const messages = (problems) => problems.map((problem) => problem.message).join('\n')

describe('theme:check', () => {
  it('un thème complet : ni erreur ni avertissement', () => {
    expect(check()).toEqual({ id: 'spy', file: 'spy.js', errors: [], warnings: [] })
  })

  it('reprend les règles du contrat, avec le fichier et une solution', () => {
    const { errors } = check({ manifest: { ...spy, name: '' } })
    expect(errors).toEqual([
      { message: 'src/themes/spy.js: name is missing', fix: expect.stringContaining('name:') },
    ])
  })

  it('montre tous les problèmes en une fois, même quand le manifeste a une erreur', () => {
    const broken = { ...spy, skills: { ...spy.skills, math: { name: '' } } }
    const missing = 'assets/themes/spy/mobs/boss.svg'
    const { errors } = check({
      manifest: broken,
      readAsset: (path) => (path === missing ? null : png(1024)),
    })
    expect(errors.map((error) => error.message)).toEqual([
      'src/themes/spy.js: skills.math.name is missing',
      `mob "boss": public/${missing} is missing`,
    ])
    expect(errors[0].fix).toContain("math: { name: '")
  })

  it('un thème absent de index.js : dit quoi ajouter', () => {
    const { errors } = check({ indexSource: INDEX.replace(', spy,', ',') })
    expect(errors[0].message).toContain('not in the game')
    expect(errors[0].fix).toContain("import spy from './spy.js'")
  })

  it('un fichier qui ne porte pas le nom de son id', () => {
    expect(messages(check({ file: 'agent.js' }).errors)).toContain('holds the theme "spy"')
  })

  it('une image manquante : donne le chemin exact sous public/', () => {
    const missing = 'assets/themes/spy/mobs/boss.svg'
    const { errors } = check({ readAsset: (path) => (path === missing ? null : png(1024)) })
    expect(errors).toEqual([
      {
        message: `mob "boss": public/${missing} is missing`,
        fix: expect.stringContaining(missing),
      },
    ])
  })

  it('un fond trop petit ou trop lourd : avertissement, pas erreur', () => {
    const small = check({ readAsset: () => png(640) })
    expect(small.errors).toEqual([])
    expect(messages(small.warnings)).toContain('640 px wide')
    expect(messages(check({ readAsset: () => png(1024, 900 * 1024) }).warnings)).toContain('900 kB')
  })

  it('des noms manquants dans une langue : erreur (les tests de langue échoueraient)', () => {
    const { spy: _removed, ...french } = TRANSLATIONS.fr
    const { errors } = check({ translations: { ...TRANSLATIONS, fr: french } })
    expect(errors[0].message).toContain('fr/themes.json has no name for skills.reading')
  })

  it('un nom anglais différent du manifeste, et un français non traduit : avertissements', () => {
    const en = { ...TRANSLATIONS.en, spy: TRANSLATIONS.en.spy }
    const renamed = { ...spy, skills: { ...spy.skills, math: { name: 'Gizmos' } } }
    expect(
      messages(check({ manifest: renamed, translations: { ...TRANSLATIONS, en } }).warnings),
    ).toContain('skills.math')
    const untranslated = { ...TRANSLATIONS, fr: { ...TRANSLATIONS.fr, spy: TRANSLATIONS.en.spy } }
    expect(messages(check({ translations: untranslated }).warnings)).toContain(
      'French names are the same',
    )
  })

  it('le rapport : un bloc par thème et une phrase de fin', () => {
    const good = check()
    const bad = check({ manifest: { ...spy, name: '' } })
    expect(formatReport([good])).toBe('✔ spy (src/themes/spy.js)\n\nAll 1 themes are ready.')
    const report = formatReport([good, bad])
    expect(report).toContain('    ✘ src/themes/spy.js: name is missing\n      → ')
    expect(report).toContain('1 of 2 themes have problems')
  })

  it('les fichiers outils de src/themes ne sont pas des thèmes', () => {
    expect(
      ['spy.js', 'costumes.js', 'index.js', 'themeText.js', 'README.md'].filter(isThemeFile),
    ).toEqual(['spy.js'])
  })
})

describe('taille des images', () => {
  it('PNG, SVG, et null pour un fichier inconnu', () => {
    expect(imageSize(png(1024))).toEqual({ width: 1024, height: 500 })
    expect(imageSize(Buffer.from('<svg viewBox="0 0 800 300"></svg>'))).toEqual({
      width: 800,
      height: 300,
    })
    expect(imageSize(Buffer.from('hello'))).toBeNull()
  })

  it('JPEG : lit la taille dans le bloc « start of frame »', () => {
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x9a,
      0x04, 0x00, 0x03, 0x01, 0x22,
    ])
    expect(imageSize(jpeg)).toEqual({ width: 1024, height: 666 })
  })

  it('les vrais fonds du jeu', () => {
    expect(imageSize(readFileSync(resolve(ROOT, 'public/assets/themes/kpop.jpg')))).toEqual({
      width: 1024,
      height: 666,
    })
  })
})

describe('theme:new', () => {
  it('refuse un id invalide, réservé ou déjà pris, et un nom vide', () => {
    expect(newThemeProblem('Ocean', 'Ocean', [])).toContain('small letters')
    expect(newThemeProblem('index', 'Index', [])).toContain('reserved')
    expect(newThemeProblem('spy', 'Spy', ['spy'])).toContain('already exists')
    expect(newThemeProblem('ocean', ' ', [])).toContain('name')
    expect(newThemeProblem('ocean', 'Ocean', ['spy'])).toBeNull()
  })

  it('crée un manifeste valide et toutes ses images', async () => {
    const files = newThemeFiles('deep-sea', "Captain's Sea")
    expect(Object.keys(files)).toEqual([
      'src/themes/deep-sea.js',
      'public/assets/themes/deep-sea/background.svg',
      'public/assets/themes/deep-sea/logo.svg',
      'public/assets/themes/deep-sea/card-back.svg',
      ...['grunt', 'brute', 'critter', 'caster', 'flyer', 'miniboss', 'boss', 'overlord'].map(
        (slot) => `public/assets/themes/deep-sea/mobs/${slot}.svg`,
      ),
    ])
    const manifest = await loadGenerated(files['src/themes/deep-sea.js'])
    expect(validateTheme(manifest)).toEqual([])
    expect(manifest.name).toBe("Captain's Sea")
    expect(files['public/assets/themes/deep-sea/logo.svg']).toContain("Captain's Sea")
    expect(newThemeFiles('sky', 'Sun & Moon')['public/assets/themes/sky/logo.svg']).toContain(
      'Sun &#38; Moon',
    )
  })

  it('le thème créé passe theme:check une fois inscrit', async () => {
    const files = newThemeFiles('ocean', 'Ocean')
    const manifest = await loadGenerated(files['src/themes/ocean.js'])
    const result = checkTheme({
      file: 'ocean.js',
      manifest,
      indexSource: registerTheme(INDEX, 'ocean'),
      translations: {
        en: { ocean: newThemeTranslations() },
        fr: { ocean: newThemeTranslations() },
      },
      readAsset: (path) => {
        const file = files[`public/${path}`]
        return file ? Buffer.from(file) : null
      },
    })
    expect(result.errors).toEqual([])
    // Les noms français sont encore les anglais : le check le rappelle.
    expect(messages(result.warnings)).toContain('French names are the same')
  })

  it('inscrit le thème dans index.js : import et liste', () => {
    const updated = registerTheme(INDEX, 'deep-sea')
    expect(updated).toContain(
      "import fantasy from './fantasy.js';\nimport deepSea from './deep-sea.js';",
    )
    expect(updated).toMatch(/THEME_MANIFESTS = \[minecraft, .*, fantasy, deepSea\]/)
    expect(() => registerTheme('// vide', 'ocean')).toThrow('by hand')
  })

  it('un id devient un nom de variable valide', () => {
    expect(toIdentifier('dark-forest')).toBe('darkForest')
    expect(toIdentifier('8bit')).toBe('theme8bit')
  })
})

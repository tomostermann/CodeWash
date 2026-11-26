// Tools behind `npm run theme:check` and `npm run theme:new` (docs/ADD_A_THEME.md).
// Written for someone who does not code: every problem comes with the file to open and
// what to change. The functions here take their inputs as arguments, so the tests can
// run them without touching the real project.
import { validateTheme, THEME_SKILL_IDS } from '../src/themes/validateTheme.js'
import { COSTUME_SLOTS } from '../src/themes/costumes.js'

// Files of src/themes/ that are not themes.
export const HELPER_FILES = ['costumes.js', 'index.js', 'validateTheme.js', 'themeText.js']

// What the existing backgrounds measure (1024 px wide, 36 to 390 kB).
export const BACKGROUND_MIN_WIDTH = 1024
export const BACKGROUND_MAX_BYTES = 500 * 1024

export const isThemeFile = (name) => name.endsWith('.js') && !HELPER_FILES.includes(name)

/**
 * Width and height of a PNG, JPEG or SVG picture, read from its first bytes.
 * @param {Buffer} buffer - File content
 * @returns {{width: number, height: number}|null} - null when the size cannot be read
 */
export const imageSize = (buffer) => {
  if (buffer.length > 24 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return jpegSize(buffer)
  const text = buffer.toString('utf8', 0, 2000)
  const viewBox = /viewBox="[\d.\s-]*?\s([\d.]+)\s+([\d.]+)"/.exec(text)
  if (text.includes('<svg') && viewBox) return { width: Number(viewBox[1]), height: Number(viewBox[2]) }
  return null
}

// JPEG: walk the segments until a "start of frame" marker, which holds the size.
const jpegSize = (buffer) => {
  let offset = 2
  while (offset + 9 < buffer.length) {
    const marker = buffer[offset + 1]
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isFrame) return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) }
    offset += 2 + buffer.readUInt16BE(offset + 2)
  }
  return null
}

// Contract messages (validateTheme) → what to do about them.
const CONTRACT_FIXES = [
  [/^id /, 'Use only small letters, digits, "-" or "_" for id, for example "ocean".'],
  [/^name /, 'Write the name players see in the theme list, for example name: \'Ocean\'.'],
  [/^images\./, 'Pictures go in public/assets/themes/; write their path starting with "assets/themes/".'],
  [/^skills\.(\w+)/, (skill) => `Write the name of the "${skill}" card between the quotes, for example ${skill}: { name: 'Treasure Map' }.`],
  [/^costumes/, 'Keep the costumeSet(...) block with its 8 names; its pictures go in public/assets/themes/<id>/mobs/.'],
]

const fixFor = (message) => {
  for (const [pattern, fix] of CONTRACT_FIXES) {
    const match = pattern.exec(message)
    if (match) return typeof fix === 'function' ? fix(match[1]) : fix
  }
  return ''
}

/**
 * Check one theme. Pure: reading files is done by the functions passed in.
 * @param {object} input
 * @param {string} input.file - Manifest file name, e.g. "ocean.js"
 * @param {object} input.manifest - Its default export
 * @param {string} input.indexSource - Content of src/themes/index.js
 * @param {{en: object, fr: object}} input.translations - Content of locales/<code>/themes.json
 * @param {(path: string) => Buffer|null} input.readAsset - Reads public/<path>, null when missing
 * @returns {{id: string, file: string, errors: object[], warnings: object[]}} - Each problem is {message, fix}
 */
export const checkTheme = ({ file, manifest, indexSource, translations, readAsset }) => {
  const errors = []
  const warnings = []
  const manifestFile = `src/themes/${file}`
  const contract = validateTheme(manifest)
  errors.push(...contract.map((message) => ({ message: `${manifestFile}: ${message}`, fix: fixFor(message) })))
  const id = typeof manifest?.id === 'string' && manifest.id ? manifest.id : file.replace(/\.js$/, '')
  // Everything that can still be checked is checked, so all the problems show at once.
  checkRegistered(id, file, indexSource, errors)
  checkPictures(manifest ?? {}, readAsset, errors, warnings)
  if (contract.length > 0) return { id, file, errors, warnings }

  if (file !== `${id}.js`) {
    errors.push({ message: `${manifestFile} holds the theme "${id}"`, fix: `Rename the file to ${id}.js, or change id to "${file.replace(/\.js$/, '')}".` })
  }
  checkTranslations(manifest, translations, errors, warnings)
  return { id, file, errors, warnings }
}

const checkRegistered = (id, file, indexSource, errors) => {
  const imported = indexSource.includes(`from './${file}'`)
  const list = /THEME_MANIFESTS = \[([^\]]*)\]/.exec(indexSource)?.[1] ?? ''
  if (!imported || !list.split(',').map((name) => name.trim()).includes(toIdentifier(id))) {
    errors.push({
      message: `"${id}" is not in the game: src/themes/index.js does not list it`,
      fix: `In src/themes/index.js, add  import ${toIdentifier(id)} from './${file}';  and add ${toIdentifier(id)} to THEME_MANIFESTS. (npm run theme:new does it for you.)`,
    })
  }
}

const checkPictures = (manifest, readAsset, errors, warnings) => {
  const pictures = [
    ['background', manifest.images?.background],
    ['logo', manifest.images?.logo],
    ['memory card back', manifest.images?.cardBack],
    ...Object.entries(manifest.costumes ?? {}).map(([slot, costume]) => [`mob "${slot}"`, costume?.img]),
  ].filter(([, path]) => typeof path === 'string' && path.startsWith('assets/'))
  for (const [what, path] of pictures) {
    if (!readAsset(path)) {
      errors.push({ message: `${what}: public/${path} is missing`, fix: `Put the picture at public/${path}, or change its path in the manifest.` })
    }
  }
  const background = pictures[0]?.[0] === 'background' ? readAsset(pictures[0][1]) : null
  if (!background) return
  const size = imageSize(background)
  if (size && size.width < BACKGROUND_MIN_WIDTH) {
    warnings.push({ message: `background is ${size.width} px wide`, fix: `Use a picture at least ${BACKGROUND_MIN_WIDTH} px wide, or it will look blurry.` })
  }
  if (background.length > BACKGROUND_MAX_BYTES) {
    warnings.push({ message: `background weighs ${Math.round(background.length / 1024)} kB`, fix: `Save it as JPEG (quality 80) to stay under ${BACKGROUND_MAX_BYTES / 1024} kB: the game loads it at startup.` })
  }
}

// Names shown on the cards: the manifest, and the same keys in each language file.
const themeNames = (manifest) => ({
  skills: Object.fromEntries(THEME_SKILL_IDS.map((skill) => [skill, manifest.skills[skill].name])),
  ...(manifest.costumes && {
    costumes: Object.fromEntries(COSTUME_SLOTS.map((slot) => [slot, manifest.costumes[slot].name])),
  }),
})

const missingKeys = (expected, actual) =>
  Object.entries(expected).flatMap(([group, names]) =>
    Object.keys(names).filter((key) => !actual?.[group]?.[key]).map((key) => `${group}.${key}`),
  )

const checkTranslations = (manifest, translations, errors, warnings) => {
  const expected = themeNames(manifest)
  for (const language of ['en', 'fr']) {
    const missing = missingKeys(expected, translations[language]?.[manifest.id])
    if (missing.length > 0) {
      errors.push({
        message: `src/i18n/locales/${language}/themes.json has no name for ${missing.join(', ')}`,
        fix: `Add a "${manifest.id}" block to that file, like the "spy" one. (npm run theme:new does it for you.)`,
      })
    }
  }
  const english = translations.en?.[manifest.id]
  const different = Object.entries(expected).flatMap(([group, names]) =>
    Object.entries(names).filter(([key, name]) => english?.[group]?.[key] && english[group][key] !== name).map(([key]) => `${group}.${key}`),
  )
  if (different.length > 0) {
    warnings.push({
      message: `English names differ between the manifest and en/themes.json: ${different.join(', ')}`,
      fix: 'The game shows en/themes.json. Write the same name in both files.',
    })
  }
  const french = translations.fr?.[manifest.id]
  const all = Object.entries(expected).flatMap(([group, names]) => Object.keys(names).map((key) => [group, key]))
  if (french && english && all.every(([group, key]) => french[group]?.[key] === english[group]?.[key])) {
    warnings.push({
      message: 'French names are the same as the English ones',
      fix: `Translate the "${manifest.id}" block in src/i18n/locales/fr/themes.json.`,
    })
  }
}

/**
 * Text report, one block per theme.
 * @param {ReturnType<typeof checkTheme>[]} results
 * @returns {string}
 */
export const formatReport = (results) => {
  const lines = []
  for (const { id, file, errors, warnings } of results) {
    const status = errors.length > 0 ? '✘' : '✔'
    lines.push(`${status} ${id} (src/themes/${file})`)
    for (const { message, fix } of errors) lines.push(`    ✘ ${message}`, ...(fix ? [`      → ${fix}`] : []))
    for (const { message, fix } of warnings) lines.push(`    ! ${message}`, `      → ${fix}`)
  }
  const broken = results.filter((result) => result.errors.length > 0).length
  lines.push(
    '',
    broken === 0
      ? `All ${results.length} themes are ready.`
      : `${broken} of ${results.length} themes have problems (✘). Fix them, then run npm run theme:check again.`,
  )
  return lines.join('\n')
}

// ---------- npm run theme:new ----------

const DEFAULT_SKILL_NAMES = {
  reading: 'Reading',
  math: 'Math',
  writing: 'Writing',
  cleaning: 'Cleaning',
  memory: 'Memory',
  patterns: 'Patterns',
  trivia: 'Trivia',
}

const DEFAULT_COSTUME_NAMES = {
  grunt: 'Minion',
  brute: 'Brute',
  critter: 'Critter',
  caster: 'Mage',
  flyer: 'Flyer',
  miniboss: 'Champion',
  boss: 'Boss',
  overlord: 'Overlord',
}

/**
 * Check the id and name given to theme:new.
 * @returns {string|null} - What is wrong, or null
 */
export const newThemeProblem = (id, name, existingIds) => {
  if (!id || !/^[a-z0-9_-]+$/.test(id)) return 'The id must be small letters, digits, "-" or "_", for example: npm run theme:new -- ocean "Ocean"'
  if (HELPER_FILES.includes(`${id}.js`)) return `"${id}" is a reserved name, pick another id.`
  if (existingIds.includes(id)) return `A theme "${id}" already exists.`
  if (!name || !name.trim()) return 'Give the name players will see, in quotes: npm run theme:new -- ocean "Ocean"'
  return null
}

const placeholder = (width, height, label, color, fontSize = Math.round(height / 10)) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n` +
  `  <rect width="${width}" height="${height}" fill="${color}"/>\n` +
  `  <text x="${width / 2}" y="${height / 2}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="${fontSize}" fill="#ffffff">${label}</text>\n` +
  '</svg>\n'

const escapeXml = (text) => text.replace(/[<>&"]/g, (char) => `&#${char.charCodeAt(0)};`)

/**
 * Every file a new theme needs, with placeholder pictures to replace.
 * @returns {Record<string, string>} - Path from the project root → content
 */
export const newThemeFiles = (id, name) => {
  const label = escapeXml(name)
  const skills = THEME_SKILL_IDS.map((skill) => `        ${skill}: { name: '${DEFAULT_SKILL_NAMES[skill]}' }`).join(',\n')
  const costumes = COSTUME_SLOTS.map((slot) => `        ${slot}: '${DEFAULT_COSTUME_NAMES[slot]}'`).join(',\n')
  const manifest = `// Theme manifest (contract 6), created by npm run theme:new. Guide: docs/ADD_A_THEME.md
// Change the words between quotes, then run npm run theme:check.
import { costumeSet } from './costumes.js';

export default {
    id: '${id}',
    name: '${name.replace(/'/g, "\\'")}',
    images: {
        background: 'assets/themes/${id}/background.svg',
        logo: 'assets/themes/${id}/logo.svg',
        cardBack: 'assets/themes/${id}/card-back.svg'
    },
    // Mob names; their pictures are in public/assets/themes/${id}/mobs/
    costumes: costumeSet('${id}', {
${costumes}
    }),
    // Name of each mini-game card in this theme
    skills: {
${skills}
    }
};
`
  const files = {
    [`src/themes/${id}.js`]: manifest,
    [`public/assets/themes/${id}/background.svg`]: placeholder(1024, 576, `${label}: replace background.svg`, '#334155'),
    [`public/assets/themes/${id}/logo.svg`]: placeholder(800, 300, label, 'none', 110),
    [`public/assets/themes/${id}/card-back.svg`]: placeholder(200, 300, '?', '#1e293b'),
  }
  for (const slot of COSTUME_SLOTS) {
    files[`public/assets/themes/${id}/mobs/${slot}.svg`] = placeholder(200, 200, slot, '#64748b')
  }
  return files
}

/** Names of a new theme, as stored in en/themes.json and fr/themes.json. */
export const newThemeTranslations = () => ({ skills: { ...DEFAULT_SKILL_NAMES }, costumes: { ...DEFAULT_COSTUME_NAMES } })

/**
 * Add a theme to src/themes/index.js: one import, one entry in THEME_MANIFESTS.
 * @returns {string} - New content of index.js
 */
export const registerTheme = (indexSource, id) => {
  const imports = [...indexSource.matchAll(/^import \w+ from '\.\/\w[\w-]*\.js';$/gm)]
  const lastImport = imports.at(-1)
  if (!lastImport || !/THEME_MANIFESTS = \[[^\]]*\]/.test(indexSource)) {
    throw new Error('src/themes/index.js does not look as expected: add the theme by hand (docs/ADD_A_THEME.md)')
  }
  const end = lastImport.index + lastImport[0].length
  const withImport = `${indexSource.slice(0, end)}\nimport ${toIdentifier(id)} from './${id}.js';${indexSource.slice(end)}`
  return withImport.replace(/THEME_MANIFESTS = \[([^\]]*)\]/, (_all, list) => `THEME_MANIFESTS = [${list}, ${toIdentifier(id)}]`)
}

// "dark-forest" → "darkForest", a name JavaScript accepts.
export const toIdentifier = (id) => {
  const name = id.replace(/[-_](\w)/g, (_all, letter) => letter.toUpperCase())
  return /^\d/.test(name) ? `theme${name}` : name
}

// Tests de caractérisation : chaque chemin 'assets/...' écrit en dur dans src/ doit exister
// sous public/. Les chemins déjà cassés au départ sont listés dans KNOWN_MISSING avec
// l'entrée DEBT qui les décrit : la suite reste verte, mais elle échoue dès qu'un
// NOUVEAU chemin cassé apparaît, ou dès qu'un chemin connu est réparé (il faut alors
// le retirer de la liste et passer l'entrée DEBT en "fixed").
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '../..')
const SRC = join(ROOT, 'src')
const PUBLIC = join(ROOT, 'public')

// Chemins cassés connus → entrée du registre docs/DEBT.md.
const KNOWN_MISSING = {
  // G-01 : les sons UI sont dans sounds/ui/ui/, pas sounds/ui/.
  'assets/sounds/ui/actioncard_left.wav': 'G-01',
  'assets/sounds/ui/actioncard_right.wav': 'G-01',
  'assets/sounds/ui/click.wav': 'G-01',
  'assets/sounds/ui/death.wav': 'G-01',
  'assets/sounds/ui/fail.wav': 'G-01',
  'assets/sounds/ui/levelup.wav': 'G-01',
  'assets/sounds/ui/notification.wav': 'G-01',
  'assets/sounds/ui/successful_hit.wav': 'G-01',
  // G-04 : BASE_ASSETS.audio pointe vers des fichiers qui n'ont jamais existé.
  'assets/sounds/bgm_1.wav': 'G-04',
  'assets/sounds/click.wav': 'G-04',
  'assets/sounds/damage.wav': 'G-04',
  'assets/sounds/fail.wav': 'G-04',
  'assets/sounds/faint.wav': 'G-04',
  'assets/sounds/hit_1.wav': 'G-04',
  'assets/sounds/levelup.wav': 'G-04',
  'assets/sounds/match_success.wav': 'G-04',
  'assets/sounds/mismatch.wav': 'G-04',
  'assets/sounds/success.wav': 'G-04',
  // G-05 : images de thème manquantes (dos de cartes, logo spy).
  'assets/themes/kpop_memorycard.jpg': 'G-05',
  'assets/themes/pokemon_memorycard.jpg': 'G-05',
  'assets/themes/spy_logo.png': 'G-05',
  'assets/themes/spy_memorycard.jpg': 'G-05',
  // G-14 : src/constants/assets.js, code mort qui référence des fichiers absents.
  'assets/audio/background_music.mp3': 'G-14',
  'assets/audio/battle_music.mp3': 'G-14',
  'assets/badges/beginner.png': 'G-14',
  'assets/badges/expert.png': 'G-14',
  'assets/badges/master.png': 'G-14',
  'assets/items/health_potion.png': 'G-14',
  'assets/items/mana_potion.png': 'G-14',
  'assets/items/sword.png': 'G-14',
  'assets/ui/button.png': 'G-14',
  'assets/ui/health_bar.png': 'G-14',
}

// G-01 + G-06 : soundManager cherche les sons de mobs dans sounds/mob/<dossier>/,
// les fichiers sont dans sounds/mob/mob/<dossier>/ ; 3 dossiers n'existent nulle part.
const MOB_SOUND_DIR_CODE = 'assets/sounds/mob'
const MOB_SOUND_DIR_REAL = 'assets/sounds/mob/mob'
const KNOWN_MISSING_MOB_FOLDERS = ['creaking', 'warden', 'witch']

const listSourceFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return listSourceFiles(full)
    return /\.(js|jsx)$/.test(name) ? [full] : []
  })

// Chemins statiques uniquement : les gabarits avec ${...} sont exclus par la regex.
const collectStaticAssetPaths = () => {
  const paths = new Set()
  for (const file of listSourceFiles(SRC)) {
    const source = readFileSync(file, 'utf8')
    for (const [, path] of source.matchAll(/['"`](assets\/[^'"`$]+)['"`]/g)) paths.add(path)
  }
  return [...paths].sort()
}

const readMobFolderMap = () => {
  const source = readFileSync(join(SRC, 'utils/soundManager.js'), 'utf8')
  const body = source.match(/MOB_FOLDER_MAP = \{([\s\S]*?)\};/)[1]
  return Object.fromEntries([...body.matchAll(/'([^']+)':\s*'([^']+)'/g)].map(([, k, v]) => [k, v]))
}

const exists = (path) => existsSync(join(PUBLIC, path))

const assetPaths = collectStaticAssetPaths()
const knownMissing = Object.keys(KNOWN_MISSING)

describe('chemins d’assets statiques dans src/', () => {
  it('trouve bien des chemins à vérifier', () => {
    expect(assetPaths.length).toBeGreaterThan(100)
  })

  it('tous les chemins hors liste KNOWN_MISSING existent sous public/', () => {
    const newlyBroken = assetPaths.filter((p) => !exists(p) && !(p in KNOWN_MISSING))
    expect(newlyBroken).toEqual([])
  })

  it.each(knownMissing.map((p) => [KNOWN_MISSING[p], p]))(
    '%s : %s est toujours manquant (à retirer de la liste une fois réparé)',
    (_id, path) => {
      expect(exists(path)).toBe(false)
    },
  )

  it('chaque chemin de KNOWN_MISSING est encore référencé dans src/', () => {
    expect(knownMissing.filter((p) => !assetPaths.includes(p))).toEqual([])
  })
})

describe('sons de mobs (MOB_FOLDER_MAP)', () => {
  const folderMap = readMobFolderMap()
  const folders = [...new Set(Object.values(folderMap))]

  it('G-01 : aucun dossier n’existe au chemin utilisé par le code', () => {
    expect(folders.filter((f) => exists(`${MOB_SOUND_DIR_CODE}/${f}`))).toEqual([])
  })

  it('G-06 : tous les dossiers existent au vrai chemin, sauf creaking, warden et witch', () => {
    const missing = folders.filter((f) => !exists(`${MOB_SOUND_DIR_REAL}/${f}`)).sort()
    expect(missing).toEqual(KNOWN_MISSING_MOB_FOLDERS)
  })
})

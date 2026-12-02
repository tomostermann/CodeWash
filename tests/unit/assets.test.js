// Tests de caractérisation : chaque chemin 'assets/...' écrit en dur dans src/ doit exister
// sous public/. Les chemins déjà cassés au départ sont listés dans KNOWN_MISSING avec
// l'entrée DEBT qui les décrit : la suite reste verte, mais elle échoue dès qu'un
// NOUVEAU chemin cassé apparaît, ou dès qu'un chemin connu est réparé (il faut alors
// le retirer de la liste et passer l'entrée DEBT en "fixed").
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  THEME_CONFIG,
  HOSTILE_MOBS,
  BOSS_MOBS,
  MINIBOSS_MOBS,
} from '../../src/constants/gameData.jsx'
import { MOB_FOLDER_MAP, SILENT_MOBS, getMobSoundPath } from '../../src/utils/soundManager.js'

const ROOT = resolve(import.meta.dirname, '../..')
const SRC = join(ROOT, 'src')
const PUBLIC = join(ROOT, 'public')

// Chemins cassés connus → entrée du registre docs/DEBT.md.
const KNOWN_MISSING = {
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

// soundManager cherche les sons de mobs dans sounds/mob/<dossier>/ (G-01 réparé :
// les dossiers ont été remontés d'un niveau).
const MOB_SOUND_DIR = 'assets/sounds/mob'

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
  const folders = [...new Set(Object.values(MOB_FOLDER_MAP))]
  const combatMobs = Object.keys({ ...HOSTILE_MOBS, ...BOSS_MOBS, ...MINIBOSS_MOBS })
  const soundedMobs = combatMobs.filter((mob) => !SILENT_MOBS.includes(mob))

  it('G-01 : les dossiers sont au chemin utilisé par le code, plus de niveau mob/mob/', () => {
    expect(exists(`${MOB_SOUND_DIR}/mob`)).toBe(false)
    expect(folders.some((f) => exists(`${MOB_SOUND_DIR}/${f}`))).toBe(true)
  })

  it('G-06 : tous les dossiers de MOB_FOLDER_MAP existent', () => {
    expect(folders.filter((f) => !exists(`${MOB_SOUND_DIR}/${f}`))).toEqual([])
  })

  it.each(soundedMobs)('G-06 : le mob de combat %s a un son hurt et un son death', (mob) => {
    expect(exists(getMobSoundPath(mob, 'hurt'))).toBe(true)
    expect(exists(getMobSoundPath(mob, 'death'))).toBe(true)
  })

  it('G-06 : les mobs silencieux exprès sont de vrais mobs de combat, sans dossier', () => {
    for (const mob of SILENT_MOBS) {
      expect(combatMobs).toContain(mob)
      expect(MOB_FOLDER_MAP[mob]).toBeUndefined()
    }
  })

  it('G-01 : les sons UI sont au chemin utilisé par le code, plus de niveau ui/ui/', () => {
    expect(exists('assets/sounds/ui/ui')).toBe(false)
    expect(exists('assets/sounds/ui/click.wav')).toBe(true)
  })
})

describe('images des thèmes (THEME_CONFIG)', () => {
  const themes = Object.entries(THEME_CONFIG)

  it.each(themes)('G-05 : le thème %s a un logo et un dos de carte qui existent', (_id, theme) => {
    expect(exists(theme.assets.logo)).toBe(true)
    expect(exists(theme.assets.cardBack)).toBe(true)
  })

  it('G-05 : chaque thème a son propre dos de carte', () => {
    const cardBacks = themes.map(([, theme]) => theme.assets.cardBack)
    expect(new Set(cardBacks).size).toBe(cardBacks.length)
  })

  const backgroundOf = (theme) => theme.style.backgroundImage.match(/url\('([^']+)'\)/)[1]

  it.each(themes)('G-19 : le fond du thème %s existe', (_id, theme) => {
    expect(exists(backgroundOf(theme))).toBe(true)
  })

  it('G-19 : chaque thème a son propre fond', () => {
    const backgrounds = themes.map(([, theme]) => backgroundOf(theme))
    expect(new Set(backgrounds).size).toBe(backgrounds.length)
  })
})

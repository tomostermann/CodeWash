// Costumes de monstres : chaque thème peut habiller les mobs de combat avec son propre
// nom et sa propre image. Le mob garde son id Minecraft dans le jeu (sons, succès,
// sauvegarde) : seul ce que voit le joueur change.
import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  THEME_CONFIG,
  HOSTILE_MOBS,
  BOSS_MOBS,
  MINIBOSS_MOBS,
} from '../../src/constants/gameData.jsx'
import { MOB_COSTUME_SLOT, COSTUME_SLOTS, getMobCostume } from '../../src/themes/costumes.js'

const PUBLIC = resolve(import.meta.dirname, '../../public')
const exists = (path) => existsSync(join(PUBLIC, path))

const combatMobs = Object.keys({ ...HOSTILE_MOBS, ...BOSS_MOBS, ...MINIBOSS_MOBS })
const costumedThemes = Object.entries(THEME_CONFIG).filter(([, theme]) => theme.assets.costumes)

describe('table des costumes', () => {
  it('chaque mob de combat a un costume', () => {
    expect(combatMobs.filter((mob) => !MOB_COSTUME_SLOT[mob])).toEqual([])
  })

  it('chaque costume de la table est utilisé par au moins un mob', () => {
    const used = new Set(Object.values(MOB_COSTUME_SLOT))
    expect(COSTUME_SLOTS.filter((slot) => !used.has(slot))).toEqual([])
    expect([...used].filter((slot) => !COSTUME_SLOTS.includes(slot))).toEqual([])
  })
})

describe('costumes par thème', () => {
  it('tous les thèmes ont des costumes sauf Minecraft', () => {
    expect(costumedThemes.map(([id]) => id)).toEqual(['kpop', 'pokemon', 'spy', 'scifi', 'fantasy'])
  })

  it.each(costumedThemes)(
    'le thème %s a les 8 costumes, avec un nom et une image qui existe',
    (_id, theme) => {
      for (const slot of COSTUME_SLOTS) {
        const costume = theme.assets.costumes[slot]
        expect(costume.name).toMatch(/\S/)
        expect(exists(costume.img)).toBe(true)
      }
    },
  )

  it('deux costumes d’un même thème n’ont jamais le même nom', () => {
    for (const [, theme] of costumedThemes) {
      const names = COSTUME_SLOTS.map((slot) => theme.assets.costumes[slot].name)
      expect(new Set(names).size).toBe(names.length)
    }
  })
})

describe('getMobCostume', () => {
  it('habille le mob avec le costume du thème', () => {
    expect(getMobCostume(THEME_CONFIG.kpop, 'Zombie')).toEqual({
      name: 'Shadow Imp',
      img: 'assets/themes/kpop/mobs/grunt.svg',
    })
    expect(getMobCostume(THEME_CONFIG.spy, 'Herobrine').name).toBe('The Mastermind')
  })

  it('Minecraft garde ses mobs d’origine', () => {
    expect(getMobCostume(THEME_CONFIG.minecraft, 'Zombie')).toBeNull()
  })

  it('un nom qui n’est pas un mob de combat (coffre, axolotl) n’a pas de costume', () => {
    expect(getMobCostume(THEME_CONFIG.pokemon, 'Chest')).toBeNull()
    expect(getMobCostume(THEME_CONFIG.pokemon, 'Axolotl')).toBeNull()
  })
})

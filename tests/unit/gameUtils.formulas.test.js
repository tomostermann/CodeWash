// Tests de caractérisation : ils figent le comportement ACTUEL des formules de progression
// (dégâts, PV, XP), pas un comportement idéal. Si une valeur change, c'est une régression
// ou une décision à documenter. Ces fonctions sont pures : aucun mock nécessaire.
import { describe, it, expect } from 'vitest'
import {
  getDifficultyMultiplier,
  calculateDamage,
  calculateMobHealth,
  getExpectedDifficulty,
  calculateXPReward,
  calculateXPToLevel,
  getEncounterType,
} from '../../src/utils/gameUtils.js'

describe('getDifficultyMultiplier', () => {
  it('vaut 3^(difficulté - 1)', () => {
    expect([1, 2, 3, 7].map(getDifficultyMultiplier)).toEqual([1, 3, 9, 729])
  })
})

describe('calculateDamage', () => {
  it('vaut 12 × multiplicateur de difficulté', () => {
    expect(calculateDamage(1, 1)).toBe(12)
    expect(calculateDamage(1, 3)).toBe(108)
  })

  it('ignore le niveau du joueur', () => {
    expect(calculateDamage(99, 2)).toBe(calculateDamage(1, 2))
  })
})

describe('calculateMobHealth', () => {
  it('vaut 60 × multiplicateur de difficulté', () => {
    expect(calculateMobHealth(1)).toBe(60)
    expect(calculateMobHealth(3)).toBe(540)
  })

  it('un mob meurt toujours en 5 coups, quelle que soit la difficulté', () => {
    for (let difficulty = 1; difficulty <= 7; difficulty++) {
      expect(calculateMobHealth(difficulty) / calculateDamage(1, difficulty)).toBe(5)
    }
  })
})

describe('getExpectedDifficulty', () => {
  it('monte d’un cran tous les 20 niveaux, plafonnée à 7', () => {
    expect([1, 20, 21, 40, 41, 121, 500].map(getExpectedDifficulty)).toEqual([1, 1, 2, 2, 3, 7, 7])
  })
})

describe('calculateXPReward', () => {
  it('sans niveau joueur : ancienne formule 100 × multiplicateur', () => {
    expect(calculateXPReward(2)).toBe(300)
  })

  it('à la difficulté attendue ou au-dessus : récompense pleine', () => {
    expect(calculateXPReward(1, 1)).toBe(100)
    expect(calculateXPReward(2, 1)).toBe(300)
  })

  it('sous la difficulté attendue : pénalité ×0,3 par cran d’écart', () => {
    // Niveau 21 : difficulté attendue 2, base = floor(100 × 1,035^20) = 198, × 0,3 → 59.
    expect(calculateXPReward(1, 21)).toBe(59)
  })
})

describe('calculateXPToLevel', () => {
  it('sans niveau joueur : ancienne formule 100 × multiplicateur', () => {
    expect(calculateXPToLevel(3)).toBe(900)
  })

  it('suit le niveau et la difficulté attendue, pas la difficulté jouée', () => {
    expect(calculateXPToLevel(1, 1)).toBe(100)
    expect(calculateXPToLevel(1, 21)).toBe(596)
    expect(calculateXPToLevel(7, 21)).toBe(596)
  })

  it('« 1 kill = 1 niveau » à la difficulté attendue, du niveau 1 à 200', () => {
    for (let level = 1; level <= 200; level++) {
      const expected = getExpectedDifficulty(level)
      expect(calculateXPReward(expected, level)).toBe(calculateXPToLevel(expected, level))
    }
  })
})

describe('getEncounterType', () => {
  it('cycle de 20 niveaux : miniboss au 10e, boss au 20e, hostile sinon', () => {
    expect([1, 9, 10, 11, 19, 20, 21, 30, 40].map(getEncounterType)).toEqual([
      'hostile',
      'hostile',
      'miniboss',
      'hostile',
      'hostile',
      'boss',
      'hostile',
      'miniboss',
      'boss',
    ])
  })
})

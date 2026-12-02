// Règles du combat (src/games/battle/rules.js), sorties d'App.jsx avec la tâche 20.
// Les formules (dégâts, PV, XP) viennent de gameUtils : on les réutilise pour les attendus.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  battleDifficultyFor,
  previewHit,
  resolveHit,
  skillAfterDeath,
  skillWithDifficulty,
  statsAfterDefeat,
} from '../../src/games/battle/rules.js'
import {
  calculateDamage,
  calculateMobHealth,
  calculateXPReward,
  calculateXPToLevel,
} from '../../src/utils/gameUtils.js'

// Un monstre neuf, à pleine santé, pour une compétence au niveau et à la difficulté donnés.
const skillAt = (level, difficulty = 1, extra = {}) => {
  const health = calculateMobHealth(difficulty)
  return {
    level,
    xp: 0,
    difficulty,
    mobHealth: health,
    mobMaxHealth: health,
    currentMob: 'Zombie',
    earnedBadges: [],
    ...extra,
  }
}

beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0))
afterEach(() => vi.restoreAllMocks())

describe('battleDifficultyFor', () => {
  it('garde la difficulté, +1 contre un miniboss (max 7), 1 par défaut', () => {
    expect(battleDifficultyFor(skillAt(3, 2))).toBe(2)
    expect(battleDifficultyFor(skillAt(10, 2))).toBe(3)
    expect(battleDifficultyFor(skillAt(10, 7))).toBe(7)
    expect(battleDifficultyFor({ level: 3 })).toBe(1)
  })
})

describe('previewHit', () => {
  it('coup normal : les dégâts de la formule', () => {
    const hit = previewHit(skillAt(3), 'math')
    expect(hit).toMatchObject({
      damage: calculateDamage(3, 1),
      isInstantDefeat: false,
      willDefeat: false,
    })
  })

  it('mémoire, rangement et miniboss tombent d’un coup', () => {
    expect(previewHit(skillAt(3), 'memory').willDefeat).toBe(true)
    expect(previewHit(skillAt(3), 'cleaning').willDefeat).toBe(true)
    expect(previewHit(skillAt(10), 'math').willDefeat).toBe(true)
  })
})

describe('resolveHit', () => {
  it('coup qui ne tue pas : PV en moins, part d’XP, difficulté par défaut 1', () => {
    const skill = { ...skillAt(3), difficulty: undefined, earnedBadges: undefined }
    const { skill: next, defeated } = resolveHit(skill, 'math')
    const damage = calculateDamage(3, 1)
    const xpPerHit = Math.floor(calculateXPReward(1, 3) / Math.ceil(skill.mobMaxHealth / damage))
    expect(defeated).toBe(false)
    expect(next).toMatchObject({
      mobHealth: skill.mobHealth - damage,
      xp: xpPerHit,
      difficulty: 1,
      earnedBadges: [],
    })
  })

  it('monstre battu : reste de l’XP, nouveau monstre de la carte, PV pleins', () => {
    const skill = skillAt(3, 1, { mobHealth: 1, mathMob: 'Spider' })
    const result = resolveHit(skill, 'math')
    expect(result).toMatchObject({
      defeated: true,
      encounterType: 'hostile',
      levelRestored: false,
    })
    expect(result.skill.mathMob).not.toBe('Spider')
    expect(result.skill.mathMobAura).toBeDefined()
    expect(result.skill.mobHealth).toBe(calculateMobHealth(1))
    expect(result.skill.xp).toBeGreaterThan(0)
  })

  it('mémoire, Simon et miniboss changent leurs propres monstres', () => {
    expect(resolveHit(skillAt(3), 'memory').skill.memoryMob).toBeDefined()
    const patterns = resolveHit(skillAt(3, 1, { mobHealth: 1 }), 'patterns').skill
    expect(patterns.patternMob).toBeDefined()
    expect(patterns.patternMobAura).toBeDefined()
    const miniboss = resolveHit(skillAt(10), 'math').skill
    expect(miniboss.currentMiniboss).toBeDefined()
    expect(miniboss.currentMinibossAura).toBeDefined()
  })

  it('un niveau perdu en mourant revient à la victoire suivante', () => {
    const result = resolveHit(
      skillAt(3, 1, { mobHealth: 1, lostLevel: true, recoveryDifficulty: 1 }),
      'math',
    )
    expect(result.levelRestored).toBe(true)
    expect(result.skill).toMatchObject({ level: 4, lostLevel: false, recoveryDifficulty: null })
  })

  it('boss battu avec assez d’XP : niveaux gagnés, difficulté +1, badge, nouveau boss', () => {
    const skill = skillAt(20, 1, { mobHealth: 1, xp: 2 * calculateXPToLevel(1, 20) })
    const result = resolveHit(skill, 'math')
    expect(result).toMatchObject({ leveledUp: true, badgeLevels: [20], encounterType: 'boss' })
    expect(result.skill).toMatchObject({ level: 22, difficulty: 2, earnedBadges: [1] })
    expect(result.skill.currentBoss).toBeDefined()
    expect(result.skill.mobMaxHealth).toBe(calculateMobHealth(2))
  })

  it('badge déjà gagné, difficulté déjà au max, rang au-delà de 7 : rien de plus', () => {
    const owned = resolveHit(
      skillAt(20, 7, { mobHealth: 1, xp: 2 * calculateXPToLevel(7, 20), earnedBadges: [1] }),
      'math',
    )
    expect(owned.badgeLevels).toEqual([])
    expect(owned.skill.difficulty).toBe(7)
    const tier8 = resolveHit(
      skillAt(160, 7, { mobHealth: 1, xp: calculateXPToLevel(7, 160) }),
      'math',
    )
    expect(tier8.badgeLevels).toEqual([])
  })

  it('le rangement ne change jamais de difficulté', () => {
    const result = resolveHit(skillAt(20, 1, { xp: 2 * calculateXPToLevel(1, 20) }), 'cleaning')
    expect(result.skill.difficulty).toBe(1)
    expect(result.badgeLevels).toEqual([])
  })

  it('arriver sur un niveau de boss garde le monstre pour le boss', () => {
    const skill = skillAt(19, 1, { mobHealth: 1, xp: calculateXPToLevel(1, 19) })
    const result = resolveHit(skill, 'math')
    expect(result.skill.level).toBe(20)
    expect(result.skill.currentMob).toBe('Zombie')
  })
})

describe('statsAfterDefeat', () => {
  it('compte le combat et le monstre, le miniboss ou le boss battu', () => {
    const skill = skillAt(3, 1, { currentMiniboss: 'Evoker', currentBoss: 'Wither' })
    expect(statsAfterDefeat({}, 'hostile', skill)).toEqual({
      battlesThisSession: 1,
      totalMobsDefeated: 1,
      uniqueMobsDefeated: ['Zombie'],
    })
    expect(statsAfterDefeat({ battlesThisSession: 2 }, 'miniboss', skill)).toEqual({
      battlesThisSession: 3,
      totalMinibossesDefeated: 1,
      uniqueMinibossesDefeated: ['Evoker'],
    })
    const boss = statsAfterDefeat(
      { totalBossesDefeated: 1, uniqueBossesDefeated: ['Wither'] },
      'boss',
      skill,
    )
    expect(boss).toMatchObject({ totalBossesDefeated: 2, uniqueBossesDefeated: ['Wither'] })
  })

  it('premier boss battu', () => {
    expect(statsAfterDefeat({}, 'boss', skillAt(20, 1, { currentBoss: 'Wither' }))).toMatchObject({
      totalBossesDefeated: 1,
      uniqueBossesDefeated: ['Wither'],
    })
  })

  it('reprend les compteurs existants', () => {
    const stats = {
      totalMobsDefeated: 4,
      uniqueMobsDefeated: ['Spider'],
      totalMinibossesDefeated: 1,
      uniqueMinibossesDefeated: [],
    }
    expect(statsAfterDefeat(stats, 'hostile', skillAt(3))).toMatchObject({
      totalMobsDefeated: 5,
      uniqueMobsDefeated: ['Spider', 'Zombie'],
    })
    expect(
      statsAfterDefeat(stats, 'miniboss', skillAt(3, 1, { currentMiniboss: 'Evoker' }))
        .totalMinibossesDefeated,
    ).toBe(2)
  })
})

describe('skillAfterDeath', () => {
  it('perd un niveau (jamais sous 1) et note la difficulté de reprise', () => {
    expect(skillAfterDeath(skillAt(5, 3))).toMatchObject({
      level: 4,
      lostLevel: true,
      recoveryDifficulty: 2,
    })
    expect(skillAfterDeath({ level: 1 })).toMatchObject({
      level: 1,
      lostLevel: false,
      recoveryDifficulty: 1,
    })
  })
})

describe('skillWithDifficulty', () => {
  it('nouvelle difficulté : monstre à pleine santé pour cette difficulté', () => {
    const health = calculateMobHealth(4)
    expect(skillWithDifficulty(skillAt(3), 4)).toMatchObject({
      difficulty: 4,
      mobHealth: health,
      mobMaxHealth: health,
    })
  })
})

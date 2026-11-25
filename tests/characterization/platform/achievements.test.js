// Tests de caractérisation des achievements : ils figent le comportement ACTUEL
// de src/utils/achievementUtils.js et des règles de src/constants/achievements.js.
// Les achievements dépendent de tous les mini-jeux (stats) : c'est le flux qu'un
// refactoring de App.jsx ou l'ajout d'un jeu (Trivia) risque le plus de casser.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACHIEVEMENTS } from '../../../src/constants/achievements.js'
import {
  addUniqueToArray,
  getAchievementDisplayName,
  getCurrentTier,
  getDefaultStats,
  getNewlyUnlockedAchievements,
  getNewTierAchievements,
  getNextTier,
  getTierProgress,
  isAchievementUnlocked,
  recordLoginDate,
} from '../../../src/utils/achievementUtils.js'

const SKILL_IDS = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns']

// Construit un objet skills où chaque compétence a le niveau donné (et des badges éventuels).
const skillsAt = (level, earnedBadges = []) =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, { level, earnedBadges }]))

describe('getDefaultStats', () => {
  it('donne la structure de stats d’un nouveau joueur', () => {
    expect(getDefaultStats()).toEqual({
      phantomsCaught: 0,
      totalMobsDefeated: 0,
      totalBossesDefeated: 0,
      totalMinibossesDefeated: 0,
      totalDeaths: 0,
      uniqueMobsDefeated: [],
      uniqueBossesDefeated: [],
      uniqueMinibossesDefeated: [],
      themeChanges: 0,
      borderChanges: 0,
      battlesThisSession: 0,
      loginDates: [],
      perfectMemoryGames: 0,
      achievementsUnlocked: [],
    })
  })

  it('renvoie un nouvel objet à chaque appel (pas de tableau partagé)', () => {
    const a = getDefaultStats()
    a.loginDates.push('2026-01-01')
    expect(getDefaultStats().loginDates).toEqual([])
  })
})

describe('achievements à paliers (phantom_hunter : 5, 10, 15, 20, 25, 50, 75, 100)', () => {
  const stats = (phantomsCaught) => ({ ...getDefaultStats(), phantomsCaught })

  it('aucun palier sous 5, palier 0 à 5, dernier palier à 100', () => {
    expect(getCurrentTier('phantom_hunter', stats(4), {})).toBe(-1)
    expect(getCurrentTier('phantom_hunter', stats(5), {})).toBe(0)
    expect(getCurrentTier('phantom_hunter', stats(49), {})).toBe(4)
    expect(getCurrentTier('phantom_hunter', stats(100), {})).toBe(7)
  })

  it('débloqué dès le premier palier', () => {
    expect(isAchievementUnlocked('phantom_hunter', stats(4), {})).toBe(false)
    expect(isAchievementUnlocked('phantom_hunter', stats(5), {})).toBe(true)
  })

  it('palier suivant, puis null au maximum', () => {
    expect(getNextTier('phantom_hunter', stats(0), {}).level).toBe(5)
    expect(getNextTier('phantom_hunter', stats(30), {}).level).toBe(50)
    expect(getNextTier('phantom_hunter', stats(100), {})).toBeNull()
  })

  it('progression en % dans le palier en cours, arrondie à l’entier inférieur', () => {
    expect(getTierProgress('phantom_hunter', stats(0), {})).toBe(0)
    expect(getTierProgress('phantom_hunter', stats(3), {})).toBe(60)
    expect(getTierProgress('phantom_hunter', stats(30), {})).toBe(20) // entre 25 et 50
    expect(getTierProgress('phantom_hunter', stats(100), {})).toBe(100)
  })

  it('nom affiché : nom du palier atteint, sinon nom de l’achievement', () => {
    expect(getAchievementDisplayName('phantom_hunter', stats(0), {})).toBe('Ghost Buster')
    expect(getAchievementDisplayName('phantom_hunter', stats(10), {})).toBe('Silver Ghost Buster')
  })
})

describe('achievements de progression calculés sur les compétences', () => {
  it('combined_levels additionne les niveaux des 6 compétences', () => {
    expect(getCurrentTier('combined_levels', getDefaultStats(), skillsAt(16))).toBe(-1) // 96
    expect(getCurrentTier('combined_levels', getDefaultStats(), skillsAt(17))).toBe(0) // 102
  })

  it('skill_mastery suit la compétence la plus basse', () => {
    const skills = { ...skillsAt(50), memory: { level: 19, earnedBadges: [] } }
    expect(getCurrentTier('skill_mastery', getDefaultStats(), skills)).toBe(-1)
    expect(ACHIEVEMENTS.skill_mastery.getProgressText(getDefaultStats(), skills)).toBe(
      '6/6 skills at level 19+',
    )
  })
})

describe('id inconnu ou mauvais type d’achievement', () => {
  it('renvoie des valeurs neutres au lieu de planter', () => {
    expect(isAchievementUnlocked('nope', getDefaultStats(), {})).toBe(false)
    expect(getCurrentTier('first_steps', getDefaultStats(), {})).toBe(-1)
    expect(getNextTier('first_steps', getDefaultStats(), {})).toBeNull()
    expect(getTierProgress('first_steps', getDefaultStats(), {})).toBe(0)
    expect(getAchievementDisplayName('nope', getDefaultStats(), {})).toBe('')
    expect(getAchievementDisplayName('first_steps', getDefaultStats(), {})).toBe('First Steps')
  })
})

describe('détection des nouveautés (toasts)', () => {
  it('liste les achievements qui passent de verrouillé à débloqué', () => {
    const before = getDefaultStats()
    const after = { ...before, totalMobsDefeated: 1, totalDeaths: 1 }
    expect(getNewlyUnlockedAchievements(before, after, skillsAt(1), skillsAt(1))).toEqual([
      'first_steps',
      'ouch',
    ])
  })

  it('liste les achievements à paliers qui montent d’un palier', () => {
    const before = { ...getDefaultStats(), phantomsCaught: 9 }
    const after = { ...before, phantomsCaught: 10 }
    expect(getNewTierAchievements(before, after, skillsAt(1), skillsAt(1))).toEqual([
      { achievementId: 'phantom_hunter', tierIndex: 1 },
    ])
  })
})

describe('addUniqueToArray', () => {
  it('ajoute une valeur absente dans un nouveau tableau, renvoie le même tableau sinon', () => {
    const arr = ['Zombie']
    expect(addUniqueToArray(arr, 'Creeper')).toEqual(['Zombie', 'Creeper'])
    expect(addUniqueToArray(arr, 'Zombie')).toBe(arr)
  })
})

describe('recordLoginDate (lit l’horloge système)', () => {
  // L'horloge est figée avec les faux timers de Vitest : sans ça, le test dépendrait du jour.
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-16T10:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('ajoute la date du jour au format YYYY-MM-DD, une seule fois', () => {
    const once = recordLoginDate([])
    expect(once).toEqual(['2026-11-16'])
    expect(recordLoginDate(once)).toBe(once)
  })

  it('utilise la date UTC (toISOString), pas l’heure locale du joueur', () => {
    vi.setSystemTime(new Date('2026-11-16T23:30:00+01:00')) // 22:30 UTC
    expect(recordLoginDate([])).toEqual(['2026-11-16'])
    vi.setSystemTime(new Date('2026-11-17T00:30:00+01:00')) // 23:30 UTC la veille
    expect(recordLoginDate([])).toEqual(['2026-11-16'])
  })
})

// Golden master : l'état « débloqué / palier » de TOUS les achievements pour trois
// profils types. Le snapshot (fichier __snapshots__) est la référence ; un refactoring
// qui change un seul déblocage fait échouer ce test.
describe('golden master de tous les achievements', () => {
  const profiles = {
    nouveauJoueur: { stats: getDefaultStats(), skills: skillsAt(1) },
    joueurMoyen: {
      stats: {
        ...getDefaultStats(),
        phantomsCaught: 12,
        totalMobsDefeated: 40,
        totalBossesDefeated: 1,
        totalMinibossesDefeated: 2,
        totalDeaths: 3,
        uniqueMobsDefeated: ['Zombie', 'Skeleton', 'Creeper'],
        uniqueBossesDefeated: ['Wither'],
        uniqueMinibossesDefeated: ['Wither Skeleton'],
        themeChanges: 2,
        borderChanges: 0,
        battlesThisSession: 10,
        loginDates: ['2026-11-14', '2026-11-15', '2026-11-16'],
        perfectMemoryGames: 1,
      },
      skills: { ...skillsAt(21, [1]), memory: { level: 9, earnedBadges: [] } },
    },
    joueurAvance: {
      stats: {
        ...getDefaultStats(),
        phantomsCaught: 100,
        totalMobsDefeated: 2000,
        totalBossesDefeated: 30,
        totalMinibossesDefeated: 30,
        totalDeaths: 50,
        themeChanges: 10,
        borderChanges: 10,
        battlesThisSession: 50,
        loginDates: Array.from(
          { length: 30 },
          (_, i) => `2026-10-${String(i + 1).padStart(2, '0')}`,
        ),
        perfectMemoryGames: 20,
      },
      // 8 badges (BADGE_TIERS en compte 8, malgré le commentaire « 1-7 » de App.jsx) et difficulté 7.
      skills: {
        ...skillsAt(140, [1, 2, 3, 4, 5, 6, 7, 8]),
        math: { level: 140, earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8], difficulty: 7 },
      },
    },
  }

  for (const [name, { stats, skills }] of Object.entries(profiles)) {
    it(name, () => {
      const state = Object.fromEntries(
        Object.keys(ACHIEVEMENTS).map((id) => [
          id,
          ACHIEVEMENTS[id].isTiered
            ? {
                tier: getCurrentTier(id, stats, skills),
                progress: getTierProgress(id, stats, skills),
              }
            : isAchievementUnlocked(id, stats, skills),
        ]),
      )
      expect(state).toMatchSnapshot()
    })
  }
})

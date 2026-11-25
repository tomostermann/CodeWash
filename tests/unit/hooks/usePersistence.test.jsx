// La sauvegarde de jeu du profil ouvert (DEBT-P-11), testée seule avec un stockage en
// mémoire et une horloge fixe injectés par ServicesProvider. Hasard figé à 0 : les mobs
// tirés au chargement sont toujours les mêmes.
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fillMissingFields, usePersistence } from '../../../src/hooks/usePersistence.js'
import ServicesProvider from '../../../src/services/ServicesProvider.jsx'
import { createMemoryStorage } from '../../../src/services/storage.js'

const TODAY = '2026-11-20'
const clock = { now: () => 0, today: () => TODAY }

beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0))
afterEach(() => vi.restoreAllMocks())

const setup = (entries = {}, profile = 1) => {
  const storage = createMemoryStorage(entries)
  const wrapper = ({ children }) => (
    <ServicesProvider services={{ storage, clock }}>{children}</ServicesProvider>
  )
  // Comme App.jsx : le profil courant change dans le MÊME gestionnaire que loadProfile,
  // donc dans le même rendu (sinon l'effet écrit le profil 2 dans le profil 1).
  const hook = renderHook(
    () => {
      const [current, setCurrent] = useState(profile)
      const persistence = usePersistence(current)
      const switchTo = (id) => {
        persistence.loadProfile(id)
        setCurrent(id)
      }
      return { ...persistence, switchTo }
    },
    { wrapper },
  )
  const saved = (id) => JSON.parse(storage.get(`heroSkills_v23_p${id}`))
  return { ...hook, storage, saved }
}

describe('fillMissingFields : anciennes sauvegardes', () => {
  it('complète une compétence de combat vide, sans toucher ce qui existe', () => {
    const skill = fillMissingFields('reading', { level: 4, readingMob: 'Zombie' })
    expect(skill).toMatchObject({
      level: 4,
      difficulty: 1,
      earnedBadges: [],
      lostLevel: false,
      recoveryDifficulty: null,
      readingMob: 'Zombie',
    })
    expect(typeof skill.mobHealth).toBe('number')
    expect(skill.mobMaxHealth).toBe(skill.mobHealth)
    for (const field of ['readingMobAura', 'currentMiniboss', 'currentBoss', 'currentBossAura']) {
      expect(skill[field]).toBeTruthy()
    }
    expect(skill.mathMob).toBeUndefined() // champ d'une autre compétence
  })

  it('Memory et Cleaning n’ont ni miniboss ni boss ; Memory a son mob ami', () => {
    const memory = fillMissingFields('memory', {})
    const cleaning = fillMissingFields('cleaning', {})
    expect(memory.memoryMob).toBeTruthy()
    expect(memory.currentBoss).toBeUndefined()
    expect(cleaning.currentMiniboss).toBeUndefined()
  })

  it('chaque compétence reçoit exactement ses champs propres', () => {
    const own = {
      reading: ['readingMob', 'readingMobAura'],
      math: ['mathMob', 'mathMobAura'],
      writing: ['writingMob', 'writingMobAura'],
      patterns: ['patternMob', 'patternMobAura'],
      memory: ['memoryMob'],
      cleaning: [],
    }
    const all = Object.values(own).flat()
    for (const [key, fields] of Object.entries(own)) {
      const skill = fillMissingFields(key, {})
      for (const field of all) {
        expect(Boolean(skill[field]), `${key}.${field}`).toBe(fields.includes(field))
      }
    }
  })

  // Relu le 20/11 : avec le hasard figé à 0, réordonner LATE_FIELDS passerait inaperçu.
  // Une suite de tirages différents fige l'ordre des tirages (équivalence vérifiée sur
  // 402 sauvegardes contre l'ancien loadSkills d'App.jsx lors de la relecture).
  it('fige l’ordre des tirages aléatoires (instantané)', () => {
    let n = 0
    Math.random.mockImplementation(() => ((n++ * 37) % 100) / 100)
    const filled = Object.fromEntries(
      ['reading', 'math', 'writing', 'patterns', 'memory', 'cleaning'].map((key) => [
        key,
        fillMissingFields(key, {}),
      ]),
    )
    expect(filled).toMatchSnapshot()
  })

  it('garde la difficulté sauvegardée pour calculer les PV du mob', () => {
    const low = fillMissingFields('math', { difficulty: 1 })
    const high = fillMissingFields('math', { difficulty: 5 })
    expect(high.mobHealth).toBeGreaterThan(low.mobHealth)
  })
})

describe('usePersistence : chargement', () => {
  it('sans sauvegarde : 7 compétences au niveau 1, thème minecraft, bordure par défaut', () => {
    const { result } = setup()
    expect(Object.keys(result.current.skills)).toHaveLength(7)
    expect(result.current.skills.reading.level).toBe(1)
    expect(result.current.activeTheme).toBe('minecraft')
    expect(result.current.selectedBorder).toBe('solid')
    expect(result.current.borderColor).toBe('#FFD700')
  })

  it('relit la sauvegarde du profil ouvert et ses cosmétiques', () => {
    const { result } = setup(
      {
        heroSkills_v23_p2: JSON.stringify({
          skills: { math: { level: 9 } },
          theme: 'spy',
          stats: { totalMobsDefeated: 7 },
        }),
        borderEffect_p2: 'rainbow',
        borderColor_p2: '#00FF00',
      },
      2,
    )
    expect(result.current.skills.math.level).toBe(9)
    expect(result.current.activeTheme).toBe('spy')
    expect(result.current.stats.totalMobsDefeated).toBe(7)
    expect(result.current.selectedBorder).toBe('rainbow')
    expect(result.current.borderColor).toBe('#00FF00')
  })
})

describe('usePersistence : complétion qui plante', () => {
  // Le filet de loadSkills (DEBT-P-01 : erreur avalée, seulement en console). Les valeurs
  // par défaut contiennent déjà tous les mobs ; un `readingMob: null` sauvegardé les écrase
  // et force un tirage pendant la complétion. On fait échouer ce tirage-là uniquement.
  it('garde ce qui est déjà fusionné, n’ajoute pas le reste, et avertit en console', () => {
    let calls = 0
    Math.random.mockImplementation(() => {
      calls++
      return 0
    })
    setup()
    const defaultDraws = calls
    calls = 0
    Math.random.mockImplementation(() => {
      calls++
      if (calls === defaultDraws + 1) throw new Error('tirage impossible')
      return 0
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { result, storage } = setup({
      heroSkills_v23_p1: JSON.stringify({ skills: { reading: { level: 12, readingMob: null } } }),
    })
    expect(result.current.skills.reading.level).toBe(12)
    expect(result.current.skills.reading.readingMob).toBeNull()
    expect(warn).toHaveBeenCalledWith('Failed to parse saved skills:', expect.any(Error))
    expect(storage.get('heroSkills_v23_p1_broken')).not.toBeNull()
  })
})

describe('usePersistence : sauvegarde et changement de profil', () => {
  it('écrit chaque changement dans la sauvegarde du profil ouvert', () => {
    const { result, saved, storage } = setup()
    act(() => result.current.setActiveTheme('spy'))
    act(() => result.current.setBorderColor('#123456'))
    expect(saved(1).theme).toBe('spy')
    expect(saved(1).version).toBe(1)
    expect(storage.get('borderColor_p1')).toBe('#123456')
  })

  it('loadProfile charge tout le profil 2 et y note la connexion du jour (P-10)', () => {
    const { result, saved, storage } = setup({
      heroSkills_v23_p2: JSON.stringify({
        skills: {},
        theme: 'spy',
        stats: { totalMobsDefeated: 99, loginDates: ['2026-11-10'] },
      }),
      borderEffect_p2: 'rainbow',
    })
    act(() => result.current.switchTo(2))
    expect(saved(2).stats.totalMobsDefeated).toBe(99)
    expect(saved(2).stats.loginDates).toEqual(['2026-11-10', TODAY])
    expect(storage.get('borderEffect_p2')).toBe('rainbow')
    expect(saved(1).theme).toBe('minecraft') // profil 1 intact
  })

  // Le contrat de loadProfile, prouvé : appelé SEUL, puis le profil changé dans un
  // second rendu, l'effet écrit les données du profil 2 dans la sauvegarde du profil 1.
  it('contrat : loadProfile seul, puis changement de profil plus tard, fait fuir le profil 2 dans le 1', () => {
    const { result, saved } = setup({
      heroSkills_v23_p2: JSON.stringify({ skills: {}, theme: 'spy', stats: {} }),
    })
    act(() => result.current.loadProfile(2))
    expect(saved(1).theme).toBe('spy') // d'où la règle : même gestionnaire que setCurrentProfile
  })

  it('getProfileStats : somme et maximum des niveaux, null sans sauvegarde', () => {
    const { result } = setup({
      heroSkills_v23_p3: JSON.stringify({ skills: { a: { level: 2 }, b: { level: 5 } } }),
    })
    expect(result.current.getProfileStats(3)).toMatchObject({ totalLevel: 7, highestLevel: 5 })
    expect(result.current.getProfileStats(2)).toBeNull()
    expect(result.current.getProfileStats(1, { a: { level: 3 } }).totalLevel).toBe(3)
  })
})

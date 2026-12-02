// Le hook du combat (tâche 20), testé seul : un petit état de compétences et de stats
// remplace usePersistence, les sons sont espionnés.
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { HOSTILE_MOBS } from '../../../src/constants/gameData.jsx'
import { useBattle } from '../../../src/hooks/useBattle.js'
import { calculateMobHealth, calculateXPToLevel } from '../../../src/utils/gameUtils.js'
import { createSequenceRandom } from '../../../src/services/random.js'
import * as sounds from '../../../src/utils/soundManager.js'

vi.mock('../../../src/utils/soundManager.js', () => ({
  playDeath: vi.fn(),
  playFail: vi.fn(),
  playLevelUp: vi.fn(),
  playMobDeath: vi.fn(),
  playMobHurt: vi.fn(),
  playNotification: vi.fn(),
  playSuccessfulHit: vi.fn(),
  playMismatch: vi.fn(),
  playClick: vi.fn(),
  playMatch: vi.fn(),
  playAxolotlNote: vi.fn(),
}))

const skillAt = (level, extra = {}) => ({
  level,
  xp: 0,
  difficulty: 1,
  mobHealth: calculateMobHealth(1),
  mobMaxHealth: calculateMobHealth(1),
  currentMob: 'Zombie',
  earnedBadges: [],
  ...extra,
})

const setup = (initialSkills, options = {}) => {
  const checkAchievements = vi.fn()
  const showLoot = vi.fn()
  const hook = renderHook(() => {
    const [skills, setSkills] = useState(initialSkills)
    const [stats, setStats] = useState({})
    const battle = useBattle({
      skills,
      setSkills,
      setStats,
      checkAchievements,
      random: createSequenceRandom([0.5]),
      showLoot,
      ...options,
    })
    return { skills, stats, battle }
  })
  const current = () => hook.result.current
  const run = (fn) => act(() => fn(current().battle))
  const advance = (ms) => act(() => vi.advanceTimersByTime(ms))
  return { current, run, advance, checkAchievements, showLoot }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  vi.clearAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('début et fin du combat', () => {
  it('ouvre le combat avec un défi du jeu, et le referme', () => {
    const { current, run } = setup({ math: skillAt(3) })
    run((b) => b.startBattle('math'))
    expect(current().battle.battlingSkillId).toBe('math')
    expect(current().battle.challengeData.type).toBe('math')
    run((b) => b.endBattle())
    expect(current().battle.battlingSkillId).toBeNull()
    expect(current().battle.challengeData).toBeNull()
  })

  it('les défis sortent du hasard injecté, pas de Math.random (DEBT-G-12)', () => {
    Math.random.mockClear()
    // 1er défi (opération, a, b), place du chiffre de dégâts (x, y), 2e défi
    const random = createSequenceRandom([0, 0.5, 0.3, 0.5, 0.5, 0, 0.9, 0.1])
    const { current, run } = setup({ math: skillAt(3) }, { random })
    run((b) => b.startBattle('math'))
    expect(current().battle.challengeData.question).toBe('5 + 3 = ?')
    run((b) => b.answer('math', '8'))
    expect(current().battle.challengeData.question).toBe('9 + 1 = ?')
    expect(Math.random).not.toHaveBeenCalled()
  })

  it('le monstre suivant sort du hasard injecté, pas de Math.random (DEBT-G-12)', () => {
    Math.random.mockClear()
    const random = createSequenceRandom([0.999])
    const { current, run } = setup({ math: skillAt(3, { mobHealth: 1 }) }, { random })
    run((b) => b.startBattle('math'))
    run((b) => b.answer('math', '8'))
    expect(current().skills.math.mathMob).toBe(Object.keys(HOSTILE_MOBS).at(-1))
    expect(current().skills.math.mathMobAura).toBe('nature')
    expect(Math.random).not.toHaveBeenCalled()
  })

  it('choisir une difficulté remet le monstre à pleine santé', () => {
    const { current, run } = setup({ math: skillAt(3) })
    run((b) => b.setSkillDifficulty('math', 3))
    expect(current().skills.math).toMatchObject({ difficulty: 3, mobHealth: calculateMobHealth(3) })
  })
})

describe('bonne réponse', () => {
  it('le monstre perd des PV, un chiffre de dégâts s’affiche 800 ms, défi suivant', () => {
    const onNewChallenge = vi.fn()
    const { current, run, advance } = setup({ math: skillAt(3) }, { onNewChallenge })
    run((b) => b.startBattle('math'))
    run((b) => b.answer('math', '12'))
    expect(current().skills.math.mobHealth).toBeLessThan(calculateMobHealth(1))
    expect(current().battle.damageNumbers).toHaveLength(1)
    expect(sounds.playMobHurt).toHaveBeenCalledWith('Zombie')
    expect(sounds.playSuccessfulHit).toHaveBeenCalled()
    expect(onNewChallenge).toHaveBeenCalledWith('math')
    advance(800)
    expect(current().battle.damageNumbers).toHaveLength(0)
  })

  it('sans onNewChallenge, sans compétence : rien ne casse', () => {
    const { current, run } = setup({ reading: skillAt(3) })
    run((b) => b.startBattle('reading'))
    run((b) => b.answer('reading', 'SEE'))
    run((b) => b.answer(null, 'SEE'))
    expect(current().battle.challengeData.type).toBe('reading')
  })

  it('monstre battu : son de mort, stats, achievements vérifiés 100 ms après', () => {
    const { current, run, advance, checkAchievements } = setup({ cleaning: skillAt(3) })
    run((b) => b.startBattle('cleaning'))
    run((b) => b.answer('cleaning', 'yes'))
    expect(sounds.playMobDeath).toHaveBeenCalledWith('Zombie')
    expect(current().stats).toMatchObject({ battlesThisSession: 1, totalMobsDefeated: 1 })
    advance(100)
    expect(checkAchievements).toHaveBeenCalledTimes(1)
  })

  it('mémoire : pas de chiffre de dégâts, et la victoire termine le combat', () => {
    const { current, run } = setup({ memory: skillAt(3) })
    run((b) => b.startBattle('memory'))
    run((b) => b.answer('memory', 'WIN'))
    expect(current().battle.damageNumbers).toHaveLength(0)
    expect(current().battle.battlingSkillId).toBeNull()
  })

  it('niveau perdu rendu : message 2 s et notification', () => {
    const { current, run, advance } = setup({ cleaning: skillAt(3, { lostLevel: true }) })
    run((b) => b.answer('cleaning', 'yes'))
    expect(current().battle.showLevelRestored).toBe(true)
    expect(sounds.playNotification).toHaveBeenCalled()
    advance(2000)
    expect(current().battle.showLevelRestored).toBe(false)
  })

  it('boss passé : badge montré et son de montée de niveau', () => {
    const skill = skillAt(20, { xp: 2 * calculateXPToLevel(1, 20) })
    const { run, showLoot } = setup({ cleaning: skill, math: skill })
    run((b) => b.answer('math', 'x'))
    run((b) => b.answer('math', 'x'))
    run((b) => b.answer('math', 'x'))
    run((b) => b.answer('math', 'x'))
    run((b) => b.answer('math', 'x'))
    expect(showLoot).toHaveBeenCalledWith(
      expect.objectContaining({ level: 20, skillId: 'math', itemKey: 'newRank' }),
    )
    expect(sounds.playLevelUp).toHaveBeenCalled()
  })
})

describe('mauvaise réponse', () => {
  it('contre un monstre : un cœur en moins', () => {
    const { current, run } = setup({ math: skillAt(3) })
    run((b) => b.startBattle('math'))
    run((b) => b.answer('math', 'WRONG'))
    expect(current().battle.playerHealth).toBe(9)
    expect(sounds.playFail).toHaveBeenCalled()
  })

  it('contre un boss : il se soigne entièrement, animation 600 ms', () => {
    const { current, run, advance } = setup({ math: skillAt(20, { mobHealth: 1 }) })
    run((b) => b.startBattle('math'))
    run((b) => b.answer('math', 'WRONG'))
    expect(current().skills.math.mobHealth).toBe(calculateMobHealth(1))
    expect(current().battle.bossHealing).toBe('math')
    expect(current().battle.playerHealth).toBe(10)
    advance(600)
    expect(current().battle.bossHealing).toBeNull()
  })

  it('10e cœur perdu : mort, un niveau en moins, combat fini 2 s après, cœurs rendus', () => {
    const { current, run, advance, checkAchievements } = setup({ math: skillAt(5) })
    run((b) => b.startBattle('math'))
    for (let i = 0; i < 10; i++) run((b) => b.answer('math', 'WRONG'))
    expect(sounds.playDeath).toHaveBeenCalledTimes(1)
    expect(current().battle.showDeathOverlay).toBe(true)
    expect(current().battle.playerHealth).toBe(10)
    expect(current().skills.math).toMatchObject({ level: 4, lostLevel: true })
    expect(current().stats.totalDeaths).toBe(1)
    advance(2000)
    expect(current().battle.battlingSkillId).toBeNull()
    expect(current().battle.showDeathOverlay).toBe(false)
    expect(checkAchievements).toHaveBeenCalled()
  })

  it('mort hors combat (micro en retard) : aucune compétence ne perd de niveau', () => {
    const { current, run } = setup({ math: skillAt(5) })
    for (let i = 0; i < 10; i++) run((b) => b.answer('math', 'WRONG'))
    expect(current().skills.math.level).toBe(5)
    expect(current().stats.totalDeaths).toBe(1)
  })
})

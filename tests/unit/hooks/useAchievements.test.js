// Le hook des achievements (DEBT-P-11), testé seul. Le son est injecté (onUnlock) pour
// vérifier qu'il est joué sans charger d'audio ; les règles viennent des vraies constantes.
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TOAST_DURATION, useAchievements } from '../../../src/hooks/useAchievements.js'
import { getDefaultStats } from '../../../src/utils/achievementUtils.js'

afterEach(() => vi.useRealTimers())

const SKILLS = { reading: { level: 1, earnedBadges: [] } }

const setup = (stats = getDefaultStats()) => {
  const onUnlock = vi.fn()
  const hook = renderHook((p) => useAchievements({ skills: SKILLS, onUnlock, ...p }), {
    initialProps: { stats },
  })
  return { ...hook, onUnlock }
}

describe('useAchievements : toast', () => {
  it('pas de toast au départ', () => {
    expect(setup().result.current.achievementToast).toBeNull()
  })

  // Observé le 20/11 : le PREMIER palier d'un achievement à paliers compte comme « débloqué »
  // (tierIndex null) ; seuls les paliers suivants passent par la branche palier.
  it('un achievement débloqué une fois (premier thème) : toast sans palier, son joué', () => {
    const { result, onUnlock } = setup()
    const before = getDefaultStats()
    act(() =>
      result.current.checkAchievements(before, { ...before, themeChanges: 1 }, SKILLS, SKILLS),
    )
    expect(result.current.achievementToast).toEqual({
      achievementId: 'fashion_forward',
      tierIndex: null,
    })
    expect(onUnlock).toHaveBeenCalledTimes(1)
  })

  it('un palier au-delà du premier (10 fantômes) : toast avec l’indice du palier', () => {
    const { result } = setup()
    const before = { ...getDefaultStats(), phantomsCaught: 9 }
    act(() =>
      result.current.checkAchievements(before, { ...before, phantomsCaught: 10 }, SKILLS, SKILLS),
    )
    expect(result.current.achievementToast).toEqual({
      achievementId: 'phantom_hunter',
      tierIndex: 1,
    })
  })

  it('rien de nouveau : ni toast ni son', () => {
    const { result, onUnlock } = setup()
    const same = getDefaultStats()
    act(() => result.current.checkAchievements(same, same, SKILLS, SKILLS))
    expect(result.current.achievementToast).toBeNull()
    expect(onUnlock).not.toHaveBeenCalled()
  })

  // DEBT-P-13 : le minuteur du premier toast effaçait le second.
  it('un second toast reste affiché toute sa durée', () => {
    vi.useFakeTimers()
    const { result } = setup()
    const before = getDefaultStats()
    const unlock = (stats) =>
      act(() => result.current.checkAchievements(before, { ...before, ...stats }, SKILLS, SKILLS))
    unlock({ themeChanges: 1 })
    const first = result.current.achievementToast
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 500))
    unlock({ phantomsCaught: 10 })
    const second = result.current.achievementToast
    expect(second).not.toEqual(first)
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 1))
    expect(result.current.achievementToast).toBe(second)
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.achievementToast).toBeNull()
  })

  it(`le toast disparaît seul après ${TOAST_DURATION} ms`, () => {
    vi.useFakeTimers()
    const { result } = setup()
    const before = getDefaultStats()
    act(() =>
      result.current.checkAchievements(before, { ...before, themeChanges: 1 }, SKILLS, SKILLS),
    )
    act(() => vi.advanceTimersByTime(TOAST_DURATION - 1))
    expect(result.current.achievementToast).not.toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(result.current.achievementToast).toBeNull()
  })
})

describe('useAchievements : liste des débloqués', () => {
  it('suit les stats : vide au départ, « perfectionist » après une partie de Memory parfaite', () => {
    const { result, rerender } = setup()
    expect(result.current.unlockedAchievements).toEqual([])
    rerender({ stats: { ...getDefaultStats(), perfectMemoryGames: 1 } })
    expect(result.current.unlockedAchievements).toEqual(['perfectionist'])
  })
})

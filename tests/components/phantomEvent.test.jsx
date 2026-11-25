// Le Phantom qui traverse l'écran (DEBT-G-15). Les mêmes scénarios passent deux fois : avec les
// globales (code reçu, relevé avant l'injection), puis avec hasard, horloge et stockage injectés.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PhantomEvent from '../../src/components/PhantomEvent.jsx'
import ServicesProvider from '../../src/services/ServicesProvider.jsx'
import { createFakeClock } from '../../src/services/clock.js'
import { createSequenceRandom } from '../../src/services/random.js'
import { createMemoryStorage } from '../../src/services/storage.js'
import { playSuccessfulHit } from '../../src/utils/soundManager.js'

vi.mock('../../src/utils/soundManager.js', () => ({ playSuccessfulHit: vi.fn() }))

const KEY = 'phantomEvent_lastSpawn_v1'
const START = new Date('2026-11-25T10:00:00Z').getTime()
const MINUTE = 60_000
const FLIGHT = 8000

// Chaque monde donne : rendre avec des tirages et un dernier passage, avancer, relire la sauvegarde.
const globals = () => {
  vi.setSystemTime(START)
  return {
    render: (element, { draws, lastSpawn }) => {
      let i = 0
      vi.spyOn(Math, 'random').mockImplementation(() => draws[i++ % draws.length])
      if (lastSpawn !== undefined) localStorage.setItem(KEY, String(lastSpawn))
      return render(element)
    },
    advance: (ms) => act(() => vi.advanceTimersByTime(ms)),
    saved: () => localStorage.getItem(KEY),
    check: () => {},
  }
}

const injected = () => {
  // L'heure du système est fausse exprès : le composant ne doit pas la lire.
  vi.setSystemTime(0)
  const clock = createFakeClock(START)
  let storage
  const draws = vi.spyOn(Math, 'random')
  const reads = vi.spyOn(Storage.prototype, 'getItem')
  const writes = vi.spyOn(Storage.prototype, 'setItem')
  return {
    render: (element, { draws: values, lastSpawn }) => {
      storage = createMemoryStorage(lastSpawn === undefined ? {} : { [KEY]: String(lastSpawn) })
      const services = { storage, clock, random: createSequenceRandom(values) }
      return render(element, {
        wrapper: ({ children }) => (
          <ServicesProvider services={services}>{children}</ServicesProvider>
        ),
      })
    },
    advance: (ms) => {
      clock.advance(ms)
      act(() => vi.advanceTimersByTime(ms))
    },
    saved: () => storage.get(KEY),
    check: () => {
      expect(draws).not.toHaveBeenCalled()
      // Le choix de la langue lit sa propre clé : seule celle du Phantom compte ici.
      const touched = [...reads.mock.calls, ...writes.mock.calls].filter(([key]) => key === KEY)
      expect(touched).toEqual([])
    },
  }
}

describe.each([
  ['globales', globals],
  ['services injectés', injected],
])('PhantomEvent, %s', (_name, world) => {
  let w
  const phantom = () => screen.queryByAltText('Phantom')
  const start = (options, props = {}) =>
    w.render(<PhantomEvent onAwardLevel={() => {}} {...props} />, options)

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    vi.clearAllMocks()
    w = world()
  })

  afterEach(() => {
    try {
      w.check()
    } finally {
      cleanup()
      vi.useRealTimers()
      vi.restoreAllMocks()
    }
  })

  it('jamais passé : arrive après un délai de 0 à 5 minutes', () => {
    start({ draws: [0.5] })
    w.advance(2.5 * MINUTE - 1)
    expect(phantom()).toBeNull()
    w.advance(1)
    expect(phantom()).toBeInTheDocument()
  })

  it('passé il y a 1 minute : attend les 4 minutes restantes, plus le délai tiré', () => {
    start({ draws: [0.5], lastSpawn: START - MINUTE })
    w.advance(6.5 * MINUTE - 1)
    expect(phantom()).toBeNull()
    w.advance(1)
    expect(phantom()).toBeInTheDocument()
  })

  it('passé il y a 5 minutes pile : plus d’attente minimale', () => {
    start({ draws: [0], lastSpawn: START - 5 * MINUTE })
    w.advance(0)
    expect(phantom()).toBeInTheDocument()
  })

  it('enregistre l’heure de son passage', () => {
    start({ draws: [0.5] })
    w.advance(2.5 * MINUTE)
    expect(w.saved()).toBe(String(START + 2.5 * MINUTE))
  })

  it.each([
    [0.6, 'phantomFlyLeft'],
    [0.5, 'phantomFlyRight'],
  ])('tirage %f : animation %s', (draw, animation) => {
    start({ draws: [0, draw] })
    w.advance(0)
    expect(phantom().closest('.fixed').style.animation).toContain(animation)
  })

  it('pas cliqué : sort au bout de 8 secondes, puis revient', () => {
    start({ draws: [0] })
    w.advance(0)
    w.advance(FLIGHT - 1)
    expect(phantom()).toBeInTheDocument()
    w.advance(1)
    expect(phantom()).toBeNull()
    // 5 minutes minimum depuis le passage, dont 8 secondes de vol déjà écoulées
    w.advance(5 * MINUTE - FLIGHT - 1)
    expect(phantom()).toBeNull()
    w.advance(1)
    expect(phantom()).toBeInTheDocument()
  })

  it('cliqué en combat : son, capture et niveau une seule fois, puis disparaît', () => {
    const onAwardLevel = vi.fn()
    const onPhantomCaught = vi.fn()
    start({ draws: [0] }, { battlingSkillId: 'math', onAwardLevel, onPhantomCaught })
    w.advance(0)
    fireEvent.click(phantom())
    fireEvent.click(phantom())
    expect(playSuccessfulHit).toHaveBeenCalledTimes(1)
    expect(onPhantomCaught).toHaveBeenCalledTimes(1)
    expect(onAwardLevel).toHaveBeenCalledExactlyOnceWith('math')
    expect(screen.getByText('+1 Level!')).toBeInTheDocument()
    w.advance(200)
    expect(phantom()).toBeNull()
  })

  it('cliqué : revient après 5 minutes, visible et de nouveau attrapable', () => {
    const onPhantomCaught = vi.fn()
    start({ draws: [0] }, { onPhantomCaught })
    w.advance(0)
    fireEvent.click(phantom())
    w.advance(200)
    // Un seul minuteur : le prochain passage, sans celui du vol interrompu
    expect(vi.getTimerCount()).toBe(1)
    w.advance(5 * MINUTE - 200)
    expect(phantom().closest('.fixed').style.opacity).toBe('1')
    fireEvent.click(phantom())
    expect(onPhantomCaught).toHaveBeenCalledTimes(2)
  })

  it('cliqué hors combat : capture sans niveau', () => {
    const onAwardLevel = vi.fn()
    start({ draws: [0] }, { onAwardLevel })
    w.advance(0)
    fireEvent.click(phantom())
    expect(onAwardLevel).not.toHaveBeenCalled()
  })

  it('composant retiré : plus aucun minuteur', () => {
    const { unmount } = start({ draws: [0.5] })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('composant retiré en plein vol : plus aucun minuteur', () => {
    const { unmount } = start({ draws: [0] })
    w.advance(0)
    expect(phantom()).toBeInTheDocument()
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

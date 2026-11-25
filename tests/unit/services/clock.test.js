// Tests unitaires de l'adapter horloge (src/services/clock.js).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createClock, createFakeClock, toDay } from '../../../src/services/clock.js'

afterEach(() => vi.useRealTimers())

describe('toDay', () => {
  it('formate en YYYY-MM-DD, en UTC (comme stats.loginDates)', () => {
    expect(toDay(Date.UTC(2026, 10, 18, 23, 59))).toBe('2026-11-18')
    expect(toDay(Date.UTC(2026, 0, 2))).toBe('2026-01-02')
  })
})

describe('createClock', () => {
  it('par défaut, lit l’heure du système', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-18T10:00:00Z'))
    const clock = createClock()
    expect(clock.now()).toBe(Date.parse('2026-11-18T10:00:00Z'))
    expect(clock.today()).toBe('2026-11-18')
  })

  it('accepte une source de temps injectée', () => {
    const clock = createClock({ now: () => Date.UTC(2030, 5, 1) })
    expect(clock.today()).toBe('2030-06-01')
  })
})

describe('createFakeClock', () => {
  it('démarre à la date donnée et ne bouge pas tout seul', () => {
    const clock = createFakeClock('2026-11-18T08:00:00Z')
    expect(clock.today()).toBe('2026-11-18')
    expect(clock.now()).toBe(clock.now())
  })

  it('advance avance du nombre de millisecondes demandé, set saute à une date', () => {
    const clock = createFakeClock('2026-11-18T23:00:00Z')
    clock.advance(60 * 60 * 1000)
    expect(clock.today()).toBe('2026-11-19')
    clock.set('2027-01-01')
    expect(clock.today()).toBe('2027-01-01')
  })

  it('démarre à l’epoch sans argument', () => {
    expect(createFakeClock().now()).toBe(0)
  })
})

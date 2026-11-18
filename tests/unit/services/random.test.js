// Tests unitaires de l'adapter hasard (src/services/random.js).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRandom, createSequenceRandom, mulberry32 } from '../../../src/services/random.js'

afterEach(() => vi.restoreAllMocks())

const draw = (random, n) => Array.from({ length: n }, () => random.next())

describe('createRandom', () => {
  it('sans graine, délègue à Math.random', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.42)
    expect(createRandom().next()).toBe(0.42)
  })

  it('même graine : même suite, à chaque exécution', () => {
    expect(draw(createRandom({ seed: 2028 }), 5)).toEqual(draw(createRandom({ seed: 2028 }), 5))
  })

  it('graines différentes : suites différentes', () => {
    expect(draw(createRandom({ seed: 1 }), 5)).not.toEqual(draw(createRandom({ seed: 2 }), 5))
  })

  it('avec une graine, n’appelle jamais Math.random', () => {
    const spy = vi.spyOn(Math, 'random')
    draw(createRandom({ seed: 7 }), 10)
    expect(spy).not.toHaveBeenCalled()
  })

  it('la graine 0 est une graine valide (pas confondue avec « pas de graine »)', () => {
    const spy = vi.spyOn(Math, 'random')
    createRandom({ seed: 0 }).next()
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('mulberry32', () => {
  it('reste dans [0, 1) sur 10 000 tirages', () => {
    const next = mulberry32(123)
    for (let i = 0; i < 10_000; i++) {
      const value = next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('golden master : les 3 premiers tirages de la graine 42 ne changent jamais', () => {
    // Si ces valeurs bougent, toutes les parties rejouées par graine changent : à ne pas casser.
    const next = mulberry32(42)
    expect([next(), next(), next()]).toMatchSnapshot()
  })
})

describe('createSequenceRandom', () => {
  it('rejoue les valeurs données dans l’ordre, puis recommence', () => {
    expect(draw(createSequenceRandom([0.1, 0.9]), 5)).toEqual([0.1, 0.9, 0.1, 0.9, 0.1])
  })

  it('refuse une liste vide', () => {
    expect(() => createSequenceRandom([])).toThrow('at least one value')
  })
})

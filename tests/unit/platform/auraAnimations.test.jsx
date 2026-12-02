import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import GlobalStyles from '../../../src/components/ui/GlobalStyles'

// Seules ces propriétés s'animent sans redessiner l'élément à chaque image (DEBT-P-30).
const CHEAP = ['opacity', 'transform']

// Les règles telles que le navigateur les lit, pas le texte : une règle mal écrite ne compte pas.
const rules = [...render(<GlobalStyles />).container.querySelector('style').sheet.cssRules]

// { 'spin-aura': ['transform'], … }
const keyframes = Object.fromEntries(
  rules
    .filter((rule) => rule.name)
    .map(({ name, cssRules }) => [name, [...new Set([...cssRules].flatMap((f) => [...f.style]))]]),
)

const auraRules = rules.filter((rule) => rule.selectorText?.includes('.mob-with-aura-container'))
const namesOf = ({ style }) =>
  Object.keys(keyframes).filter((name) =>
    style
      .getPropertyValue('animation')
      .split(/[\s,]+/)
      .includes(name),
  )
const rulesOf = (aura, pseudo) =>
  auraRules.filter(({ selectorText }) => selectorText.includes(`[data-aura="${aura}"]::${pseudo}`))
const hasShadow = ({ style }) => style.getPropertyValue('box-shadow') !== ''

describe('auras around the mobs', () => {
  it('turn: the rules and the keyframes were really read', () => {
    expect(keyframes['spin-aura']).toEqual(['transform'])
    expect(auraRules.flatMap(namesOf)).toContain('spin-aura')
  })

  it('only animate what the compositor can, not the shadow', () => {
    const costly = auraRules.flatMap((rule) =>
      namesOf(rule)
        .filter((name) => keyframes[name].some((property) => !CHEAP.includes(property)))
        .map((name) => `${rule.selectorText}: ${name}`),
    )
    expect(costly).toEqual([])
  })

  it.each(['frost', 'lava', 'gradient', 'nature'])('keep a still glow: %s', (aura) => {
    expect(rulesOf(aura, 'before').some(hasShadow)).toBe(true)
  })

  it.each(['lava', 'gradient', 'nature'])('still breathe: %s', (aura) => {
    const second = rulesOf(aura, 'after')
    expect(second.some(hasShadow)).toBe(true)
    expect(second.flatMap(namesOf)).toContain('aura-fade')
  })
})

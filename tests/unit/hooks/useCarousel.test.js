// Le hook du carrousel (DEBT-P-11), testé seul : une liste de lettres suffit, pas besoin
// des vraies compétences ni des sons.
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DRAG_THRESHOLD, useCarousel } from '../../../src/hooks/useCarousel.js'

const ITEMS = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }))

const setup = (props = {}) => {
  const onStep = vi.fn()
  const hook = renderHook((p) => useCarousel({ items: ITEMS, onStep, ...p }), {
    initialProps: props,
  })
  const center = () => hook.result.current.visibleItems.find((item) => item.offset === 0).id
  return { ...hook, onStep, center }
}

describe('useCarousel : emplacements', () => {
  it('donne 7 emplacements, offsets -3 à +3, qui bouclent sur la liste', () => {
    const { result } = setup()
    expect(result.current.visibleItems.map((item) => [item.offset, item.id])).toEqual([
      [-3, 'd'],
      [-2, 'e'],
      [-1, 'f'],
      [0, 'a'],
      [1, 'b'],
      [2, 'c'],
      [3, 'd'],
    ])
  })
})

describe('useCarousel : clic', () => {
  it('un clic sur une carte de côté la met au centre et prévient l’appelant', () => {
    const { result, onStep, center } = setup()
    act(() => result.current.clickCard(2))
    expect(center()).toBe('c')
    expect(onStep).toHaveBeenCalledWith(1)
    act(() => result.current.clickCard(-1))
    expect(center()).toBe('b')
    expect(onStep).toHaveBeenLastCalledWith(-1)
  })

  it('un clic sur la carte centrale ne fait rien', () => {
    const { result, onStep, center } = setup()
    act(() => result.current.clickCard(0))
    expect(center()).toBe('a')
    expect(onStep).not.toHaveBeenCalled()
  })
})

describe('useCarousel : glisser', () => {
  it(`avance d’une carte à ${DRAG_THRESHOLD} px vers la gauche, pas avant, puis s’arrête`, () => {
    const { result, onStep, center } = setup()
    act(() => result.current.startDrag(500))
    expect(result.current.isDragging).toBe(true)
    act(() => result.current.moveDrag(500 - DRAG_THRESHOLD + 1))
    expect(center()).toBe('a')
    act(() => result.current.moveDrag(500 - DRAG_THRESHOLD))
    expect(center()).toBe('b')
    expect(result.current.isDragging).toBe(false)
    act(() => result.current.moveDrag(0)) // plus de glisser en cours : rien ne bouge
    expect(onStep).toHaveBeenCalledTimes(1)
  })

  it('recule d’une carte vers la droite ; relâcher arrête le glisser', () => {
    const { result, center } = setup()
    act(() => result.current.startDrag(100))
    act(() => result.current.moveDrag(100 + DRAG_THRESHOLD))
    expect(center()).toBe('f')
    act(() => result.current.startDrag(100))
    act(() => result.current.endDrag())
    expect(result.current.isDragging).toBe(false)
  })
})

describe('useCarousel : verrouillé (combat)', () => {
  it('step bouge quand même : ce sont les flèches de côté, jamais bloquées', () => {
    const { result, onStep, center } = setup({ locked: true })
    act(() => result.current.step(-1))
    expect(center()).toBe('f')
    expect(onStep).toHaveBeenCalledWith(-1)
  })

  it('ni clic ni glisser ne bougent', () => {
    const { result, onStep, center } = setup({ locked: true })
    act(() => result.current.clickCard(1))
    act(() => result.current.startDrag(500))
    act(() => result.current.moveDrag(0))
    expect(center()).toBe('a')
    expect(result.current.isDragging).toBe(false)
    expect(onStep).not.toHaveBeenCalled()
  })
})

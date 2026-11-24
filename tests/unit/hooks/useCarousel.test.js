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

// DEBT-P-28 : relâcher la souris sur la carte envoie aussi un clic à cette carte, devenue une carte
// de côté. Il ramenait le carrousel en arrière : le glisser semblait ignoré.
describe('useCarousel : le clic qui termine un glisser', () => {
  const drag = (result, from, to) => {
    act(() => result.current.startDrag(from))
    act(() => result.current.moveDrag(to))
    act(() => result.current.endDrag())
  }

  it('ne ramène pas la carte, dans les deux sens', () => {
    const { result, onStep, center } = setup()
    drag(result, 500, 360)
    act(() => result.current.clickCard(-1))
    expect(center()).toBe('b')
    drag(result, 360, 500)
    act(() => result.current.clickCard(1))
    expect(center()).toBe('a')
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('ne compte que pour un clic : le suivant marche', () => {
    const { result, center } = setup()
    drag(result, 500, 360)
    act(() => result.current.clickCard(-1))
    act(() => result.current.clickCard(1))
    expect(center()).toBe('c')
  })

  it('relâché à côté des cartes, sans clic : le vrai clic suivant marche', () => {
    const { result, center } = setup()
    drag(result, 500, 100)
    act(() => result.current.startDrag(900)) // l'appui du clic suivant
    act(() => result.current.endDrag())
    act(() => result.current.clickCard(1))
    expect(center()).toBe('c')
  })

  it('un petit mouvement sous le seuil reste un clic', () => {
    const { result, center } = setup()
    drag(result, 500, 500 - DRAG_THRESHOLD + 1)
    act(() => result.current.clickCard(1))
    expect(center()).toBe('b')
  })

  it('un combat commencé après un glisser ne mange pas le clic qui suit le combat', () => {
    const { result, rerender, center } = setup()
    drag(result, 500, 100)
    rerender({ locked: true })
    act(() => result.current.startDrag(500))
    rerender({ locked: false })
    act(() => result.current.clickCard(1))
    expect(center()).toBe('c')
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

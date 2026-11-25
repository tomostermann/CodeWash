// DEBT-P-28 à travers le jeu entier : la suite d'événements d'un vrai navigateur quand on relâche la
// souris sur la carte (mouseup, puis click sur cette carte).
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const cards = () => [...document.querySelectorAll('[style*="translateX"]')]
const centerCard = () =>
  cards().find(
    (card) => card.style.transform.includes('translateX(0px)') && card.style.zIndex === '20',
  )
const nameOf = (card) => card.querySelector('.text-lg.leading-none').textContent

it.each([
  ['la gauche', 360, 'Redstone'],
  ['la droite', 640, 'Library'],
])('glisser vers %s et relâcher sur la carte change de carte', (_side, to, expected) => {
  render(<App />)
  const card = centerCard()
  expect(nameOf(card)).toBe('Enchanting Table')
  fireEvent.mouseDown(card, { clientX: 500 })
  fireEvent.mouseMove(card, { clientX: to })
  fireEvent.mouseUp(card, { clientX: to })
  fireEvent.click(card, { clientX: to })
  expect(nameOf(centerCard())).toBe(expected)
})

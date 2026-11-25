// La bordure et la lueur des cartes étaient redessinées à chaque image d'un pas du carrousel (DEBT-P-32).
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import I18nProvider from '../../src/i18n/I18nProvider.jsx'

const slots = () => [...document.querySelectorAll('[style*="translateX("][style*="rotateX("]')]

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(
    <I18nProvider getBrowserLanguage={() => 'en-US'}>
      <App />
    </I18nProvider>,
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('carousel transitions', () => {
  it('the cards do not animate their border and glow', () => {
    const cards = slots().map((slot) => slot.querySelector('[class*="h-[600px]"]'))
    expect(cards).toHaveLength(7)
    for (const card of cards) expect(card.className).not.toMatch(/(^|\s)transition(-|\s|$)/)
  })

  it('the slots still slide and fade', () => {
    for (const slot of slots()) expect(slot).toHaveClass('transition-all', 'duration-500')
  })
})

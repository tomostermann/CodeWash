// Sélecteur de thèmes (tiroir Cosmétiques) : avec 6 thèmes, la grille ne tient plus en
// 2 rangées ; elle défile dans une zone de hauteur fixe, avec une barre visible.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import I18nProvider from '../../src/i18n/I18nProvider.jsx'
import { THEMES_LIST } from '../../src/constants/gameData.jsx'

const openCosmetics = () => {
  render(
    <I18nProvider getBrowserLanguage={() => 'en-US'}>
      <App />
    </I18nProvider>,
  )
  fireEvent.click(document.querySelector('button svg.lucide-sparkles').closest('button'))
  return screen.getByTestId('theme-list')
}

const usesBackground = (file) =>
  [...document.querySelectorAll('[style]')].some((element) =>
    element.style.backgroundImage.includes(file),
  )

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('sélecteur de thèmes', () => {
  it('propose les 6 thèmes, dont Sci-Fi et Fantasy', () => {
    const list = openCosmetics()
    const names = within(list)
      .getAllByRole('button')
      .map((button) => button.textContent.trim())
    expect(names).toEqual(THEMES_LIST.map((theme) => theme.name))
    expect(names).toEqual(expect.arrayContaining(['Sci-Fi', 'Fantasy']))
  })

  it('défile dans une zone de hauteur fixe, avec la barre du jeu (pas cachée)', () => {
    const list = openCosmetics()
    expect(list.className).toMatch(/\bmax-h-64\b/)
    expect(list.className).toMatch(/\boverflow-y-auto\b/)
    expect(list.className).toMatch(/\bscrollbar-game\b/)
    expect(list.className).not.toMatch(/scrollbar-hide/)
  })

  it('choisir Fantasy change le fond du jeu', () => {
    const list = openCosmetics()
    expect(usesBackground('fantasy.png')).toBe(false)
    fireEvent.click(within(list).getByRole('button', { name: /Fantasy/ }))
    expect(usesBackground('fantasy.png')).toBe(true)
  })
})

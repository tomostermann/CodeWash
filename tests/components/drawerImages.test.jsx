// Les tiroirs fermés restent dans la page pour pouvoir glisser, mais leurs images attendent la
// première ouverture : elles pesaient 13 Mo au démarrage pour des tiroirs jamais ouverts.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import I18nProvider from '../../src/i18n/I18nProvider.jsx'
import { BASE_ASSETS, THEMES_LIST } from '../../src/constants/gameData.jsx'

const renderGame = () =>
  render(
    <I18nProvider getBrowserLanguage={() => 'en-US'}>
      <App />
    </I18nProvider>,
  )

const drawerOf = (text) => screen.getByText(text).closest('.fixed')
const sources = (drawer) =>
  [...drawer.querySelectorAll('img')].map((image) => image.getAttribute('src'))
const openWith = (icon) =>
  fireEvent.click(document.querySelector(`button svg.lucide-${icon}`).closest('button'))

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const SKILL_ICON = BASE_ASSETS.skillIcons.Math

describe.each([
  ['settings', 'Settings', 'settings', SKILL_ICON],
  ['achievements', 'Achievements', 'menu', SKILL_ICON],
  ['cosmetics', 'Themes & Cosmetics', 'sparkles', THEMES_LIST[0].img],
])('%s drawer', (_name, title, icon, expected) => {
  it('has no image before its first opening, and all of them from the first open frame', () => {
    renderGame()
    const drawer = drawerOf(title)
    expect(sources(drawer)).toEqual([])
    openWith(icon)
    expect(drawerOf(title)).toBe(drawer)
    expect(sources(drawer)).toContain(expected)
  })

  it('keeps its images when closed again, so that it does not empty while sliding', () => {
    renderGame()
    openWith(icon)
    const drawer = drawerOf(title)
    const before = sources(drawer)
    fireEvent.click(document.querySelector('.fixed.inset-0.z-40'))
    expect(drawer.className).toMatch(/translate-x-full/)
    expect(sources(drawer)).toEqual(before)
  })
})

describe('startup', () => {
  it('does not ask the Internet for the texture of the profile cards', () => {
    renderGame()
    expect(drawerOf('Settings').querySelectorAll('[class*="https://"]')).toHaveLength(0)
    openWith('settings')
    expect(drawerOf('Settings').querySelectorAll('[class*="https://"]')).toHaveLength(3)
  })

  it('does not ask for a skill icon that only drawers show', () => {
    renderGame()
    const asked = new Set(sources(document.body))
    // L'icône de Memory est aussi dessinée sur sa carte du menu.
    const { Memory: _onTheMenu, ...drawerOnly } = BASE_ASSETS.skillIcons
    expect(Object.values(drawerOnly).filter((icon) => asked.has(icon))).toEqual([])
  })
})

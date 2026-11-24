// Le menu ne redessine que ce qui change. Avant, chaque pas du carrousel redessinait les tiroirs
// fermés et la feuille de styles : plus de la moitié du temps de rendu (profil du 24/11).
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import MenuDrawer from '../../src/components/drawers/MenuDrawer.jsx'
import { SKILL_DATA } from '../../src/constants/gameData.jsx'
import I18nProvider from '../../src/i18n/I18nProvider.jsx'
import { getDefaultStats } from '../../src/utils/achievementUtils.js'

const STATS = getDefaultStats()

// Chaque tiroir appelle useWasOpened une fois par rendu : on note lequel par sa pile d'appel.
const renders = vi.hoisted(() => ({ MenuDrawer: 0, CosmeticsDrawer: 0, SettingsDrawer: 0 }))
vi.mock('../../src/hooks/useWasOpened.js', async (importOriginal) => {
  const { useWasOpened } = await importOriginal()
  return {
    useWasOpened: (isOpen) => {
      const { stack } = new Error()
      for (const name of Object.keys(renders)) if (stack.includes(name)) renders[name]++
      return useWasOpened(isOpen)
    },
  }
})

const reset = () => Object.keys(renders).forEach((name) => (renders[name] = 0))
const centerCard = () =>
  [...document.querySelectorAll('[style*="translateX(0px)"]')].find(
    (card) => card.style.zIndex === '20',
  )
const nextCard = () => {
  const before = centerCard()
  fireEvent.click(document.querySelector('[style*="translateX(320px)"]'))
  expect(centerCard()).not.toBe(before)
}
const openWith = (icon) =>
  fireEvent.click(document.querySelector(`button svg.lucide-${icon}`).closest('button'))

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(
    <I18nProvider getBrowserLanguage={() => 'en-US'}>
      <App />
    </I18nProvider>,
  )
  reset()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('menu: what is drawn again', () => {
  it('a step of the carousel does not draw the closed drawers again', () => {
    nextCard()
    nextCard()
    expect(renders.MenuDrawer).toBe(0)
    expect(renders.CosmeticsDrawer).toBe(0)
  })

  it('opening a drawer draws it, and not the other one', () => {
    openWith('menu')
    expect(renders.MenuDrawer).toBeGreaterThan(0)
    expect(renders.CosmeticsDrawer).toBe(0)
    reset()
    openWith('sparkles')
    expect(renders.CosmeticsDrawer).toBeGreaterThan(0)
  })

  it('an open drawer still follows its data', () => {
    openWith('sparkles')
    const theme = [...document.querySelectorAll('button')].find(
      (button) => button.textContent === 'Spy',
    )
    expect(theme).not.toBeDisabled()
    fireEvent.click(theme)
    expect(theme).toBeDisabled()
  })
})

describe('a memoized drawer is never late', () => {
  const skillsAt = (level) =>
    Object.fromEntries(SKILL_DATA.map(({ id }) => [id, { level, earnedBadges: [], xp: 0 }]))
  const drawer = (props) => (
    <I18nProvider getBrowserLanguage={() => 'en-US'}>
      <MenuDrawer stats={STATS} {...props} />
    </I18nProvider>
  )

  it('closed, it follows the levels won; open, it shows them', () => {
    cleanup()
    const { container, rerender } = render(drawer({ isOpen: false, skills: skillsAt(1) }))
    const total = () => container.querySelector('.text-white.font-bold').textContent
    expect(total()).toBe(String(SKILL_DATA.length))
    rerender(drawer({ isOpen: false, skills: skillsAt(5) }))
    expect(total()).toBe(String(SKILL_DATA.length * 5))
    rerender(drawer({ isOpen: true, skills: skillsAt(6) }))
    expect(total()).toBe(String(SKILL_DATA.length * 6))
  })

  it('it follows the language', () => {
    expect(document.body).toHaveTextContent('Achievements')
    openWith('settings')
    fireEvent.click([...document.querySelectorAll('button')].find((b) => b.lang === 'fr'))
    expect(document.body).toHaveTextContent('Succès')
    expect(document.body).not.toHaveTextContent('Themes & Cosmetics')
  })
})

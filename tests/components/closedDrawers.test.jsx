// Un tiroir fermé est seulement glissé hors de l'écran : ses animations tournaient quand même (DEBT-P-31).
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import I18nProvider from '../../src/i18n/I18nProvider.jsx'

const DRAWERS = [
  ['settings', 'settings'],
  ['cosmetics', 'sparkles'],
  ['achievements', 'menu'],
]
const open = (icon) =>
  fireEvent.click(document.querySelector(`button svg.lucide-${icon}`).closest('button'))
// Le voile sombre derrière un tiroir ouvert.
const close = () => fireEvent.click(document.querySelector('.fixed.inset-0.bg-black\\/50'))
const drawers = () => [...document.querySelectorAll('.fixed.h-full')]
const openDrawers = () => drawers().filter((drawer) => drawer.classList.contains('translate-x-0'))
const paused = (element) =>
  getComputedStyle(element).getPropertyValue('animation-play-state') === 'paused'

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

describe('closed drawers', () => {
  it('stop every animation inside', () => {
    expect(drawers()).toHaveLength(3)
    const inside = drawers().flatMap((drawer) => [...drawer.querySelectorAll('*')])
    expect(inside.length).toBeGreaterThan(100)
    expect(inside.filter((element) => !paused(element))).toEqual([])
  })

  it.each(DRAWERS)('start again when opened, stop when closed: %s', (_name, icon) => {
    open(icon)
    const [drawer] = openDrawers()
    expect(drawer).toBeDefined()
    expect([...drawer.querySelectorAll('*')].filter(paused)).toEqual([])
    const others = drawers().filter((other) => other !== drawer)
    expect(others.flatMap((other) => [...other.querySelectorAll('*')]).every(paused)).toBe(true)
    close()
    expect(openDrawers()).toEqual([])
    expect([...drawer.querySelectorAll('*')].every(paused)).toBe(true)
  })

  it('leave the menu itself animated', () => {
    expect(paused(document.querySelector('.animate-chevron-left'))).toBe(false)
  })
})

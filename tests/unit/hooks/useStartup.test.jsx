import { act, cleanup, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STARTUP_TIMEOUT_MS, useStartup } from '../../../src/hooks/useStartup.js'
import { PROGRESS } from '../../../src/services/startup.js'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'

const fakeScreen = () => ({ setLabel: vi.fn(), setProgress: vi.fn(), hide: vi.fn() })
const flush = () => act(async () => vi.advanceTimersByTimeAsync(0))

// Une image pas encore chargée (jsdom n'en charge aucune).
const pageWith = (count) => {
  const root = document.createElement('div')
  for (let i = 0; i < count; i++) {
    const image = document.createElement('img')
    Object.defineProperty(image, 'complete', { value: false })
    image.getClientRects = () => [{}]
    root.append(image)
  }
  return root
}

const run = (root, screen, { strict = false, language = 'en-US' } = {}) =>
  renderHook(() => useStartup({ root, screen }), {
    wrapper: ({ children }) => {
      const game = <I18nProvider getBrowserLanguage={() => language}>{children}</I18nProvider>
      return strict ? <StrictMode>{game}</StrictMode> : game
    },
  })

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useStartup', () => {
  it('follows the images one by one, then opens the game', async () => {
    const [root, screen] = [pageWith(3), fakeScreen()]
    run(root, screen)
    await flush()
    // Le jeu est dessiné : la barre part de là, les 3 images se partagent le reste.
    expect(screen.setProgress.mock.calls.flat()).toEqual([PROGRESS.drawn])
    const [first, second, third] = root.children
    first.dispatchEvent(new Event('load'))
    second.dispatchEvent(new Event('error'))
    await flush()
    expect(screen.setProgress.mock.lastCall[0]).toBeCloseTo(
      PROGRESS.drawn + ((1 - PROGRESS.drawn) * 2) / 3,
    )
    expect(screen.hide).not.toHaveBeenCalled()
    third.dispatchEvent(new Event('load'))
    await flush()
    expect(screen.setProgress.mock.lastCall[0]).toBeCloseTo(1)
    expect(screen.hide).toHaveBeenCalled()
  })

  it('opens the game after the delay when a file is stuck', async () => {
    const screen = fakeScreen()
    run(pageWith(1), screen)
    await act(async () => vi.advanceTimersByTimeAsync(STARTUP_TIMEOUT_MS - 1))
    expect(screen.hide).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTimeAsync(1))
    expect(screen.hide).toHaveBeenCalledOnce()
  })

  it('does nothing more once unmounted', async () => {
    const [root, screen] = [pageWith(1), fakeScreen()]
    const { unmount } = run(root, screen)
    await flush()
    screen.setProgress.mockClear()
    unmount()
    root.children[0].dispatchEvent(new Event('load'))
    await act(async () => vi.advanceTimersByTimeAsync(STARTUP_TIMEOUT_MS))
    expect(screen.setProgress).not.toHaveBeenCalled()
    expect(screen.hide).not.toHaveBeenCalled()
  })

  it('opens the game in StrictMode, where effects run twice', async () => {
    const [root, screen] = [pageWith(1), fakeScreen()]
    run(root, screen, { strict: true })
    await flush()
    root.children[0].dispatchEvent(new Event('load'))
    await flush()
    expect(screen.hide).toHaveBeenCalledOnce()
  })

  it('names the loading screen in the language of the game', () => {
    const screen = fakeScreen()
    run(pageWith(0), screen, { language: 'fr-FR' })
    expect(screen.setLabel).toHaveBeenLastCalledWith('Chargement du jeu')
  })
})

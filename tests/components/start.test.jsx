// Le démarrage complet, comme main.jsx le lance : le jeu se dessine derrière l'écran de chargement,
// qui disparaît quand les images visibles sont prêtes.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLoadingScreen } from '../../src/services/loadingScreen.js'
import { start } from '../../src/start.jsx'

const file = (path) => readFileSync(resolve(import.meta.dirname, '../..', path), 'utf8')
const loadingScreen = () => document.getElementById('loading-screen')

let root
beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  document.body.innerHTML = new DOMParser().parseFromString(
    file('index.html'),
    'text/html',
  ).body.innerHTML
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('start', () => {
  it('shows the game, and keeps it covered until everything in the window is there', async () => {
    // jsdom ne charge aucun fichier : le test décide quand ils arrivent.
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    vi.spyOn(HTMLImageElement.prototype, 'getClientRects').mockReturnValue([{}])
    const backgrounds = []
    vi.stubGlobal(
      'Image',
      class extends EventTarget {
        constructor() {
          super()
          backgrounds.push(this)
        }
      },
    )
    const container = document.getElementById('root')
    await act(async () => {
      root = start(createLoadingScreen())
    })
    expect(container.querySelector('button')).not.toBeNull()
    expect(loadingScreen()).not.toBeNull()
    expect(backgrounds.map((image) => image.src)).toContain('assets/themes/minecraft.png')

    const images = [...container.querySelectorAll('img')]
    expect(images.length).toBeGreaterThan(0)
    await act(async () => images.forEach((image) => image.dispatchEvent(new Event('load'))))
    expect(loadingScreen()).not.toBeNull()
    expect(loadingScreen()).not.toHaveTextContent('100 %')

    await act(async () => backgrounds.forEach((image) => image.dispatchEvent(new Event('load'))))
    await vi.waitFor(() => expect(loadingScreen()).toBeNull())
    expect(container).not.toHaveAttribute('inert')
  })

  it('says it when the first drawing crashes', async () => {
    const reported = vi.fn()
    vi.stubGlobal('reportError', reported)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    // La lecture de la sauvegarde plante : App ne peut pas se dessiner.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('broken storage')
    })
    // Sans act : act garde les erreurs pour lui et React n'appelle plus onUncaughtError.
    globalThis.IS_REACT_ACT_ENVIRONMENT = false
    root = start(createLoadingScreen())
    await vi.waitFor(() => expect(loadingScreen().querySelector('[data-error]').hidden).toBe(false))
    expect(reported.mock.calls[0][0].message).toBe('broken storage')
  })
})

describe('main.jsx', () => {
  it('imports neither React nor the game before the loading screen is drawn', () => {
    const imports = (path) =>
      [...file(path).matchAll(/^import .*?'([^']+)'/gm)].map(([, name]) => name)
    expect(imports('src/main.jsx')).toEqual([
      './index.css',
      './services/loadingScreen.js',
      './services/startup.js',
    ])
    expect(imports('src/services/loadingScreen.js')).toEqual([])
    expect(imports('src/services/startup.js')).toEqual([])
  })
})

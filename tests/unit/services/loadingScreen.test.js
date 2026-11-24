import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLoadingScreen, LOADING_SCREEN_ID } from '../../../src/services/loadingScreen.js'

// Le vrai index.html : le test casse si l'écran et le code qui le pilote ne vont plus ensemble.
const html = readFileSync(resolve(import.meta.dirname, '../../../index.html'), 'utf8')
const page = () => new DOMParser().parseFromString(html, 'text/html')

let doc
let element
const percent = () => element.querySelector('[data-percent]').textContent
beforeEach(() => {
  doc = page()
  element = doc.getElementById(LOADING_SCREEN_ID)
})

describe('loading screen of index.html', () => {
  it('is there before any script, at 0 %, outside the root of React', () => {
    expect(element.getAttribute('role')).toBe('progressbar')
    expect(element.getAttribute('aria-valuenow')).toBe('0')
    expect(percent()).toBe('0 %')
    expect(doc.getElementById('root').childNodes).toHaveLength(0)
  })

  it('shows the percentage in the text, the bar and for screen readers', () => {
    createLoadingScreen(doc).setProgress(0.428)
    expect(percent()).toBe('42 %')
    expect(element.getAttribute('aria-valuenow')).toBe('42')
    expect(element.querySelector('[data-bar]').style.transform).toBe('scaleX(0.42)')
  })

  it('never goes back', () => {
    const screen = createLoadingScreen(doc)
    screen.setProgress(0.6)
    screen.setProgress(0.2)
    expect(percent()).toBe('60 %')
  })

  it('takes the label of the language of the game', () => {
    createLoadingScreen(doc).setLabel('Chargement du jeu')
    expect(element.getAttribute('aria-label')).toBe('Chargement du jeu')
  })

  it('disappears, and then ignores every call', () => {
    const screen = createLoadingScreen(doc)
    screen.hide()
    expect(doc.getElementById(LOADING_SCREEN_ID)).toBeNull()
    expect(() => {
      screen.setProgress(1)
      screen.setLabel('late')
      screen.fail()
      screen.hide()
    }).not.toThrow()
  })

  it('keeps the covered game out of reach until it opens', () => {
    const root = doc.getElementById('root')
    expect(root.hasAttribute('inert')).toBe(true)
    createLoadingScreen(doc).hide()
    expect(root.hasAttribute('inert')).toBe(false)
  })

  it('says that the game could not start, in both languages, instead of a still bar', () => {
    const screen = createLoadingScreen(doc)
    const error = element.querySelector('[data-error]')
    expect(error.hidden).toBe(true)
    screen.setProgress(0.4)
    screen.fail()
    expect(error.hidden).toBe(false)
    expect([...error.querySelectorAll('p')].map((p) => p.lang)).toEqual(['en', 'fr'])
    expect(element.textContent).not.toContain('%')
    expect(() => screen.setProgress(0.95)).not.toThrow()
    expect(() => screen.fail()).not.toThrow()
  })

  it('reads the current page by default', () => {
    document.body.innerHTML = element.outerHTML
    createLoadingScreen().hide()
    expect(document.body).toBeEmptyDOMElement()
  })
})

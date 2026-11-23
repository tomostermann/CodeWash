// Tests de caractérisation du carrousel de compétences et du toast d'achievement, à travers
// <App /> : ils figent le comportement AVANT d'extraire useCarousel et useAchievements.
// La carte centrale est la seule sans flou (`filter: none`) ; l'ordre des cartes vient de
// SKILL_DATA (reading, math, writing, cleaning, memory, patterns).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import * as sounds from '../../../src/utils/soundManager.js'

// Les sons passent maintenant par des callbacks (onStep, onUnlock) : on espionne ceux que
// le carrousel et le toast doivent jouer, le reste du module garde son vrai code.
vi.mock('../../../src/utils/soundManager.js', async (importOriginal) => ({
  ...(await importOriginal()),
  playActionCardLeft: vi.fn(),
  playActionCardRight: vi.fn(),
  playAchievement: vi.fn(),
}))

const TODAY = '2026-11-16'

// Les 7 emplacements du carrousel (offsets -3 à +3), dans l'ordre du DOM.
const slots = () => [...document.querySelectorAll('div.absolute.transition-all.duration-500')]
const centerSlot = () => slots().find((slot) => slot.style.filter === 'none')
const slotAt = (offset) => slots()[offset + 3]
const centerHas = (name) => centerSlot().textContent.includes(name)
const carousel = () => document.querySelector('[style*="cursor: grab"]')

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('carrousel', () => {
  it('au démarrage, Reading (Enchanting Table) est au centre, entourée de 7 emplacements', () => {
    render(<App />)
    expect(slots()).toHaveLength(7)
    expect(centerHas('Enchanting Table')).toBe(true)
  })

  it('un clic sur la carte de droite la met au centre (Math, Redstone)', () => {
    render(<App />)
    fireEvent.click(slotAt(1))
    expect(centerHas('Redstone')).toBe(true)
    expect(sounds.playActionCardRight).toHaveBeenCalledTimes(1)
    expect(sounds.playActionCardLeft).not.toHaveBeenCalled()
  })

  // 7 cartes depuis l'ajout du Trivia (23/11) : la boucle passe par Library avant Logic Building.
  it('un clic deux cartes à gauche tourne en boucle (Patterns, Logic Building)', () => {
    render(<App />)
    fireEvent.click(slotAt(-2))
    expect(centerHas('Logic Building')).toBe(true)
  })

  it('un clic sur la carte centrale ne bouge rien', () => {
    render(<App />)
    fireEvent.click(slotAt(0))
    expect(centerHas('Enchanting Table')).toBe(true)
  })

  it('glisser de 100 px vers la gauche avance d’une carte ; 99 px ne suffit pas', () => {
    render(<App />)
    fireEvent.mouseDown(carousel(), { clientX: 500 })
    fireEvent.mouseMove(carousel(), { clientX: 401 })
    expect(centerHas('Enchanting Table')).toBe(true)
    fireEvent.mouseMove(carousel(), { clientX: 400 })
    expect(centerHas('Redstone')).toBe(true)
  })

  it('glisser vers la droite recule d’une carte (Trivia, Library)', () => {
    render(<App />)
    fireEvent.mouseDown(carousel(), { clientX: 400 })
    fireEvent.mouseMove(carousel(), { clientX: 520 })
    expect(centerHas('Library')).toBe(true)
    expect(sounds.playActionCardLeft).toHaveBeenCalledTimes(1)
    expect(sounds.playActionCardRight).not.toHaveBeenCalled()
  })

  // Les deux flèches de côté (« parenthèses ») n'ont pas de nom accessible (DEBT-P-22) :
  // on les repère à leur classe left-0 / right-0.
  it('les flèches de côté avancent et reculent d’une carte', () => {
    render(<App />)
    fireEvent.click(document.querySelector('button.absolute.right-0'))
    expect(centerHas('Redstone')).toBe(true)
    fireEvent.click(document.querySelector('button.absolute.left-0'))
    fireEvent.click(document.querySelector('button.absolute.left-0'))
    expect(centerHas('Library')).toBe(true)
  })

  it('pendant un combat, ni clic ni glisser ne bougent le carrousel', () => {
    render(<App />)
    fireEvent.click(screen.getByText('Enchant!'))
    fireEvent.click(slotAt(1))
    fireEvent.mouseDown(document.querySelector('[style*="cursor: default"]'), { clientX: 500 })
    fireEvent.mouseMove(document.querySelector('[style*="cursor: default"]'), { clientX: 300 })
    // Le combat sort la carte centrale dans un portail : on le quitte (clic sur le fond)
    // pour relire le carrousel.
    fireEvent.click(document.querySelector('.fixed.inset-0.z-50'))
    expect(centerHas('Enchanting Table')).toBe(true)
  })
})

describe('toast d’achievement', () => {
  // Le premier thème choisi débloque « Fashion Forward » (themeChanges >= 1) : l'app vérifie
  // les achievements 100 ms après, affiche le toast, et le retire au bout de 6 s.
  // Le tiroir des achievements, toujours rendu, affiche aussi le nom : on cible le toast.
  const toast = () => document.querySelector('.animate-achievement-toast')

  const firstOtherTheme = () => {
    const title = screen.getByText('Theme Select')
    return [...title.parentElement.querySelectorAll('button')].find((b) => !b.disabled)
  }

  it('changer de thème affiche « Fashion Forward » après 100 ms, puis le retire après 6 s', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'] })
    vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
    render(<App />)
    fireEvent.click(firstOtherTheme())
    expect(toast()).toBeNull()
    act(() => vi.advanceTimersByTime(100))
    expect(toast()).toHaveTextContent('Fashion Forward')
    expect(sounds.playAchievement).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(6000))
    expect(toast()).toBeNull()
  })
})

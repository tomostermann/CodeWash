// Tests de caractérisation des actions sur un profil, à travers <App /> : renommage depuis
// la carte de profil, remise à zéro par la « Danger Zone » des réglages. Comme pour
// persistence.test.jsx, la logique vit dans App.jsx (handleRenameProfile, handleReset) :
// on clique dans l'interface et on lit ce que l'application écrit dans localStorage.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'

const TODAY = '2026-11-16'

const readJson = (key) => JSON.parse(localStorage.getItem(key))
const save = (profileId) => readJson(`heroSkills_v23_p${profileId}`)

// Le crayon et la coche sont des icônes lucide sans nom accessible (DEBT-P-22) :
// on les retrouve par leur classe CSS.
const clickPencil = (container) => fireEvent.click(container.querySelector('svg.lucide-pencil'))
const clickCheck = (container) =>
  fireEvent.click(container.querySelector('svg.lucide-check').closest('button'))

const rename = (container, newName) => {
  clickPencil(container)
  fireEvent.change(screen.getByDisplayValue(/^Player 1$/), { target: { value: newName } })
  clickCheck(container)
}

beforeEach(() => {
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

describe('renommage du profil courant', () => {
  it('le crayon n’existe que sur la carte du profil courant', () => {
    const { container } = render(<App />)
    expect(container.querySelectorAll('svg.lucide-pencil')).toHaveLength(1)
  })

  it('enregistre le nouveau nom tel quel et l’affiche', () => {
    const { container } = render(<App />)
    rename(container, 'Lina')
    expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Lina', 2: 'Player 2', 3: 'Player 3' })
    expect(screen.getByText('Lina,')).toBeInTheDocument()
  })

  it('aucune validation : un nom vide ou fait d’espaces est accepté', () => {
    const { container } = render(<App />)
    rename(container, '   ')
    expect(readJson('heroProfileNames_v1')[1]).toBe('   ')
  })

  it('aucune limite de longueur', () => {
    const { container } = render(<App />)
    const longName = 'A'.repeat(200)
    rename(container, longName)
    expect(readJson('heroProfileNames_v1')[1]).toBe(longName)
  })

  it('le nom garde sa casse : la majuscule n’est qu’un effet CSS (uppercase)', () => {
    const { container } = render(<App />)
    rename(container, 'lina')
    expect(readJson('heroProfileNames_v1')[1]).toBe('lina')
  })
})

describe('remise à zéro du profil (Danger Zone)', () => {
  // handleReset finit par window.location.reload(), que jsdom n'implémente pas.
  // On remplace location par une copie dont reload est un espion.
  let reload
  beforeEach(() => {
    reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
  })
  afterEach(() => vi.unstubAllGlobals())

  const openResetAndType = (word) => {
    fireEvent.click(screen.getByText('DELETE PROFILE PROGRESS'))
    fireEvent.change(screen.getByText('Delete Progress?').closest('div').querySelector('input'), {
      target: { value: word },
    })
  }

  const confirm = () => fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

  // Deux profils avec de la progression, des noms, le contrôle parental et une bordure.
  const seed = ({ current = 1 } = {}) => {
    localStorage.setItem('currentProfile_v1', String(current))
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({ skills: { reading: { level: 30 } }, theme: 'spy', stats: {} }),
    )
    localStorage.setItem(
      'heroSkills_v23_p2',
      JSON.stringify({ skills: { math: { level: 12 } }, theme: 'kpop', stats: {} }),
    )
    localStorage.setItem('heroSkills_v23', JSON.stringify({ skills: { reading: { level: 30 } } }))
    localStorage.setItem(
      'heroProfileNames_v1',
      JSON.stringify({ 1: 'Lina', 2: 'Noé', 3: 'Player 3' }),
    )
    localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: true, 2: true, 3: false }))
    localStorage.setItem(`borderEffect_p${current}`, 'rainbow')
    localStorage.setItem(`borderColor_p${current}`, '#00FF00')
  }

  it('le bouton Delete reste désactivé tant que le mot n’est pas DELETE', () => {
    seed()
    render(<App />)
    openResetAndType('DELET')
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
    confirm()
    expect(reload).not.toHaveBeenCalled()
    expect(save(1).skills.reading.level).toBe(30)
  })

  it('Cancel ferme la fenêtre sans rien effacer', () => {
    seed()
    render(<App />)
    openResetAndType('DELETE')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('Delete Progress?')).toBeNull()
    expect(reload).not.toHaveBeenCalled()
    expect(save(1).skills.reading.level).toBe(30)
  })

  it('profil 1 : efface sa sauvegarde et l’ancienne clé, remet nom et parent par défaut, recharge', () => {
    seed()
    render(<App />)
    openResetAndType('delete') // la saisie est passée en majuscules
    confirm()
    expect(reload).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('heroSkills_v23_p1')).toBeNull()
    expect(localStorage.getItem('heroSkills_v23')).toBeNull()
    expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Player 1', 2: 'Noé', 3: 'Player 3' })
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: false, 2: true, 3: false })
    expect(save(2).skills.math.level).toBe(12) // les autres profils sont intacts
  })

  it('profil 2 : n’efface que sa sauvegarde et garde l’ancienne clé sans profil', () => {
    seed({ current: 2 })
    render(<App />)
    openResetAndType('DELETE')
    confirm()
    expect(localStorage.getItem('heroSkills_v23_p2')).toBeNull()
    expect(localStorage.getItem('heroSkills_v23')).not.toBeNull()
    expect(save(1).skills.reading.level).toBe(30)
    expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Lina', 2: 'Player 2', 3: 'Player 3' })
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false })
  })

  // Comportement à discuter (DEBT-P-24) : « delete all progress » garde la bordure choisie.
  // Après le rechargement, le profil repart du niveau 1 mais porte toujours la bordure
  // arc-en-ciel, que ses badges ne débloquent plus.
  it('garde les cosmétiques du profil : borderEffect et borderColor survivent au reset', () => {
    seed()
    render(<App />)
    openResetAndType('DELETE')
    confirm()
    expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow')
    expect(localStorage.getItem('borderColor_p1')).toBe('#00FF00')

    // Simule le rechargement : on démonte et on rend une nouvelle App.
    cleanup()
    render(<App />)
    expect(save(1).skills.reading.level).toBe(1)
    expect(save(1).theme).toBe('minecraft')
    expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow')
  })
})

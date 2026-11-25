// Tests de caractérisation de la progression, à travers <App /> : un coup réussi sur la
// compétence Reading (bouton « Skip / Manual Success », le micro n'existe pas sous jsdom),
// puis lecture de la sauvegarde. Toute la règle vit dans handleSuccessHit (App.jsx) :
// XP par coup, montée de niveau, badge et difficulté au passage d'un boss, stats de combat.
// Les formules elles-mêmes (gameUtils.js) sont dans la zone Jeu : on n'importe que
// calculateXPToLevel pour placer le joueur juste sous le seuil, les valeurs attendues sont
// celles observées le 18/11 (golden master).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import { calculateXPToLevel } from '../../../src/utils/gameUtils.js'

const TODAY = '2026-11-16'

const save = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'))

const seedReading = (reading) =>
  localStorage.setItem(
    'heroSkills_v23_p1',
    JSON.stringify({ skills: { reading }, theme: 'minecraft', stats: {} }),
  )

// Lance le combat de Reading (carte centrale au démarrage) et réussit un coup.
const hitReading = () => {
  fireEvent.click(screen.getByText('Enchant!'))
  fireEvent.click(screen.getByText('Skip / Manual Success'))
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

describe('un coup réussi (difficulté 1 : 12 dégâts, mob à 60 PV, 114 XP au niveau 5)', () => {
  it('coup non mortel : retire 12 PV et donne un cinquième de la récompense, arrondi (22 XP)', () => {
    seedReading({ level: 5, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({ level: 5, xp: 22, mobHealth: 48 })
    expect(save().stats.totalMobsDefeated).toBe(0)
  })

  it('coup fatal : donne le reste de la récompense (114 − 4 × 22 = 26), un mob neuf, les stats', () => {
    seedReading({ level: 5, xp: 0, difficulty: 1, mobHealth: 12, mobMaxHealth: 60 })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({
      level: 5,
      xp: 26,
      mobHealth: 60,
      mobMaxHealth: 60,
    })
    expect(save().stats).toMatchObject({
      totalMobsDefeated: 1,
      uniqueMobsDefeated: ['Blaze'],
      battlesThisSession: 1,
    })
  })
})

describe('montée de niveau', () => {
  it('passe le seuil : +1 niveau, l’XP en trop est gardée (modulo le seuil)', () => {
    seedReading({
      level: 5,
      xp: calculateXPToLevel(1, 5) - 1, // 113
      difficulty: 1,
      mobHealth: 12,
      mobMaxHealth: 60,
    })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({
      level: 6,
      xp: 25,
      difficulty: 1,
      earnedBadges: [],
    })
    expect(screen.queryByText(/REACHED/)).toBeNull() // pas de toast pour un niveau ordinaire
  })

  it('arriver au niveau 20 (boss) ne donne ni badge ni difficulté', () => {
    seedReading({
      level: 19,
      xp: calculateXPToLevel(1, 19) - 1,
      difficulty: 1,
      mobHealth: 12,
      mobMaxHealth: 60,
    })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({ level: 20, difficulty: 1, earnedBadges: [] })
  })

  it('vaincre le boss du niveau 20 : niveau 21, difficulté 2, badge 1, mob à 180 PV, stats boss', () => {
    seedReading({
      level: 20,
      xp: calculateXPToLevel(1, 20) - 1,
      difficulty: 1,
      mobHealth: 12,
      mobMaxHealth: 60,
    })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({
      level: 21,
      xp: 39,
      difficulty: 2,
      earnedBadges: [1],
      mobHealth: 180,
      mobMaxHealth: 180,
    })
    expect(save().stats).toMatchObject({
      totalBossesDefeated: 1,
      uniqueBossesDefeated: ['Ender Dragon'],
      totalMobsDefeated: 0,
    })
    // DEBT-P-27 : le toast annonce le niveau du boss vaincu (20), pas le niveau atteint (21).
    expect(screen.getByText('LEVEL 20 REACHED!')).toBeInTheDocument()
    expect(screen.getByText('New Rank!')).toBeInTheDocument()
  })

  it('niveau perdu à la mort : le prochain mob vaincu rend le niveau et efface la récupération', () => {
    seedReading({
      level: 5,
      xp: 0,
      difficulty: 1,
      mobHealth: 12,
      mobMaxHealth: 60,
      lostLevel: true,
      recoveryDifficulty: 1,
    })
    render(<App />)
    hitReading()
    expect(save().skills.reading).toMatchObject({
      level: 6,
      lostLevel: false,
      recoveryDifficulty: null,
    })
    expect(screen.getByText(/level restored/i)).toBeInTheDocument()
  })
})

describe('déblocage des difficultés (sélecteur au-dessus de la carte)', () => {
  // Le sélecteur n'a que des icônes lucide sans nom accessible (DEBT-P-22).
  const plusButtons = (container) =>
    [...container.querySelectorAll('svg.lucide-plus')].map((svg) => svg.closest('button'))

  it('niveau 19 : aucun sélecteur (seule la difficulté 1 est débloquée)', () => {
    seedReading({ level: 19 })
    const { container } = render(<App />)
    expect(plusButtons(container)).toHaveLength(0)
  })

  it('niveau 45 : difficulté plafonnée à 3 (floor(45 / 20) + 1), le choix est sauvegardé', () => {
    seedReading({ level: 45, difficulty: 1 })
    const { container } = render(<App />)
    const [plus] = plusButtons(container)
    for (let i = 0; i < 5; i++) fireEvent.click(plus)
    expect(save().skills.reading.difficulty).toBe(3)
  })

  // À discuter (DEBT-P-25) : la règle du sélecteur (floor(level / 20) + 1) débloque la
  // difficulté 2 dès le niveau 20, avant d'avoir vaincu le boss. getExpectedDifficulty
  // (gameUtils.js) utilise floor((level − 1) / 20) + 1 et attend encore 1 à ce niveau.
  it('niveau 20 : la difficulté 2 est déjà débloquée, avant le boss', () => {
    seedReading({ level: 20, difficulty: 1 })
    const { container } = render(<App />)
    const [plus] = plusButtons(container)
    fireEvent.click(plus)
    fireEvent.click(plus)
    expect(save().skills.reading.difficulty).toBe(2)
  })

  it('le profil courant n’affiche un sélecteur que pour les compétences au niveau 20 ou plus', () => {
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({
        skills: { reading: { level: 40 }, math: { level: 60 } },
        theme: 'minecraft',
      }),
    )
    const { container } = render(<App />)
    expect(plusButtons(container)).toHaveLength(2)
  })
})

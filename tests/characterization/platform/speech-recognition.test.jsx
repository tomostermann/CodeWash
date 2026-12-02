// Tests de caractérisation du micro (défi Reading), à travers <App /> : jsdom n'a pas de
// reconnaissance vocale, on pose donc un faux `webkitSpeechRecognition` sur globalThis et
// on pilote ses événements (onstart, onresult, onerror, onend) à la main. Ces tests figent
// le comportement d'App.jsx AVANT de le brancher sur l'adapter speech (src/services/speech.js).
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import { getReadingWord } from '../../../src/utils/gameUtils.js'

const TODAY = '2026-11-16'

const save = () => JSON.parse(localStorage.getItem('heroSkills_v23_p1'))

// Faux micro : garde chaque instance créée pour que le test déclenche ses événements.
let instances = []
class FakeRecognition {
  constructor() {
    this.start = vi.fn()
    this.stop = vi.fn()
    instances.push(this)
  }
}
const last = () => instances.at(-1)
const say = (text) => act(() => last().onresult({ results: [[{ transcript: text }]] }))

const startReadingBattle = () => fireEvent.click(screen.getByText('Enchant!'))

beforeEach(() => {
  localStorage.clear()
  instances = []
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
  vi.spyOn(Math, 'random').mockReturnValue(0)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
  // Le mot attendu : même tirage que l'app (hasard figé à 0, difficulté 1).
  localStorage.setItem(
    'heroSkills_v23_p1',
    JSON.stringify({
      skills: { reading: { level: 5, xp: 0, difficulty: 1, mobHealth: 60, mobMaxHealth: 60 } },
      theme: 'minecraft',
      stats: {},
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('démarrage du combat Reading', () => {
  it('crée une reconnaissance en-US continue et la démarre', () => {
    render(<App />)
    startReadingBattle()
    expect(instances).toHaveLength(1)
    expect(last()).toMatchObject({ lang: 'en-US', continuous: true })
    expect(last().start).toHaveBeenCalledTimes(1)
  })

  it('affiche « Listening... » quand le micro démarre', () => {
    render(<App />)
    startReadingBattle()
    act(() => last().onstart())
    expect(screen.getByText('Listening...')).toBeInTheDocument()
  })

  it('sans API vocale, ne crée rien et le combat se lance quand même', () => {
    vi.stubGlobal('webkitSpeechRecognition', undefined)
    render(<App />)
    startReadingBattle()
    expect(instances).toHaveLength(0)
    expect(screen.getByText('Skip / Manual Success')).toBeInTheDocument()
  })
})

describe('résultat de la reconnaissance', () => {
  it('le bon mot (minuscules, ponctuation) compte comme un coup réussi : 12 dégâts, 22 XP', () => {
    const answer = getReadingWord(1)
    render(<App />)
    startReadingBattle()
    say(`${answer.toLowerCase()}.`)
    expect(save().skills.reading).toMatchObject({ xp: 22, mobHealth: 48 })
  })

  it('affiche le texte reconnu, normalisé en majuscules', () => {
    render(<App />)
    startReadingBattle()
    say('zzz top!')
    expect(screen.getByText('ZZZ TOP')).toBeInTheDocument()
  })

  it('un mauvais mot ne donne ni XP ni dégâts', () => {
    render(<App />)
    startReadingBattle()
    say('zzzzzz')
    expect(save().skills.reading).toMatchObject({ xp: 0, mobHealth: 60 })
  })
})

describe('console', () => {
  it('n’écrit jamais ce que l’enfant dit, ni le déroulé du combat (DEBT-P-15)', () => {
    const written = ['log', 'info', 'warn', 'error'].map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    )
    render(<App />)
    startReadingBattle()
    say('zzz top')
    say(getReadingWord(1))
    expect(written.flatMap((spy) => spy.mock.calls)).toEqual([])
  })

  it('une vraie erreur est écrite une seule fois, un silence jamais', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    startReadingBattle()
    act(() => last().onerror({ error: 'no-speech' }))
    expect(error).not.toHaveBeenCalled()
    act(() => last().onerror({ error: 'not-allowed' }))
    expect(error.mock.calls).toEqual([
      ['[Speech Recognition] Error:', 'not-allowed', expect.anything()],
    ])
  })
})

describe('erreurs et arrêt', () => {
  it('permission refusée : affiche « Mic permission denied »', () => {
    render(<App />)
    startReadingBattle()
    act(() => last().onerror({ error: 'not-allowed' }))
    expect(screen.getByText('Mic permission denied')).toBeInTheDocument()
    // Ce message n'est pas un mot lu : pas de rouge « mauvaise réponse ».
    expect(screen.getByText('Mic permission denied')).not.toHaveClass('text-red-400')
  })

  // Relu le 20/11 : le redémarrage automatique de onend lit `battlingSkillId` dans la
  // closure du moment où le micro a démarré, c'est-à-dire null au lancement du combat.
  // Résultat ACTUEL, identique avant et après l'adapter : le micro ne redémarre jamais seul.
  it('quand la reconnaissance s’arrête seule, elle ne redémarre pas (comportement actuel)', async () => {
    render(<App />)
    startReadingBattle()
    act(() => last().onend())
    await act(() => new Promise((resolve) => setTimeout(resolve, 150)))
    expect(instances).toHaveLength(1)
  })

  it('quitter le combat arrête la reconnaissance', () => {
    render(<App />)
    startReadingBattle()
    const recognition = last()
    // Un clic sur le fond du combat (hors de la carte) appelle onEndBattle.
    fireEvent.click(document.querySelector('.fixed.inset-0.z-50'))
    expect(recognition.stop).toHaveBeenCalled()
  })
})

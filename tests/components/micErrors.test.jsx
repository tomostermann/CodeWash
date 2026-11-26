// Le micro en panne, à travers <App /> (DEBT-G-03) : la carte le dit, n'écoute plus, ne
// redémarre pas en boucle, et le bouton du micro permet de réessayer.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'

let instances = []
let startThrows = false
class FakeRecognition {
  constructor() {
    this.start = vi.fn(() => {
      if (startThrows) throw new Error('déjà démarré')
    })
    this.stop = vi.fn()
    instances.push(this)
  }
}
const last = () => instances.at(-1)
// Comme le vrai navigateur : une erreur est suivie de la fin de l'écoute.
const fail = (error) => {
  act(() => last().onerror({ error }))
  act(() => last().onend())
}
const micButton = () => screen.getByText('Tap to Speak').closest('button')

beforeEach(() => {
  localStorage.clear()
  instances = []
  startThrows = false
  vi.useFakeTimers()
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<App />)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const startReading = () => {
  fireEvent.click(screen.getByText('Enchant!'))
  if (last()?.onstart && !startThrows) act(() => last().onstart())
}

describe('erreur du micro pendant un combat de lecture', () => {
  it.each([
    ['network', 'Mic not available'],
    ['audio-capture', 'Mic not available'],
    ['language-not-supported', 'Mic not available'],
    ['not-allowed', 'Mic permission denied'],
    ['service-not-allowed', 'Mic permission denied'],
  ])('%s : affiche « %s », plus « Listening... »', (code, message) => {
    startReading()
    fail(code)
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(screen.queryByText('Listening...')).toBeNull()
    expect(screen.getByText(message)).not.toHaveClass('text-red-400')
  })

  it('démarrage impossible : le dit', () => {
    startThrows = true
    startReading()
    expect(screen.getByText('Mic not available')).toBeInTheDocument()
  })

  it.each(['network', 'not-allowed'])('%s : le bouton du micro réessaie', (code) => {
    startReading()
    fail(code)
    fireEvent.click(micButton())
    expect(instances).toHaveLength(2)
    act(() => last().onstart())
    expect(screen.getByText('Listening...')).toBeInTheDocument()
  })

  it('démarrage impossible : le bouton réessaie', () => {
    startThrows = true
    startReading()
    startThrows = false
    fireEvent.click(micButton())
    expect(instances).toHaveLength(2)
  })

  it('une fin tardive de l’écoute en panne ne coupe pas la suivante', () => {
    startReading()
    const broken = last()
    act(() => broken.onerror({ error: 'network' }))
    fireEvent.click(micButton())
    act(() => last().onstart())
    act(() => broken.onend())
    expect(screen.getByText('Listening...')).toBeInTheDocument()
    expect(screen.queryByText('Tap to Speak')).toBeNull()
  })

  it('micro coupé puis relancé : une erreur ne le fait pas redémarrer en boucle', () => {
    startReading()
    const card = screen.getByText('Listening...').parentElement.parentElement
    fireEvent.click(card.querySelector('svg[class*="mic"]').closest('button')) // coupe
    fireEvent.click(micButton()) // relance
    expect(instances).toHaveLength(2)
    act(() => last().onstart())
    for (let i = 0; i < 4; i++) {
      fail('network')
      act(() => vi.advanceTimersByTime(1000))
    }
    expect(instances).toHaveLength(2)
    expect(screen.getByText('Mic not available')).toBeInTheDocument()
  })

  it('« Skip / Manual Success » reste possible', () => {
    startReading()
    fail('network')
    fireEvent.click(screen.getByText('Skip / Manual Success'))
    act(() => vi.advanceTimersByTime(1000))
    const { reading } = JSON.parse(localStorage.getItem('heroSkills_v23_p1')).skills
    expect(reading.xp).toBeGreaterThan(0)
  })

  it.each(['no-speech', 'aborted'])('%s : n’affiche pas de panne', (code) => {
    startReading()
    act(() => last().onerror({ error: code }))
    expect(screen.getByText('Listening...')).toBeInTheDocument()
    expect(screen.queryByText('Mic not available')).toBeNull()
  })
})

// Une seule écoute compte : celle du moment. Une ancienne, arrêtée ou en panne, peut encore
// envoyer une erreur ou sa fin. Le micro ne doit jamais rester ouvert hors du combat.
describe('erreur ou fin tardive d’une ancienne écoute', () => {
  const stopButton = () => document.querySelector('button svg[class*="mic"]').closest('button')
  const leaveBattle = () => fireEvent.click(document.querySelector('.fixed.inset-0.z-50'))
  const settle = () => act(() => vi.advanceTimersByTime(1000))

  it('erreur tardive de l’ancienne : la nouvelle écoute toujours, et on peut la couper', () => {
    startReading()
    const first = last()
    fireEvent.click(stopButton())
    fireEvent.click(micButton())
    act(() => last().onstart())
    act(() => first.onerror({ error: 'network' }))
    expect(screen.getByText('Listening...')).toBeInTheDocument()
    expect(screen.queryByText('Tap to Speak')).toBeNull()
    const second = last()
    leaveBattle()
    expect(second.stop).toHaveBeenCalled()
    expect(instances).toHaveLength(2)
  })

  it('panne, nouvel essai, fin du combat : plus aucune écoute', () => {
    startReading()
    fail('network')
    fireEvent.click(micButton())
    act(() => last().onstart())
    leaveBattle()
    act(() => last().onend())
    settle()
    expect(instances).toHaveLength(2)
    expect(last().stop).toHaveBeenCalled()
  })

  it('micro coupé par le bouton : ne repart pas seul', () => {
    startReading()
    fireEvent.click(stopButton())
    fireEvent.click(micButton())
    act(() => last().onstart())
    fireEvent.click(stopButton())
    act(() => last().onend())
    settle()
    expect(instances).toHaveLength(2)
    expect(screen.getByText('Tap to Speak')).toBeInTheDocument()
  })

  it('fin de l’écoute puis départ du combat dans la foulée : ne repart pas', () => {
    startReading()
    fireEvent.click(stopButton())
    fireEvent.click(micButton())
    act(() => last().onstart())
    act(() => last().onend()) // redémarrage prévu 100 ms plus tard
    leaveBattle()
    settle()
    expect(instances).toHaveLength(2)
  })

  it('erreur après la fin du combat : pas de faux message au combat suivant', () => {
    startReading()
    const first = last()
    leaveBattle()
    act(() => first.onerror({ error: 'network' }))
    settle()
    fireEvent.click(screen.getByText('Enchant!'))
    expect(screen.queryByText('Mic not available')).toBeNull()
    expect(instances).toHaveLength(2)
  })

  const sayWrongWords = (count) => {
    for (let i = 0; i < count; i++)
      act(() => last().onresult({ results: [[{ transcript: `zzzz${i}` }]] }))
  }

  it('mort du joueur : le micro est coupé et ne repart pas', () => {
    startReading()
    fail('network')
    fireEvent.click(micButton())
    act(() => last().onstart())
    sayWrongWords(10)
    expect(last().stop).toHaveBeenCalled()
    act(() => last().onend())
    act(() => vi.advanceTimersByTime(5000))
    expect(instances).toHaveLength(2)
  })

  it('mort du joueur : le combat suivant écoute de nouveau', () => {
    startReading()
    sayWrongWords(10)
    act(() => vi.advanceTimersByTime(5000))
    fireEvent.click(screen.getByText('Enchant!'))
    expect(instances).toHaveLength(2)
  })

  it('début tardif d’une ancienne écoute : le micro coupé reste coupé', () => {
    startReading()
    const first = last()
    fireEvent.click(stopButton())
    act(() => first.onstart())
    expect(screen.queryByText('Listening...')).toBeNull()
  })
})

// Fin normale de l'écoute : un silence, ou un autre onglet qui prend le micro (aborted).
// Le micro ne redémarre jamais seul : la carte le dit et l'enfant touche le bouton.
describe('fin normale de l’écoute', () => {
  const stopButton = () => document.querySelector('button svg[class*="mic"]').closest('button')
  const settle = () => act(() => vi.advanceTimersByTime(1000))

  it('après un silence : « Mic Off », et le bouton relance', () => {
    startReading()
    act(() => last().onend())
    settle()
    expect(screen.getByText('Mic Off')).toBeInTheDocument()
    expect(screen.queryByText('Listening...')).toBeNull()
    fireEvent.click(micButton())
    expect(instances).toHaveLength(2)
  })

  it('micro relancé à la main puis silence : ne repart pas seul', () => {
    startReading()
    fireEvent.click(stopButton())
    fireEvent.click(micButton())
    act(() => last().onstart())
    act(() => last().onend())
    settle()
    expect(instances).toHaveLength(2)
    expect(screen.getByText('Mic Off')).toBeInTheDocument()
  })

  it('micro pris par un autre onglet (aborted) : « Mic Off », le bouton relance', () => {
    startReading()
    act(() => last().onerror({ error: 'aborted' }))
    act(() => last().onend())
    expect(screen.getByText('Mic Off')).toBeInTheDocument()
    fireEvent.click(micButton())
    expect(instances).toHaveLength(2)
  })
})

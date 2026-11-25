// Panneaux des mini-jeux, testés seuls (sans SkillCard) : les cas que les tests de
// caractérisation de SkillCard.minigames.test.jsx ne passent pas, et la création des défis.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GAMES } from '../../src/games/registry.js'
import { getTempoDelays, MIN_TEMPO_DELAY } from '../../src/games/patterns/tempo.js'
import { dealCards } from '../../src/games/memory/deck.js'
import { createSequenceRandom } from '../../src/services/random.js'
import MathPanel from '../../src/games/math/MathPanel.jsx'
import WritingPanel from '../../src/games/writing/WritingPanel.jsx'
import ReadingPanel from '../../src/games/reading/ReadingPanel.jsx'
import CleaningPanel from '../../src/games/cleaning/CleaningPanel.jsx'
import MemoryPanel from '../../src/games/memory/MemoryPanel.jsx'
import PatternsPanel from '../../src/games/patterns/PatternsPanel.jsx'

// Le vrai contrôle parental pose une question ; ici deux boutons suffisent.
vi.mock('../../src/components/ui/ParentalVerificationModal', () => ({
  default: ({ isOpen, onClose, onVerified }) =>
    isOpen ? (
      <div>
        <button onClick={onVerified}>parent ok</button>
        <button onClick={onClose}>parent close</button>
      </div>
    ) : null,
}))

const advance = (ms) => act(() => vi.advanceTimersByTime(ms))
const typeIn = (container, value) =>
  fireEvent.change(container.querySelector('input'), { target: { value } })

beforeEach(() => vi.useFakeTimers())

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('création des défis', () => {
  it('chaque jeu crée un défi de son type', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(GAMES.cleaning.createChallenge(1)).toEqual({
      type: 'manual',
      question: 'Task Complete?',
      answer: 'yes',
    })
    expect(GAMES.memory.createChallenge(1)).toMatchObject({ type: 'memory', answer: 'WIN' })
    expect(GAMES.patterns.createChallenge(1)).toMatchObject({ type: 'patterns', answer: 'WIN' })
    const reading = GAMES.reading.createChallenge(1)
    expect(reading.answer).toBe(reading.question)
    const writing = GAMES.writing.createChallenge(1)
    expect(writing).toMatchObject({ type: 'writing', question: 'Spell it!' })
    expect(writing.answer).toBe(writing.displayName.toUpperCase())
    expect(writing.images).toHaveLength(1)
    expect(GAMES.math.createChallenge(1).type).toBe('math')
  })
})

describe('tempo du Simon', () => {
  it('difficulté 7 : vitesse maximale dès la première manche', () => {
    expect(getTempoDelays(0, 7)).toEqual({ onDelay: MIN_TEMPO_DELAY, offDelay: 100 })
  })
})

describe('mémoire', () => {
  it('distribue les paires avec le hasard donné', () => {
    const cards = dealCards(2, createSequenceRandom([0.5]))
    expect(cards).toHaveLength(4)
    expect(cards[0].color).toBe(cards[2].color)
  })

  it('sans difficulté connue, joue en difficulté 1 (3 paires)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const { container } = render(<MemoryPanel onAnswer={vi.fn()} difficulty={99} />)
    expect(container.querySelectorAll('.aspect-\\[2\\/3\\]')).toHaveLength(6)
  })
})

describe('Simon', () => {
  it('sans difficulté connue, joue avec 2 axolotls', () => {
    render(<PatternsPanel onAnswer={vi.fn()} difficulty={99} />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
  })

  it('bon clic au milieu de la séquence : on attend la suite, sans victoire', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5) // toujours Cyan
    const onAnswer = vi.fn()
    render(<PatternsPanel onAnswer={onAnswer} difficulty={1} />)
    const cyan = () => screen.getByText('Cyan', { selector: 'span' }).parentElement
    advance(500 + 800 + 280)
    fireEvent.click(cyan()) // manche 1 gagnée
    advance(300 + 500 + 500 + 2 * (800 + 280))
    fireEvent.click(cyan()) // 1re note sur 2
    expect(screen.getByText('Your turn!')).toBeInTheDocument()
    advance(300)
    expect(onAnswer).toHaveBeenCalledTimes(1)
    fireEvent.click(cyan()) // 2e note : manche 2 gagnée
    advance(300)
    expect(onAnswer).toHaveBeenLastCalledWith('WIN', 3)
  })

  it('difficulté 7 : une manche gagnée tire une séquence toute neuve, plus longue', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const onAnswer = vi.fn()
    render(<PatternsPanel onAnswer={onAnswer} difficulty={7} />)
    advance(500 + 200 + 100)
    fireEvent.click(screen.getByText('Pink', { selector: 'span' }).parentElement)
    advance(300)
    expect(onAnswer).toHaveBeenCalledWith('WIN', 2)
  })
})

describe('maths', () => {
  it('après une erreur, le champ est vidé et reprend le focus', () => {
    const onAnswer = vi.fn()
    const { container } = render(
      <MathPanel challenge={{ question: '5 + 7 = ?', answer: 12 }} onAnswer={onAnswer} />,
    )
    typeIn(container, '13')
    expect(onAnswer).toHaveBeenCalledWith('WRONG')
    advance(500) // le champ se débloque…
    advance(10) // …puis reprend le focus
    expect(container.querySelector('input')).toHaveValue('')
    expect(container.querySelector('input')).toHaveFocus()
  })
})

describe('écriture', () => {
  it('mot long : cases étroites, et un mot faux ne compte pas comme un raté', () => {
    const onAnswer = vi.fn()
    const { container } = render(
      <WritingPanel
        challenge={{ answer: 'IRON SWORD', images: ['a.png', 'b.png'] }}
        onAnswer={onAnswer}
      />,
    )
    expect(container.querySelectorAll('.w-7')).toHaveLength(10) // 9 lettres + 1 espace
    expect(screen.getByText('+')).toBeInTheDocument()
    typeIn(container, 'ironswore')
    expect(onAnswer).not.toHaveBeenCalled()
    advance(500)
    expect(container.querySelector('input')).toHaveValue('')
  })

  it('mot court avec un espace : cases larges, espace large', () => {
    const { container } = render(
      <WritingPanel challenge={{ answer: 'ICE AX' }} onAnswer={vi.fn()} />,
    )
    expect(container.querySelectorAll('.w-10')).toHaveLength(6) // 5 lettres + 1 espace
    typeIn(container, 'ice') // mot pas fini : rien ne se passe
    expect(container.querySelector('input')).toHaveValue('ICE')
  })

  it('sans défi, n’affiche ni case ni image', () => {
    const { container } = render(<WritingPanel challenge={null} onAnswer={vi.fn()} />)
    expect(container.querySelectorAll('.border-b-4')).toHaveLength(0)
    expect(container.querySelectorAll('img')).toHaveLength(0)
  })
})

describe('lecture', () => {
  it('sans texte entendu : « Mic Off », ou « Listening... » et micro rouge pendant l’écoute', () => {
    const { rerender, container } = render(<ReadingPanel challenge={null} onAnswer={vi.fn()} />)
    expect(screen.getByText('Mic Off')).toBeInTheDocument()
    rerender(<ReadingPanel challenge={null} onAnswer={vi.fn()} speech={{ isListening: true }} />)
    expect(screen.getByText('Listening...')).toBeInTheDocument()
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
  })

  it.each([
    ['denied', 'Mic permission denied'],
    ['unavailable', 'Mic not available'],
    ['off', 'Mic Off'],
    ['listening', 'Listening...'],
  ])('état du micro « %s » : affiché, jamais pris pour un mauvais mot', (micStatus, text) => {
    const challenge = { question: 'SEE', answer: 'SEE' }
    const { container } = render(
      <ReadingPanel
        challenge={challenge}
        onAnswer={vi.fn()}
        speech={{ spokenText: '', micStatus }}
      />,
    )
    expect(screen.getByText(text)).not.toHaveClass('text-red-400')
    expect(container.querySelector('.text-red-400')).toBeNull()
  })
})

describe('rangement', () => {
  const challenge = { question: 'Task Complete?', answer: 'yes' }

  it('« Complete! » demande un parent, qui valide la tâche', () => {
    const onAnswer = vi.fn()
    render(<CleaningPanel challenge={challenge} onAnswer={onAnswer} />)
    expect(screen.getByText('Task Complete?')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Complete!'))
    fireEvent.click(screen.getByText('parent ok'))
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith('yes')
    expect(screen.queryByText('parent ok')).toBeNull()
  })

  it('fermer le contrôle parental ne valide rien', () => {
    const onAnswer = vi.fn()
    render(<CleaningPanel challenge={challenge} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByText('Complete!'))
    fireEvent.click(screen.getByText('parent close'))
    expect(onAnswer).not.toHaveBeenCalled()
    expect(screen.queryByText('parent ok')).toBeNull()
  })
})

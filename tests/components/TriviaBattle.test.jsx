// Trivia de bout en bout dans <App /> : la carte Library est reliée au registre, le
// combat pose une question du paquet et une bonne réponse passe à la suivante.
// Le paquet est un faux : aucune requête réseau, questions connues d'avance.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import { setTriviaDeck } from '../../src/games/trivia'

const questions = [
  {
    type: 'trivia',
    question: 'Question one?',
    answer: 'Yes',
    options: ['Yes', 'No', 'Maybe', 'Never'],
  },
  {
    type: 'trivia',
    question: 'Question two?',
    answer: 'Blue',
    options: ['Red', 'Blue', 'Green', 'Pink'],
  },
]

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  let asked = 0
  setTriviaDeck({ next: vi.fn(() => questions[asked++ % questions.length]), prefetch: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('combat Trivia dans le jeu', () => {
  it('Library → Answer! pose la question du paquet ; une bonne réponse passe à la suivante', () => {
    render(<App />)
    // Reading est au centre au démarrage ; la carte précédente est Library (Trivia).
    fireEvent.click(document.querySelector('button.absolute.left-0'))
    fireEvent.click(screen.getByText('Answer!'))
    expect(screen.getByTestId('trivia-panel')).toHaveTextContent('Question one?')
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect(screen.getByTestId('trivia-panel')).toHaveTextContent('Question two?')
  })
})

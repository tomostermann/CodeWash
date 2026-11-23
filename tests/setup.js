// Ajoute les matchers DOM (toBeInTheDocument, etc.) à expect.
import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'
import { setTriviaDeck } from '../src/games/trivia'
import { createTriviaDeck } from '../src/games/trivia/triviaDeck.js'
import { TriviaError } from '../src/services/trivia.js'

// Aucun appel réseau dans les tests : le Trivia reçoit une API « hors ligne » et joue
// donc avec les questions locales. Un test qui veut l'API passe son propre faux service.
beforeEach(() => {
  setTriviaDeck(
    createTriviaDeck({
      service: {
        fetchQuestions: () => Promise.reject(new TriviaError('offline', 'no network in tests')),
      },
      warn: () => {},
    }),
  )
})

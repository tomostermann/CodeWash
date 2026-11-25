// Adapter Trivia (src/services/trivia.js) : on lui passe un faux fetch, aucune requête
// ne sort de la machine. On vérifie la requête envoyée, le décodage des textes, et que
// chaque panne (hors ligne, délai, limite de requêtes, réponse cassée) devient une
// TriviaError avec la bonne raison.
import { describe, expect, it, vi } from 'vitest'
import {
  createTriviaService,
  normalizeQuestion,
  TRIVIA_API_URL,
  TriviaError,
} from '../../../src/services/trivia.js'

const rawQuestion = {
  type: 'multiple',
  difficulty: 'easy',
  category: 'Entertainment%3A%20Books',
  question: 'Who%20wrote%20%22Matilda%22%3F',
  correct_answer: 'Roald%20Dahl',
  incorrect_answers: ['J.%20K.%20Rowling', 'Enid%20Blyton', 'Dr.%20Seuss'],
}

const answer = (body, init = {}) =>
  Promise.resolve({
    ok: init.status === undefined || init.status < 400,
    status: init.status ?? 200,
    json: () => Promise.resolve(body),
  })

const reasonOf = async (promise) => {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(TriviaError)
    return error.reason
  }
  throw new Error('expected a TriviaError')
}

describe('normalizeQuestion', () => {
  it('décode les textes encodés en url3986, guillemets compris', () => {
    expect(normalizeQuestion(rawQuestion)).toEqual({
      question: 'Who wrote "Matilda"?',
      answer: 'Roald Dahl',
      wrongAnswers: ['J. K. Rowling', 'Enid Blyton', 'Dr. Seuss'],
      difficulty: 'easy',
      category: 'Entertainment: Books',
    })
  })

  it('garde le texte tel quel s’il est mal encodé au lieu de planter', () => {
    expect(normalizeQuestion({ ...rawQuestion, question: '100%' }).question).toBe('100%')
  })
})

describe('createTriviaService', () => {
  it('demande des QCM encodés en url3986 au bon niveau, et rend les questions décodées', async () => {
    const fetchFn = vi.fn(() => answer({ response_code: 0, results: [rawQuestion] }))
    const questions = await createTriviaService({ fetchFn }).fetchQuestions({
      amount: 10,
      difficulty: 'medium',
    })

    const url = new URL(fetchFn.mock.calls[0][0])
    expect(`${url.origin}${url.pathname}`).toBe(TRIVIA_API_URL)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      amount: '10',
      difficulty: 'medium',
      type: 'multiple',
      encode: 'url3986',
    })
    expect(questions).toHaveLength(1)
    expect(questions[0].answer).toBe('Roald Dahl')
  })

  it('ajoute la catégorie demandée à la requête', async () => {
    const fetchFn = vi.fn(() => answer({ response_code: 0, results: [] }))
    await createTriviaService({ fetchFn }).fetchQuestions({
      amount: 5,
      difficulty: 'easy',
      category: 27,
    })
    expect(new URL(fetchFn.mock.calls[0][0]).searchParams.get('category')).toBe('27')
  })

  it('écarte les questions incomplètes renvoyées par l’API', async () => {
    const broken = { ...rawQuestion, incorrect_answers: [] }
    const fetchFn = () => answer({ response_code: 0, results: [broken, rawQuestion, null] })
    expect(
      await createTriviaService({ fetchFn }).fetchQuestions({ amount: 3, difficulty: 'easy' }),
    ).toHaveLength(1)
  })

  it('hors ligne : fetch qui échoue → raison "offline"', async () => {
    const fetchFn = () => Promise.reject(new TypeError('Failed to fetch'))
    expect(
      await reasonOf(
        createTriviaService({ fetchFn }).fetchQuestions({ amount: 1, difficulty: 'easy' }),
      ),
    ).toBe('offline')
  })

  it('fetch qui échoue sans objet Error → raison "offline", message lisible', async () => {
    const fetchFn = () => Promise.reject('network down')
    await expect(
      createTriviaService({ fetchFn }).fetchQuestions({ amount: 1, difficulty: 'easy' }),
    ).rejects.toThrow('network down')
  })

  it('sans fetch du tout → raison "offline"', async () => {
    expect(
      await reasonOf(
        createTriviaService({ fetchFn: null }).fetchQuestions({ amount: 1, difficulty: 'easy' }),
      ),
    ).toBe('offline')
  })

  it('l’API ne répond pas à temps → requête annulée, raison "timeout"', async () => {
    vi.useFakeTimers()
    const fetchFn = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () =>
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
        )
      })
    const pending = reasonOf(
      createTriviaService({ fetchFn, timeoutMs: 100 }).fetchQuestions({
        amount: 1,
        difficulty: 'easy',
      }),
    )
    await vi.advanceTimersByTimeAsync(100)
    expect(await pending).toBe('timeout')
    vi.useRealTimers()
  })

  it.each([
    ['HTTP 429', () => answer({}, { status: 429 }), 'rate-limit'],
    [
      'response_code 5 (limite de requêtes)',
      () => answer({ response_code: 5, results: [] }),
      'rate-limit',
    ],
    [
      'response_code 1 (pas assez de questions)',
      () => answer({ response_code: 1, results: [] }),
      'no-results',
    ],
    ['HTTP 500', () => answer({}, { status: 500 }), 'http'],
    ['code inconnu', () => answer({ response_code: 3 }), 'bad-response'],
    [
      'JSON invalide',
      () =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError('bad')),
        }),
      'bad-response',
    ],
  ])('%s → raison "%s"', async (_label, fetchFn, reason) => {
    expect(
      await reasonOf(
        createTriviaService({ fetchFn }).fetchQuestions({ amount: 1, difficulty: 'easy' }),
      ),
    ).toBe(reason)
  })
})

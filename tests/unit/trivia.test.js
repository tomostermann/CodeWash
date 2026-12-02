// Paquet de questions du Trivia (src/games/trivia/) : il rend une question tout de suite,
// prend celles de l'API quand il en a, et retombe sur les questions locales sinon.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTriviaChallenge, getTriviaDeck, setTriviaDeck } from '../../src/games/trivia'
import { OFFLINE_QUESTIONS } from '../../src/games/trivia/offlineQuestions.js'
import {
  BATCH_SIZE,
  createTriviaDeck,
  REFILL_THRESHOLD,
  shuffle,
  toApiDifficulty,
  toChallenge,
} from '../../src/games/trivia/triviaDeck.js'
import { createRandom, createSequenceRandom } from '../../src/services/random.js'
import { KID_CATEGORIES, TriviaError } from '../../src/services/trivia.js'

const question = (n, difficulty = 'easy') => ({
  question: `API question ${n}?`,
  answer: `right ${n}`,
  wrongAnswers: [`wrong ${n}a`, `wrong ${n}b`, `wrong ${n}c`],
  difficulty,
  category: 'Test',
})

const apiWith = (questions) => ({ fetchQuestions: vi.fn(() => Promise.resolve(questions)) })
const offlineApi = () => ({
  fetchQuestions: vi.fn(() => Promise.reject(new TriviaError('offline', 'no network'))),
})
const random = () => createSequenceRandom([0.1, 0.5, 0.9, 0.3])

describe('règles de base', () => {
  it.each([
    [1, 'easy'],
    [3, 'easy'],
    [4, 'medium'],
    [5, 'medium'],
    [6, 'hard'],
    [7, 'hard'],
  ])('difficulté %i → %s', (difficulty, expected) =>
    expect(toApiDifficulty(difficulty)).toBe(expected),
  )

  it('shuffle mélange une copie sans perdre ni dupliquer d’élément', () => {
    const list = ['a', 'b', 'c', 'd']
    const mixed = shuffle(list, random())
    expect(list).toEqual(['a', 'b', 'c', 'd'])
    expect([...mixed].sort()).toEqual(list)
    expect(mixed).not.toEqual(list)
  })

  it('toChallenge cache la bonne réponse parmi 4 choix', () => {
    const challenge = toChallenge(question(1), random(), 'api')
    expect(challenge).toMatchObject({
      type: 'trivia',
      question: 'API question 1?',
      answer: 'right 1',
      source: 'api',
    })
    expect(challenge.options).toHaveLength(4)
    expect(challenge.options).toContain('right 1')
  })

  it('chaque question locale a une réponse, 3 mauvaises réponses différentes et un niveau connu', () => {
    for (const q of OFFLINE_QUESTIONS) {
      expect(new Set([q.answer, ...q.wrongAnswers]).size).toBe(4)
      expect(['easy', 'medium', 'hard']).toContain(q.difficulty)
    }
  })
})

describe('createTriviaDeck', () => {
  it('première question tout de suite (locale), et lance le chargement de l’API en fond', () => {
    const service = apiWith([question(1)])
    const deck = createTriviaDeck({ service, random: random() })
    const challenge = deck.next(1)
    expect(challenge.source).toBe('offline')
    expect(service.fetchQuestions).toHaveBeenCalledWith({
      amount: BATCH_SIZE,
      difficulty: 'easy',
      category: KID_CATEGORIES.GENERAL_KNOWLEDGE,
    })
  })

  it('une fois l’API chargée, rend ses questions, dans l’ordre', async () => {
    const deck = createTriviaDeck({
      service: apiWith([1, 2, 3, 4, 5].map((n) => question(n))),
      random: random(),
    })
    await deck.prefetch(1)
    expect(deck.poolSizes()).toEqual({ easy: 5, medium: 0, hard: 0 })
    expect(deck.next(1)).toMatchObject({ question: 'API question 1?', source: 'api' })
    expect(deck.next(2)).toMatchObject({ question: 'API question 2?', source: 'api' })
  })

  it('recharge quand il reste peu de questions, sans lancer deux chargements à la fois', async () => {
    const service = apiWith([1, 2, 3, 4, 5].map((n) => question(n)))
    const deck = createTriviaDeck({ service, random: random() })
    await deck.prefetch(1)
    deck.next(1)
    expect(service.fetchQuestions).toHaveBeenCalledTimes(1)
    deck.next(1) // il en reste 4 avant, puis REFILL_THRESHOLD après : recharge
    expect(deck.poolSizes().easy).toBe(REFILL_THRESHOLD)
    deck.next(1)
    expect(service.fetchQuestions).toHaveBeenCalledTimes(2)
  })

  it('chaque rechargement demande une autre catégorie pour enfants, puis recommence', async () => {
    const service = offlineApi()
    const deck = createTriviaDeck({ service, random: random(), warn: () => {} })
    for (let i = 0; i < 5; i++) await deck.prefetch(1)
    expect(service.fetchQuestions.mock.calls.map(([query]) => query.category)).toEqual([
      9, 17, 22, 27, 9,
    ])
  })

  it('ne remet pas une question déjà posée quand l’API la renvoie', async () => {
    const service = apiWith([question(1)])
    const deck = createTriviaDeck({ service, random: random() })
    await deck.prefetch(1)
    deck.next(1)
    await deck.prefetch(1)
    expect(deck.poolSizes().easy).toBe(0)
  })

  it('API en panne : questions locales du bon niveau, et un avertissement', async () => {
    const warn = vi.fn()
    const deck = createTriviaDeck({ service: offlineApi(), random: random(), warn })
    await deck.prefetch(7)
    const challenge = deck.next(7)
    expect(challenge.source).toBe('offline')
    expect(OFFLINE_QUESTIONS.find((q) => q.question === challenge.question).difficulty).toBe('hard')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('offline'))
  })

  it('avertissement lisible même si l’erreur n’est pas une TriviaError', async () => {
    const warn = vi.fn()
    const deck = createTriviaDeck({
      service: { fetchQuestions: () => Promise.reject('boom') },
      random: random(),
      warn,
    })
    await deck.prefetch(1)
    expect(warn).toHaveBeenCalledWith('[trivia] using offline questions (error): boom')
  })

  it('hors ligne, ne repose pas une question locale avant d’avoir fait le tour', () => {
    const offline = [question(1), question(2), question(3)]
    const deck = createTriviaDeck({
      service: offlineApi(),
      random: random(),
      offlineQuestions: offline,
      warn: () => {},
    })
    const firstRound = [deck.next(1), deck.next(1), deck.next(1)].map((c) => c.question)
    expect(new Set(firstRound).size).toBe(3)
    expect(offline.map((q) => q.question)).toContain(deck.next(1).question)
  })

  it('sans question locale du niveau demandé, prend dans toutes les questions locales', () => {
    const deck = createTriviaDeck({
      service: offlineApi(),
      random: random(),
      offlineQuestions: [question(1, 'easy')],
      warn: () => {},
    })
    expect(deck.next(7).question).toBe('API question 1?')
  })

  it('hasard donné à next : mêmes questions qu’avec le hasard du paquet, sans Math.random (DEBT-G-12)', () => {
    const spy = vi.spyOn(Math, 'random')
    const options = { service: offlineApi(), warn: () => {} }
    const withDeckRandom = createTriviaDeck({ ...options, random: createRandom({ seed: 2028 }) })
    const deck = createTriviaDeck(options)
    const gameRandom = createRandom({ seed: 2028 })
    for (const difficulty of [1, 1, 4, 7, 7, 2])
      expect(deck.next(difficulty, gameRandom)).toEqual(withDeckRandom.next(difficulty))
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('valeurs par défaut : vraie API, questions locales, console.warn (fetch remplacé, rien ne sort)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const deck = createTriviaDeck()
    expect(deck.next(1).source).toBe('offline')
    await deck.prefetch(1)
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[trivia]'))
    fetchSpy.mockRestore()
    warnSpy.mockRestore()
  })
})

describe('point d’entrée du jeu', () => {
  afterEach(() => setTriviaDeck(null))

  it('getTriviaChallenge passe par le paquet installé', () => {
    const deck = { next: vi.fn(() => ({ type: 'trivia' })) }
    setTriviaDeck(deck)
    const gameRandom = random()
    expect(getTriviaChallenge(4, gameRandom)).toEqual({ type: 'trivia' })
    expect(deck.next).toHaveBeenCalledExactlyOnceWith(4, gameRandom)
  })

  it('crée un seul paquet à la première demande', () => {
    setTriviaDeck(null)
    expect(getTriviaDeck()).toBe(getTriviaDeck())
  })
})

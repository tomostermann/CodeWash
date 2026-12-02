// Tests de caractérisation : générateurs de défis (maths, lecture, écriture).
// Le hasard passe par Math.random (DEBT-G-12) : on l'espionne avec vi.spyOn pour
// imposer les tirages, ou on boucle sur beaucoup de tirages pour vérifier les bornes.
import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  generateMathProblem,
  getReadingWord,
  getWordForDifficulty,
} from '../../src/utils/gameUtils.js'
import {
  DIFFICULTY_CONTENT,
  READING_WORDS,
  FUNNY_LONG_WORDS,
  WRITING_DIFFICULTY_POOLS,
} from '../../src/constants/gameData.jsx'

const RUNS = 500

// Impose la suite de valeurs renvoyées par Math.random.
const mockRandom = (...values) => {
  const spy = vi.spyOn(Math, 'random')
  values.forEach((v) => spy.mockReturnValueOnce(v))
  return spy
}

// Évalue "a op b = ?" (difficultés 1 à 5).
const evaluate = (question) => {
  const [, a, op, b] = question.match(/^(\d+) ([+\-×÷]) (\d+) = \?$/)
  const x = Number(a)
  const y = Number(b)
  return { '+': x + y, '-': x - y, '×': x * y, '÷': x / y }[op]
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('generateMathProblem', () => {
  it('forme : { type: "math", question: "… = ?", answer: chaîne }', () => {
    const problem = generateMathProblem(1)
    expect(problem.type).toBe('math')
    expect(problem.question).toMatch(/ = \?$/)
    expect(typeof problem.answer).toBe('string')
  })

  it('tirages imposés : addition et multiplication', () => {
    // difficulté 1 : opération (1 seule), a = floor(0,5 × 10) + 0 = 5, b = floor(0,3 × 10) = 3
    mockRandom(0, 0.5, 0.3)
    expect(generateMathProblem(1)).toEqual({ type: 'math', question: '5 + 3 = ?', answer: '8' })

    // difficulté 4 : opération index 2 = '*', multiplyRange [1, 10] → a = 10, b = 1
    mockRandom(0.9, 0.99, 0)
    expect(generateMathProblem(4)).toEqual({ type: 'math', question: '10 × 1 = ?', answer: '10' })
  })

  it.each([1, 2, 3, 4, 5])(
    'difficulté %i : la réponse est juste et l’opération autorisée',
    (difficulty) => {
      const symbols = { '+': '+', '-': '-', '*': '×', '/': '÷' }
      const allowed = DIFFICULTY_CONTENT.math[difficulty].operations.map((op) => symbols[op])
      for (let i = 0; i < RUNS; i++) {
        const { question, answer } = generateMathProblem(difficulty)
        const op = question.split(' ')[1]
        expect(allowed).toContain(op)
        expect(Number(answer)).toBe(evaluate(question))
      }
    },
  )

  it('difficultés 1 et 2 : opérandes dans la plage configurée', () => {
    for (const difficulty of [1, 2]) {
      const [min, max] = DIFFICULTY_CONTENT.math[difficulty].range
      for (let i = 0; i < RUNS; i++) {
        const [a, , b] = generateMathProblem(difficulty).question.split(' ').map(Number)
        expect(a).toBeGreaterThanOrEqual(min)
        expect(a).toBeLessThanOrEqual(max)
        expect(b).toBeGreaterThanOrEqual(min)
        expect(b).toBeLessThanOrEqual(max)
      }
    }
  })

  it('difficulté 5 : la division tombe toujours juste (quotient entre 1 et 10)', () => {
    vi.spyOn(Math, 'random')
    for (let i = 0; i < RUNS; i++) {
      Math.random.mockReturnValueOnce(0.99) // force l'opération '/'
      const { question, answer } = generateMathProblem(5)
      expect(question).toContain('÷')
      expect(Number.isInteger(Number(answer))).toBe(true)
      expect(Number(answer)).toBeGreaterThanOrEqual(1)
      expect(Number(answer)).toBeLessThanOrEqual(10)
    }
  })

  // DEBT-G-17 : la plage commence à 0, donc a peut valoir 0 et b vaut alors 1.
  it('DEBT-G-17 : la soustraction peut donner un résultat négatif (0 - 1)', () => {
    // difficulté 3 : opération index 1 = '-', a = 0, b = floor(0 × 0) + 1 = 1
    mockRandom(0.6, 0, 0)
    expect(generateMathProblem(3)).toEqual({ type: 'math', question: '0 - 1 = ?', answer: '-1' })
  })

  it('difficulté 6 : problème PEMDAS tiré d’une liste fixe', () => {
    mockRandom(0)
    expect(generateMathProblem(6)).toEqual({
      type: 'math',
      question: '3 + 4 × 2 = ?',
      answer: '11',
      isPemdas: true,
    })
  })

  it('difficulté 7 : problème "nightmare" tiré d’une liste fixe', () => {
    mockRandom(0)
    expect(generateMathProblem(7)).toEqual({
      type: 'math',
      question: '((25 - 10) × 4 + 18) ÷ 2 - 7 = ?',
      answer: '32',
      isNightmare: true,
    })
  })

  it('difficulté inconnue : retombe sur la difficulté 1', () => {
    mockRandom(0, 0.5, 0.3)
    expect(generateMathProblem(42).question).toBe('5 + 3 = ?')
  })
})

describe('getReadingWord', () => {
  it.each([1, 2, 3, 4, 5, 6])(
    'difficulté %i : mot de la liste READING_WORDS correspondante',
    (difficulty) => {
      const words = READING_WORDS[DIFFICULTY_CONTENT.reading[difficulty].charLength]
      for (let i = 0; i < 100; i++) expect(words).toContain(getReadingWord(difficulty))
    },
  )

  it('difficulté 7 : mot très long de FUNNY_LONG_WORDS', () => {
    for (let i = 0; i < 100; i++) expect(FUNNY_LONG_WORDS).toContain(getReadingWord(7))
  })

  it('tirage imposé : premier et dernier mot de la liste', () => {
    mockRandom(0, 0.999)
    expect(getReadingWord(1)).toBe('CAT')
    expect(getReadingWord(1)).toBe('BEE')
  })

  it('comportement actuel : la liste "8 lettres" contient CROCODILE (9) et "I LOVE MOM"', () => {
    const offLength = READING_WORDS[8].filter((w) => w.length !== 8)
    expect(offLength).toEqual(['CROCODILE', 'I LOVE MOM'])
  })

  it('difficulté inconnue : retombe sur les mots de 3 lettres', () => {
    expect(READING_WORDS[3]).toContain(getReadingWord(0))
  })
})

describe('getWordForDifficulty', () => {
  it('forme : { word en majuscules, displayName, image }', () => {
    const item = getWordForDifficulty(1)
    expect(item).toEqual({
      word: expect.any(String),
      displayName: expect.any(String),
      image: expect.any(String),
    })
    expect(item.word).toBe(item.word.toUpperCase())
    expect(item.image).toMatch(/^assets\//)
  })

  it.each([
    [1, 1, 3, 5],
    [2, 2, 5, 7],
    [3, 3, 6, 8],
    [4, 4, 7, 10],
    [5, 5, 9, 15],
    [6, 5, 9, 15],
    [7, 5, 9, 15],
  ])('difficulté %i → réserve %i : mots de %i à %i caractères', (difficulty, pool, min, max) => {
    const allowed = WRITING_DIFFICULTY_POOLS[pool].map((w) => w.word.toUpperCase())
    for (let i = 0; i < 100; i++) {
      const { word } = getWordForDifficulty(difficulty)
      expect(allowed).toContain(word)
      // La longueur comptée est celle du mot stocké (espaces compris).
      expect(word.length).toBeGreaterThanOrEqual(min)
      expect(word.length).toBeLessThanOrEqual(max)
    }
  })

  it('aucune réserve n’est vide', () => {
    for (const pool of [1, 2, 3, 4, 5])
      expect(WRITING_DIFFICULTY_POOLS[pool].length).toBeGreaterThan(0)
  })

  it('difficulté inconnue (0) : retombe sur la réserve 1', () => {
    const allowed = WRITING_DIFFICULTY_POOLS[1].map((w) => w.word.toUpperCase())
    expect(allowed).toContain(getWordForDifficulty(0).word)
  })
})

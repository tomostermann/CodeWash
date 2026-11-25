// Hasard des défis (DEBT-G-12). Les valeurs attendues ont été relevées sur le code reçu, avant
// l'injection, en remplaçant Math.random par la même graine : mêmes tirages, dans le même ordre.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { DIFFICULTY_CONTENT } from '../../src/constants/gameData.jsx'
import { GAMES } from '../../src/games/registry.js'
import { createRandom, createSequenceRandom, mulberry32 } from '../../src/services/random.js'
import {
  generateMathProblem,
  getReadingWord,
  getWordForDifficulty,
} from '../../src/utils/gameUtils.js'

const SEED = 2028
const DIFFICULTIES = [1, 2, 3, 4, 5, 6, 7]
const DRAWS = 4

// Quatre tirages par difficulté, 1 à 7, à la suite.
const drawAll = (make) =>
  DIFFICULTIES.map((difficulty) => Array.from({ length: DRAWS }, () => make(difficulty)))

const mathLine = ({ question, answer }) => question.replace('?', answer)

const EXPECTED = {
  math: [
    ['8 + 2 = 10', '3 + 8 = 11', '1 + 7 = 8', '8 + 8 = 16'],
    ['9 + 0 = 9', '11 + 17 = 28', '0 + 15 = 15', '9 + 17 = 26'],
    ['1 - 1 = 0', '4 - 1 = 3', '5 - 4 = 1', '4 - 2 = 2'],
    ['10 × 4 = 40', '4 × 5 = 20', '6 × 3 = 18', '10 × 3 = 30'],
    ['90 ÷ 9 = 10', '14 - 10 = 4', '15 + 13 = 28', '8 - 7 = 1'],
    ['4 × 2 - 1 = 7', '12 ÷ 3 + 5 = 9', '(5 + 5) ÷ 2 = 5', '8 ÷ 2 + 3 = 7'],
    [
      '250 - ((18 + 12) × 4 - 25) = 155',
      '(18 + 22) × 2 - 35 ÷ 7 = 75',
      '(96 - 36) ÷ 12 + 9 × 7 = 68',
      '((75 - 30) ÷ 5 + 8) × 4 = 68',
    ],
  ],
  reading: [
    ['CAT', 'PEN', 'BAT', 'RUN'],
    ['CAKE', 'STAR', 'TREE', 'FISH'],
    ['SMILE', 'APPLE', 'GRAPE', 'HORSE'],
    ['ORANGE', 'SCHOOL', 'BANANA', 'DRAGON'],
    ['GIRAFFE', 'MONSTER', 'TEACHER', 'DIAMOND'],
    ['DINOSAUR', 'SANDWICH', 'FIREWORK', 'MUSHROOM'],
    [
      'INCOMPREHENSIBILITIES',
      'ANTIDISESTABLISHMENTARIANISM',
      'PNEUMONOULTRAMICROSCOPICSILICOVOLCANOCONIOSIS',
      'INCOMPREHENSIBILITIES',
    ],
  ],
  writing: [
    ['Bunny', 'Chest', 'Goat', 'Squid'],
    ['Strider', 'Ravager', 'Camel', 'Panda'],
    ['Spider', 'Nautilus', 'Creaking', 'Wither'],
    ['Iron Golem', 'Creeper', 'Armadillo', 'Skeleton'],
    ['Elder Guardian', 'Ender Chest', 'Trapped Chest', 'Armadillo'],
    ['Ender Dragon', 'Elder Guardian', 'Snow Golem', 'Ender Chest'],
    ['Ender Chest', 'Copper Golem', 'Glow Squid', 'Ender Chest'],
  ],
}

afterEach(() => vi.restoreAllMocks())

describe('caractérisation : tirages du code reçu, Math.random remplacé par une graine', () => {
  const seedMathRandom = () => vi.spyOn(Math, 'random').mockImplementation(mulberry32(SEED))

  it('maths', () => {
    seedMathRandom()
    expect(drawAll((d) => mathLine(generateMathProblem(d)))).toEqual(EXPECTED.math)
  })

  it('lecture', () => {
    seedMathRandom()
    expect(drawAll((d) => getReadingWord(d))).toEqual(EXPECTED.reading)
  })

  it('écriture', () => {
    seedMathRandom()
    expect(drawAll((d) => getWordForDifficulty(d).displayName)).toEqual(EXPECTED.writing)
  })
})

describe('hasard injecté : mêmes tirages, sans toucher à Math.random', () => {
  const inject = (make) => {
    const spy = vi.spyOn(Math, 'random')
    const random = createRandom({ seed: SEED })
    const drawn = drawAll((difficulty) => make(difficulty, random))
    expect(spy).not.toHaveBeenCalled()
    return drawn
  }

  it('maths', () => {
    expect(inject((d, random) => mathLine(generateMathProblem(d, random)))).toEqual(EXPECTED.math)
  })

  it('lecture', () => {
    expect(inject(getReadingWord)).toEqual(EXPECTED.reading)
  })

  it('écriture', () => {
    expect(inject((d, random) => getWordForDifficulty(d, random).displayName)).toEqual(
      EXPECTED.writing,
    )
  })

  it('difficulté inconnue : mots de secours tirés du même hasard', () => {
    const spy = vi.spyOn(Math, 'random')
    const first = () => createSequenceRandom([0])
    expect(generateMathProblem(42, first()).question).toBe('0 + 0 = ?')
    expect(getReadingWord(0, first())).toBe(getReadingWord(1, first()))
    expect(getWordForDifficulty(0, first())).toEqual(getWordForDifficulty(1, first()))
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('opération absente de la liste connue', () => {
  const tier = DIFFICULTY_CONTENT.math[1]
  const operations = tier.operations
  afterEach(() => {
    tier.operations = operations
  })

  it('addition de 1 à 9, tirée du hasard injecté', () => {
    tier.operations = ['%']
    const random = createSequenceRandom([0, 0, 0.999])
    expect(mathLine(generateMathProblem(1, random))).toBe('1 + 9 = 10')
  })
})

describe('contrat des mini-jeux : createChallenge(difficulté, random)', () => {
  it.each(['math', 'reading', 'writing'])('%s : la même graine donne le même défi', (id) => {
    const spy = vi.spyOn(Math, 'random')
    const series = () => {
      const random = createRandom({ seed: SEED })
      return drawAll((difficulty) => GAMES[id].createChallenge(difficulty, random))
    }
    expect(series()).toEqual(series())
    expect(spy).not.toHaveBeenCalled()
  })
})

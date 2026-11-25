// Registre des mini-jeux (src/games/registry.js) : le contrat d'un jeu est vérifié au
// chargement, et chaque jeu du registre correspond à une carte de SKILL_DATA.
import { describe, expect, it, vi } from 'vitest'
import { SKILL_DATA } from '../../src/constants/gameData.jsx'
import { buildRegistry, GAMES, getGame, validateGame } from '../../src/games/registry.js'
import { setTriviaDeck } from '../../src/games/trivia'
import { createSequenceRandom } from '../../src/services/random.js'

const Panel = () => null
const validGame = { id: 'quiz', Panel, createChallenge: () => ({}) }

describe('validateGame', () => {
  it('accepte un jeu complet, avec ou sans onFocus et layout', () => {
    expect(validateGame(validGame)).toEqual([])
    expect(validateGame({ ...validGame, onFocus: () => {}, layout: 'full' })).toEqual([])
  })

  it('liste chaque problème', () => {
    expect(
      validateGame({ id: 'Bad Id', Panel: 'x', createChallenge: 1, onFocus: 'y', layout: 'wide' }),
    ).toEqual([
      'id must be lowercase letters, digits, "-" or "_"',
      'Panel must be a React component',
      'createChallenge must be a function',
      'onFocus must be a function when given',
      'layout must be "full" when given',
    ])
  })

  it('refuse ce qui n’est pas un objet', () => {
    expect(validateGame(null)).toEqual(['game is not an object'])
  })
})

describe('buildRegistry', () => {
  it('range les jeux par id', () => {
    expect(buildRegistry([validGame])).toEqual({ quiz: validGame })
  })

  it('refuse un jeu invalide, même sans id', () => {
    expect(() => buildRegistry([{ ...validGame, Panel: null }])).toThrow(
      '[games] "quiz" is invalid',
    )
    expect(() => buildRegistry([undefined])).toThrow('[games] "?" is invalid')
  })

  it('refuse un id en double', () => {
    expect(() => buildRegistry([validGame, validGame])).toThrow('id "quiz" is used twice')
  })
})

describe('registre du jeu', () => {
  it('chaque carte de SKILL_DATA a son jeu, et chaque jeu sa carte', () => {
    const challengeTypes = SKILL_DATA.map((skill) => skill.challengeType)
    expect(Object.keys(GAMES).sort()).toEqual([...challengeTypes].sort())
  })

  it('getGame : un jeu par challengeType, null sinon', () => {
    expect(getGame('trivia').id).toBe('trivia')
    expect(getGame('math').id).toBe('math')
    expect(getGame('toString')).toBeNull()
  })

  it('seule la mémoire prend toute la carte', () => {
    const fullCard = Object.values(GAMES).filter((game) => game.layout === 'full')
    expect(fullCard.map((game) => game.id)).toEqual(['memory'])
  })

  it('le Trivia crée sa question et se prépare au premier plan via son paquet', () => {
    const deck = { next: vi.fn(() => ({ type: 'trivia' })), prefetch: vi.fn() }
    setTriviaDeck(deck)
    const random = createSequenceRandom([0])
    expect(getGame('trivia').createChallenge(3, random)).toEqual({ type: 'trivia' })
    getGame('trivia').onFocus(6)
    expect(deck.next).toHaveBeenCalledWith(3, random)
    expect(deck.prefetch).toHaveBeenCalledWith(6)
  })
})

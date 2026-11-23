// Registre des mini-jeux (src/games/registry.js) : le contrat d'un jeu est vérifié au
// chargement, et chaque jeu du registre correspond à une carte de SKILL_DATA.
import { describe, expect, it, vi } from 'vitest'
import { SKILL_DATA } from '../../src/constants/gameData.jsx'
import { buildRegistry, GAMES, getGame, validateGame } from '../../src/games/registry.js'
import { setTriviaDeck } from '../../src/games/trivia'

const Panel = () => null
const validGame = { id: 'quiz', Panel, createChallenge: () => ({}) }

describe('validateGame', () => {
  it('accepte un jeu complet, avec ou sans onFocus', () => {
    expect(validateGame(validGame)).toEqual([])
    expect(validateGame({ ...validGame, onFocus: () => {} })).toEqual([])
  })

  it('liste chaque problème', () => {
    expect(validateGame({ id: 'Bad Id', Panel: 'x', createChallenge: 1, onFocus: 'y' })).toEqual([
      'id must be lowercase letters, digits, "-" or "_"',
      'Panel must be a React component',
      'createChallenge must be a function',
      'onFocus must be a function when given',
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
  it('chaque jeu du registre a sa carte dans SKILL_DATA', () => {
    const challengeTypes = SKILL_DATA.map((skill) => skill.challengeType)
    for (const id of Object.keys(GAMES)) expect(challengeTypes).toContain(id)
  })

  it('getGame : le Trivia est enregistré, les anciens jeux pas encore', () => {
    expect(getGame('trivia').id).toBe('trivia')
    expect(getGame('math')).toBeNull()
    expect(getGame('toString')).toBeNull()
  })

  it('le Trivia crée sa question et se prépare au premier plan via son paquet', () => {
    const deck = { next: vi.fn(() => ({ type: 'trivia' })), prefetch: vi.fn() }
    setTriviaDeck(deck)
    expect(getGame('trivia').createChallenge(3)).toEqual({ type: 'trivia' })
    getGame('trivia').onFocus(6)
    expect(deck.next).toHaveBeenCalledWith(3)
    expect(deck.prefetch).toHaveBeenCalledWith(6)
  })
})

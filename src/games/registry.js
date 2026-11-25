// Mini-game registry: the one place where SkillCard and App.jsx look up a mini-game.
// Every card of SKILL_DATA has its game here. Adding a game = writing its folder in
// src/games/ and listing it in GAMES (see docs/ADD_A_GAME.md).
//
// Contract of a registered game:
//   id               string, same as `challengeType` in SKILL_DATA
//   Panel            React component shown during the battle. Props:
//                      challenge   the object made by createChallenge
//                      onAnswer    onAnswer(challenge.answer) hits the mob, onAnswer('WRONG') is a
//                                  miss; onAnswer('WIN', damage) for games that set their damage
//                      difficulty  1-7, for games whose board depends on it (memory, patterns)
//                      theme       active theme manifest (memory draws its card back from it)
//                      speech      { spokenText, micStatus, isListening, onMicClick } (reading)
//                    It knows nothing about levels, XP or achievements.
//   createChallenge  (difficulty 1-7, random) => challenge object, synchronous. random is the
//                    game's one ({ next }, src/services/random.js): draw from it, so that a
//                    test gives the draws
//   onFocus          optional, (difficulty) => void, called while the card is in front
//   layout           optional, 'full': the panel takes the whole card, no mob nor HP bar
import { cleaningGame } from './cleaning/game.js';
import { mathGame } from './math/game.js';
import { memoryGame } from './memory/game.js';
import { patternsGame } from './patterns/game.js';
import { readingGame } from './reading/game.js';
import { triviaGame } from './trivia/game.js';
import { writingGame } from './writing/game.js';

/**
 * Check a game against the contract above.
 * @param {object} game
 * @returns {string[]} - One message per problem, empty when the game is valid
 */
export const validateGame = (game) => {
    if (!game || typeof game !== 'object') return ['game is not an object'];
    const errors = [];
    if (typeof game.id !== 'string' || !/^[a-z0-9_-]+$/.test(game.id)) errors.push('id must be lowercase letters, digits, "-" or "_"');
    if (typeof game.Panel !== 'function') errors.push('Panel must be a React component');
    if (typeof game.createChallenge !== 'function') errors.push('createChallenge must be a function');
    if (game.onFocus !== undefined && typeof game.onFocus !== 'function') errors.push('onFocus must be a function when given');
    if (game.layout !== undefined && game.layout !== 'full') errors.push('layout must be "full" when given');
    return errors;
};

/**
 * Index the games by id, refusing an invalid game or an id used twice.
 * A broken registry is a programming error, so it stops the load.
 * @param {object[]} games
 * @returns {Record<string, object>}
 */
export const buildRegistry = (games) => {
    const registry = {};
    for (const game of games) {
        const errors = validateGame(game);
        if (errors.length > 0) throw new Error(`[games] "${game?.id ?? '?'}" is invalid: ${errors.join('; ')}`);
        if (registry[game.id]) throw new Error(`[games] id "${game.id}" is used twice`);
        registry[game.id] = game;
    }
    return registry;
};

export const GAMES = buildRegistry([readingGame, mathGame, writingGame, cleaningGame, memoryGame, patternsGame, triviaGame]);

/**
 * Registered game for a skill's challengeType, or null when there is none.
 * @param {string} challengeType
 */
export const getGame = (challengeType) => (Object.hasOwn(GAMES, challengeType) ? GAMES[challengeType] : null);

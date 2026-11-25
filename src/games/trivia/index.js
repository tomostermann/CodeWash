// Trivia mini-game: entry point used by the rest of the game.
// The deck is created on first use, so loading the game (or a test that never opens
// the trivia card) makes no network request.
import { createTriviaDeck } from './triviaDeck.js';

let deck = null;

/** The game's trivia deck, created on first call. */
export const getTriviaDeck = () => {
    deck ??= createTriviaDeck();
    return deck;
};

/** Replace the deck (tests), or pass nothing to go back to a fresh real one. */
export const setTriviaDeck = (replacement = null) => {
    deck = replacement;
};

/**
 * Challenge for a trivia battle.
 * @param {number} difficulty - 1 to 7
 * @param {{ next: () => number }} [random] - The game's one, instead of the deck's
 */
export const getTriviaChallenge = (difficulty, random) => getTriviaDeck().next(difficulty, random);

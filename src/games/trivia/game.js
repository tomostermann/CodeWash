// Registry entry of the Trivia mini-game (contract in src/games/registry.js).
// Kept apart from index.js so that code needing only the deck (tests/setup.js)
// does not load the panel and its sounds.
import { getTriviaChallenge, getTriviaDeck } from './index.js';
import TriviaPanel from './TriviaPanel.jsx';

export const triviaGame = {
    id: 'trivia',
    Panel: TriviaPanel,
    createChallenge: getTriviaChallenge,
    onFocus: (difficulty) => getTriviaDeck().prefetch(difficulty),
};

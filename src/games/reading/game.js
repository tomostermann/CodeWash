// Registry entry of the Reading mini-game (contract in src/games/registry.js).
import { getReadingWord } from '../../utils/gameUtils';
import ReadingPanel from './ReadingPanel.jsx';

/**
 * @param {number} difficulty - 1 to 7
 * @param {{ next: () => number }} [random]
 */
export const createReadingChallenge = (difficulty, random) => {
    const word = getReadingWord(difficulty, random);
    return { type: 'reading', question: word, answer: word };
};

export const readingGame = {
    id: 'reading',
    Panel: ReadingPanel,
    createChallenge: createReadingChallenge,
};

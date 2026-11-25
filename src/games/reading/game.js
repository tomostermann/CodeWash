// Registry entry of the Reading mini-game (contract in src/games/registry.js).
import { getReadingWord } from '../../utils/gameUtils';
import ReadingPanel from './ReadingPanel.jsx';

/** @param {number} difficulty - 1 to 7 */
export const createReadingChallenge = (difficulty) => {
    const word = getReadingWord(difficulty);
    return { type: 'reading', question: word, answer: word };
};

export const readingGame = {
    id: 'reading',
    Panel: ReadingPanel,
    createChallenge: createReadingChallenge,
};

// Registry entry of the Writing mini-game (contract in src/games/registry.js).
import { getWordForDifficulty } from '../../utils/gameUtils';
import WritingPanel from './WritingPanel.jsx';

/**
 * Spell the pictured item; the answer is its display name in capitals (it may hold spaces).
 * @param {number} difficulty - 1 to 7
 */
export const createWritingChallenge = (difficulty) => {
    const wordData = getWordForDifficulty(difficulty);
    return {
        type: 'writing',
        question: 'Spell it!',
        answer: wordData.displayName.toUpperCase(),
        images: [wordData.image],
        displayName: wordData.displayName,
    };
};

export const writingGame = {
    id: 'writing',
    Panel: WritingPanel,
    createChallenge: createWritingChallenge,
};

// Registry entry of the Patterns (Simon says) mini-game (contract in src/games/registry.js).
import PatternsPanel from './PatternsPanel.jsx';

export const patternsGame = {
    id: 'patterns',
    Panel: PatternsPanel,
    createChallenge: () => ({ type: 'patterns', question: 'Simon Says!', answer: 'WIN' }),
};

// Registry entry of the Cleaning mini-game (contract in src/games/registry.js).
import CleaningPanel from './CleaningPanel.jsx';

export const cleaningGame = {
    id: 'cleaning',
    Panel: CleaningPanel,
    createChallenge: () => ({ type: 'manual', question: 'Task Complete?', answer: 'yes' }),
};

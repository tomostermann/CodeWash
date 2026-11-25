// Registry entry of the Memory mini-game (contract in src/games/registry.js).
import MemoryPanel from './MemoryPanel.jsx';

export const memoryGame = {
    id: 'memory',
    Panel: MemoryPanel,
    createChallenge: () => ({ type: 'memory', question: 'Find Pairs!', answer: 'WIN' }),
    // The grid takes the whole card: no mob, no HP bar during the battle.
    layout: 'full',
};

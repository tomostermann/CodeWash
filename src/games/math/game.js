// Registry entry of the Math mini-game (contract in src/games/registry.js).
import { generateMathProblem } from '../../utils/gameUtils';
import MathPanel from './MathPanel.jsx';

export const mathGame = {
    id: 'math',
    Panel: MathPanel,
    createChallenge: generateMathProblem,
};

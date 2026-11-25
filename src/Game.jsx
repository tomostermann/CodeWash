import App from './App.jsx';
import { useStartup } from './hooks/useStartup.js';

/** The game and the loading screen that covers it until it is ready. */
const Game = ({ root, screen }) => {
    useStartup({ root, screen });
    return <App />;
};

export default Game;

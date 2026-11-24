/**
 * The steps of the startup before the page asks for its files, and the percentage each one ends at.
 *
 * Most of the wait is the code, not the images (they are on the disk): without these steps the bar
 * stayed at 0 % and jumped to 100 %. The weights are rounded from the mean of two launches measured
 * in Electron (24 Nov), one at full speed and one with the processor slowed down 4 times. Share of the
 * wait: engine 6 and 5 %, code of the game 59 and 12 %, first drawing 35 and 82 %. 5 % are left for the
 * files. It is a progress by steps, not a forecast of the time left: on a slow processor the number
 * stays at 40 % for most of the wait.
 */
export const PROGRESS = Object.freeze({ engine: 0.05, code: 0.4, drawn: 0.95 });

/** A covered or hidden window draws nothing: the game must start all the same. */
const HIDDEN_WINDOW_MS = 100;

/** Resolves once the browser has drawn what changed, so that the bar is seen moving. */
export const nextPaint = () =>
    new Promise((resolve) => {
        requestAnimationFrame(() => setTimeout(resolve));
        setTimeout(resolve, HIDDEN_WINDOW_MS);
    });

/**
 * Loads the engine then the game, showing each step, and starts the game. If the code cannot be
 * loaded, the loading screen says so.
 * @param {object} options
 * @param {{ setProgress: (ratio: number) => void, fail: () => void }} options.screen
 * @param {() => Promise<unknown>} options.loadEngine
 * @param {() => Promise<{ start: (screen: object) => unknown }>} options.loadGame
 * @param {() => Promise<void>} [options.paint]
 */
export const runStartup = async ({ screen, loadEngine, loadGame, paint = nextPaint }) => {
    try {
        await paint();
        await loadEngine();
        screen.setProgress(PROGRESS.engine);
        await paint();
        const { start } = await loadGame();
        screen.setProgress(PROGRESS.code);
        await paint();
        return start(screen);
    } catch (error) {
        screen.fail();
        throw error;
    }
};

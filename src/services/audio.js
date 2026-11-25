/**
 * Audio adapter: the only module that touches the browser `Audio` API.
 *
 * Game code never calls `new Audio()` itself. It goes through `soundManager`,
 * which uses this service. Tests inject a fake `createAudio` instead of
 * stubbing globals, and a failing file is reported instead of being swallowed
 * (DEBT-G-07).
 */

const describeError = (error) => error?.message ?? String(error);

/**
 * @param {object} [options]
 * @param {(src: string) => HTMLAudioElement} [options.createAudio] builds an audio element
 * @param {(message: string) => void} [options.warn] where failures are reported
 * @param {boolean} [options.isDev] report failures only in development
 */
export const createAudioService = ({
    createAudio = (src) => new Audio(src),
    warn = (message) => console.warn(message),
    isDev = import.meta.env.DEV,
} = {}) => {
    // Each broken path is reported once, not on every click.
    const reported = new Set();

    const report = (src, error) => {
        if (!isDev || reported.has(src)) return;
        reported.add(src);
        warn(`[audio] cannot play "${src}": ${describeError(error)}`);
    };

    /**
     * Start an element. Resolves to true if it plays, false otherwise.
     * Never rejects: a missing sound must not break the game.
     */
    const start = (element, src) => {
        try {
            return Promise.resolve(element.play()).then(
                () => true,
                (error) => {
                    report(src, error);
                    return false;
                },
            );
        } catch (error) {
            report(src, error);
            return Promise.resolve(false);
        }
    };

    return {
        /** Play a one-shot sound effect. */
        play(src, volume = 1) {
            const element = createAudio(src);
            element.volume = volume;
            return start(element, src);
        },
        /** Create a long-lived element (background music) that is played later with `resume`. */
        createTrack(src) {
            return createAudio(src);
        },
        /** Play an element created with `createTrack`. */
        resume(element, src) {
            return start(element, src);
        },
    };
};

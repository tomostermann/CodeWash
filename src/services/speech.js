/**
 * Speech adapter: the only module that touches the Web Speech API.
 *
 * It knows nothing about battles or React state. The caller decides what a
 * transcript means (see `checkReadingAnswer` in gameUtils) and when to restart.
 * Tests inject a fake recognition class instead of stubbing `window`.
 */

/** What the game does with each recognition error code. */
export const SPEECH_ERROR_KIND = {
    'no-speech': 'ignore', // silence: keep listening
    'aborted': 'ignore', // we called stop()
    'not-allowed': 'permission', // microphone refused by the user or the OS
    'service-not-allowed': 'permission',
    'audio-capture': 'no-microphone',
    'network': 'service-unavailable', // online speech service unreachable (DEBT-G-03)
    'start-failed': 'start-failed', // start() threw
};

export const getSpeechErrorKind = (code) => SPEECH_ERROR_KIND[code] || 'unknown';

/** Upper-case the transcript and strip punctuation, as the reading game expects. */
export const normalizeTranscript = (transcript) =>
    String(transcript ?? '').toUpperCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

/**
 * @param {object} [options]
 * @param {() => (new () => SpeechRecognition) | undefined} [options.getRecognitionClass]
 * @param {string} [options.lang]
 */
export const createSpeechService = ({
    getRecognitionClass = () => globalThis.webkitSpeechRecognition,
    lang = 'en-US',
} = {}) => ({
    isAvailable() {
        return typeof getRecognitionClass() === 'function';
    },

    /**
     * Start continuous listening.
     * @param {object} handlers
     * @param {() => void} [handlers.onStart]
     * @param {(text: string) => void} [handlers.onResult] latest transcript, normalized
     * @param {(code: string, kind: string) => void} [handlers.onError]
     * @param {() => void} [handlers.onEnd]
     * @returns {{ stop: () => void } | null} null when speech is not available
     */
    listen({ onStart, onResult, onError, onEnd } = {}) {
        const Recognition = getRecognitionClass();
        if (typeof Recognition !== 'function') return null;

        const recognition = new Recognition();
        recognition.lang = lang;
        recognition.continuous = true;
        recognition.onstart = () => onStart?.();
        recognition.onend = () => onEnd?.();
        recognition.onerror = (event) => onError?.(event.error, getSpeechErrorKind(event.error));
        recognition.onresult = (event) => {
            const last = event.results[event.results.length - 1];
            onResult?.(normalizeTranscript(last[0].transcript));
        };

        try {
            recognition.start();
        } catch {
            onError?.('start-failed', 'start-failed');
        }

        return {
            stop() {
                try {
                    recognition.stop();
                } catch {
                    // Already stopped: nothing to do.
                }
            },
        };
    },
});

/**
 * Trivia adapter: the only module that talks to the Open Trivia Database
 * (https://opentdb.com, questions under CC BY-SA 4.0).
 *
 * The game never calls `fetch` for trivia itself. It receives a trivia service and calls
 * `fetchQuestions()`, so a test passes a fake `fetch` and no request leaves the machine.
 * Every failure (offline, timeout, rate limit, bad answer) comes back as a `TriviaError`
 * with a `reason`, and the caller falls back to the offline questions.
 */

export const TRIVIA_API_URL = 'https://opentdb.com/api.php';

// Categories fit for young players. Without a category the API mixes in video games,
// films and TV questions written for adults (seen on 23/11: a Halo question).
export const KID_CATEGORIES = Object.freeze({ GENERAL_KNOWLEDGE: 9, SCIENCE_NATURE: 17, GEOGRAPHY: 22, ANIMALS: 27 });

/** Open Trivia DB `response_code` values we act on. */
const RESPONSE_CODES = { OK: 0, NO_RESULTS: 1, RATE_LIMIT: 5 };

export class TriviaError extends Error {
    /**
     * @param {'offline'|'timeout'|'http'|'rate-limit'|'no-results'|'bad-response'} reason
     * @param {string} message
     */
    constructor(reason, message) {
        super(message);
        this.name = 'TriviaError';
        this.reason = reason;
    }
}

// The API answers with `encode=url3986`: every text is percent-encoded, so there are no
// HTML entities (&quot; &#039; ...) to decode by hand.
const decode = (text) => {
    try {
        return decodeURIComponent(text);
    } catch {
        return text;
    }
};

/**
 * Turn one API question into the shape the game uses.
 * @returns {{ question: string, answer: string, wrongAnswers: string[], difficulty: string, category: string }}
 */
export const normalizeQuestion = (raw) => ({
    question: decode(raw.question),
    answer: decode(raw.correct_answer),
    wrongAnswers: raw.incorrect_answers.map(decode),
    difficulty: raw.difficulty,
    category: decode(raw.category),
});

const isValidRawQuestion = (raw) =>
    raw && typeof raw.question === 'string' && typeof raw.correct_answer === 'string' &&
    Array.isArray(raw.incorrect_answers) && raw.incorrect_answers.length > 0;

/**
 * @param {object} [options]
 * @param {typeof fetch} [options.fetchFn] - `fetch` to use (a fake in tests)
 * @param {string} [options.url] - API address
 * @param {number} [options.timeoutMs] - give up after this many milliseconds
 */
export const createTriviaService = ({ fetchFn = globalThis.fetch?.bind(globalThis), url = TRIVIA_API_URL, timeoutMs = 5000 } = {}) => ({
    /**
     * @param {object} query
     * @param {number} query.amount - how many questions (1 to 50)
     * @param {'easy'|'medium'|'hard'} query.difficulty
     * @param {number} [query.category] - Open Trivia DB category id (see KID_CATEGORIES)
     * @returns {Promise<ReturnType<typeof normalizeQuestion>[]>}
     */
    async fetchQuestions({ amount, difficulty, category }) {
        if (!fetchFn) throw new TriviaError('offline', 'fetch is not available');
        const params = new URLSearchParams({ amount: String(amount), difficulty, type: 'multiple', encode: 'url3986' });
        if (category !== undefined) params.set('category', String(category));
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        let response;
        try {
            response = await fetchFn(`${url}?${params}`, { signal: controller.signal });
        } catch (error) {
            const reason = error?.name === 'AbortError' ? 'timeout' : 'offline';
            throw new TriviaError(reason, `trivia request failed: ${error?.message ?? error}`);
        } finally {
            clearTimeout(timer);
        }
        if (response.status === 429) throw new TriviaError('rate-limit', 'too many trivia requests');
        if (!response.ok) throw new TriviaError('http', `trivia API answered ${response.status}`);

        let body;
        try {
            body = await response.json();
        } catch {
            throw new TriviaError('bad-response', 'trivia API sent invalid JSON');
        }
        if (body?.response_code === RESPONSE_CODES.RATE_LIMIT) throw new TriviaError('rate-limit', 'too many trivia requests');
        if (body?.response_code === RESPONSE_CODES.NO_RESULTS) throw new TriviaError('no-results', 'not enough trivia questions');
        if (body?.response_code !== RESPONSE_CODES.OK || !Array.isArray(body.results)) {
            throw new TriviaError('bad-response', `unexpected trivia answer (code ${body?.response_code})`);
        }
        return body.results.filter(isValidRawQuestion).map(normalizeQuestion);
    },
});

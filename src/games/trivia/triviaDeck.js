// Trivia deck: hands out one question at a time, synchronously, so the battle can start
// at once. Questions from the API are fetched in the background and kept in a pool;
// when the pool is empty (first question, offline, API error) the deck uses the offline
// questions instead. The game never waits for the network.
import { createRandom, pickOne } from '../../services/random.js';
import { createTriviaService, KID_CATEGORIES } from '../../services/trivia.js';
import { OFFLINE_QUESTIONS } from './offlineQuestions.js';

/** How many API questions to ask for at once, and when to ask for more. */
export const BATCH_SIZE = 10;
export const REFILL_THRESHOLD = 3;

/**
 * Game difficulty (1 to 7) → API difficulty.
 * @param {number} difficulty
 * @returns {'easy'|'medium'|'hard'}
 */
export const toApiDifficulty = (difficulty) => {
    if (difficulty >= 6) return 'hard';
    if (difficulty >= 4) return 'medium';
    return 'easy';
};

/**
 * Shuffle a copy of a list (Fisher-Yates) with the given random.
 * @template T
 * @param {T[]} list
 * @param {{ next: () => number }} random
 * @returns {T[]}
 */
export const shuffle = (list, random) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random.next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

/**
 * Question → challenge the SkillCard shows: the right answer hidden among the wrong ones.
 * @returns {{ type: 'trivia', question: string, answer: string, options: string[], category: string, source: 'api'|'offline' }}
 */
export const toChallenge = (question, random, source) => ({
    type: 'trivia',
    question: question.question,
    answer: question.answer,
    options: shuffle([question.answer, ...question.wrongAnswers], random),
    category: question.category,
    source,
});

/**
 * @param {object} [options]
 * @param {{ fetchQuestions: Function }} [options.service] - trivia adapter (src/services/trivia.js)
 * @param {{ next: () => number }} [options.random] - Used when `next` receives none
 * @param {Array} [options.offlineQuestions]
 * @param {(message: string) => void} [options.warn]
 */
export const createTriviaDeck = ({
    service = createTriviaService(),
    random = createRandom(),
    offlineQuestions = OFFLINE_QUESTIONS,
    warn = (message) => console.warn(message),
} = {}) => {
    const pools = { easy: [], medium: [], hard: [] };
    const pending = { easy: null, medium: null, hard: null };
    const seen = new Set();
    // Each refill asks for another kid-friendly category, so questions vary.
    const categories = Object.values(KID_CATEGORIES);
    let nextCategory = 0;

    const refill = (apiDifficulty) => {
        if (pending[apiDifficulty]) return pending[apiDifficulty];
        const category = categories[nextCategory % categories.length];
        nextCategory += 1;
        pending[apiDifficulty] = service.fetchQuestions({ amount: BATCH_SIZE, difficulty: apiDifficulty, category })
            .then((questions) => {
                const fresh = questions.filter((q) => !seen.has(q.question));
                pools[apiDifficulty].push(...fresh);
            })
            .catch((error) => {
                warn(`[trivia] using offline questions (${error?.reason ?? 'error'}): ${error?.message ?? error}`);
            })
            .finally(() => {
                pending[apiDifficulty] = null;
            });
        return pending[apiDifficulty];
    };

    // Offline question for this difficulty, the least recently asked first.
    const offlineQuestion = (apiDifficulty, drawFrom) => {
        const sameLevel = offlineQuestions.filter((q) => q.difficulty === apiDifficulty);
        const candidates = sameLevel.length > 0 ? sameLevel : offlineQuestions;
        const unseen = candidates.filter((q) => !seen.has(q.question));
        if (unseen.length === 0) candidates.forEach((q) => seen.delete(q.question));
        const choices = unseen.length > 0 ? unseen : candidates;
        return pickOne(choices, drawFrom);
    };

    return {
        /**
         * Next question for a game difficulty. Never waits: starts a background refill
         * when the pool runs low.
         * @param {number} difficulty - 1 to 7
         * @param {{ next: () => number }} [drawFrom] - Draws the question and the order of the answers
         */
        next(difficulty, drawFrom = random) {
            const apiDifficulty = toApiDifficulty(difficulty);
            const pool = pools[apiDifficulty];
            if (pool.length <= REFILL_THRESHOLD) refill(apiDifficulty);
            const fromApi = pool.shift();
            const question = fromApi ?? offlineQuestion(apiDifficulty, drawFrom);
            seen.add(question.question);
            return toChallenge(question, drawFrom, fromApi ? 'api' : 'offline');
        },
        /** Fetch questions ahead of time (e.g. when the battle opens). */
        prefetch(difficulty) {
            return refill(toApiDifficulty(difficulty));
        },
        /** Number of API questions waiting, per API difficulty (for tests and debugging). */
        poolSizes: () => ({ easy: pools.easy.length, medium: pools.medium.length, hard: pools.hard.length }),
    };
};

/**
 * Random adapter: the only module allowed to call `Math.random`.
 *
 * Code that draws a random value receives a `random` (through `useServices()` or a
 * parameter) and calls `random.next()`. With a seed, the sequence is the same on every
 * run, so a test (or a bug report) can replay exactly what the player saw.
 * The challenges of the mini-games, the mobs, the auras, the Phantom and the music draw from
 * it (DEBT-G-12).
 */

/**
 * Mulberry32: a small, fast, seedable generator. Good enough for a game,
 * not for anything security related.
 * @param {number} seed any 32-bit integer
 * @returns {() => number} a function returning floats in [0, 1)
 */
export const mulberry32 = (seed) => {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

/**
 * @param {object} [options]
 * @param {number} [options.seed] fixed seed; without it, values come from `Math.random`
 */
export const createRandom = ({ seed } = {}) => ({
    /** A float in [0, 1), like `Math.random()`. */
    // eslint-disable-next-line sonarjs/pseudo-random -- this adapter is the single place that wraps Math.random (ADR-0003)
    next: seed === undefined ? () => Math.random() : mulberry32(seed),
});

/**
 * One item of a list, each with the same chance (one draw).
 * @template T
 * @param {T[]} list
 * @param {{ next: () => number }} random
 * @returns {T | undefined} undefined when the list is empty
 */
export const pickOne = (list, random) => list[Math.floor(random.next() * list.length)];

/**
 * A whole number from `min` to `max`, both included (one draw).
 * @param {number} min
 * @param {number} max
 * @param {{ next: () => number }} random
 */
export const integerBetween = (min, max, random) => Math.floor(random.next() * (max - min + 1)) + min;

/**
 * Random for tests: returns the given values in order, then starts again.
 * @param {number[]} values floats in [0, 1)
 */
export const createSequenceRandom = (values) => {
    if (values.length === 0) throw new Error('createSequenceRandom needs at least one value');
    let index = 0;
    return {
        next() {
            const value = values[index % values.length];
            index += 1;
            return value;
        },
    };
};

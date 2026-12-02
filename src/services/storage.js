/**
 * Storage adapter: the only way Plateforme code reads or writes saved data.
 *
 * Same contract as `localStorage` (string keys, string values) so the save format does
 * not change. Code receives a storage (through `useServices()` or a parameter); tests
 * pass `createMemoryStorage()` and read what the app wrote without touching the
 * browser storage (see ADR-0003). Key names live in `config.js`.
 */

/**
 * @param {object} [options]
 * @param {Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>} [options.backend]
 *   where data is kept. Without it, `localStorage` is looked up on each call, not when
 *   the module loads: a blocked storage fails where it is used, and tests can replace it.
 */
export const createStorage = ({ backend } = {}) => {
    const target = () => backend ?? globalThis.localStorage;
    return {
        /** The saved string, or `null` when the key does not exist. */
        get: (key) => target().getItem(key),
        /** Save a value. Non-string values are converted with `String()`, like `localStorage`. */
        set: (key, value) => target().setItem(key, String(value)),
        /** Delete a key. Deleting a missing key does nothing. */
        remove: (key) => target().removeItem(key),
    };
};

/**
 * In-memory storage for tests.
 * @param {Record<string, string>} [initial] keys already saved
 */
export const createMemoryStorage = (initial = {}) => {
    const data = new Map(Object.entries(initial));
    return {
        ...createStorage({
            backend: {
                getItem: (key) => (data.has(key) ? data.get(key) : null),
                setItem: (key, value) => data.set(key, value),
                removeItem: (key) => data.delete(key),
            },
        }),
        /** Every saved key and value, to check what the app wrote. */
        dump: () => Object.fromEntries(data),
    };
};

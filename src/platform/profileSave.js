/**
 * The save of one profile (skills, theme, stats), read and written in one place.
 *
 * Before, `App.jsx` read and parsed the same key in four functions (DEBT-P-12). The key
 * and the format do not change, so every existing save still loads: a save written by
 * this module only gains a `version` field. A save without one is version 1.
 */
import { STORAGE_KEYS } from '../services/config.js';

/** Version written in every new save. Bump it with a migration in `readProfileSave`. */
export const SAVE_VERSION = 1;

/** Key and raw text of the save of a profile. */
const findSave = (storage, profileId) => {
    const key = STORAGE_KEYS.skills(profileId);
    const raw = storage.get(key);
    // Saves from before profiles existed belong to profile 1.
    if (raw || profileId !== 1) return { key, raw };
    return { key: STORAGE_KEYS.LEGACY_SKILLS, raw: storage.get(STORAGE_KEYS.LEGACY_SKILLS) };
};

/**
 * Keep an unreadable save under another key: the game writes the default values over the
 * original as soon as it opens, and the progress could not be repaired (DEBT-P-01).
 * The first copy is never replaced: it holds the oldest progress.
 */
export const keepBrokenSave = (storage, profileId) => {
    const { key, raw } = findSave(storage, profileId);
    try {
        if (raw && !storage.get(STORAGE_KEYS.broken(key))) storage.set(STORAGE_KEYS.broken(key), raw);
    } catch (error) {
        console.warn('Failed to keep the broken save:', error);
    }
};

/** Delete the save of a profile and the copy of a broken one (reset). */
export const removeProfileSave = (storage, profileId) => {
    const keys = [STORAGE_KEYS.skills(profileId)];
    if (profileId === 1) keys.push(STORAGE_KEYS.LEGACY_SKILLS);
    for (const key of keys) {
        storage.remove(key);
        storage.remove(STORAGE_KEYS.broken(key));
    }
};

/**
 * @param {{ get: (key: string) => string | null, set: (key: string, value: string) => void }} storage
 * @param {number} profileId
 * @returns {{ version: number, skills: object, theme?: string, stats?: object } | null}
 *   null when the profile has no save or the save is not valid JSON
 *   (it is then copied to `<key>_broken`).
 */
export const readProfileSave = (storage, profileId) => {
    const { raw } = findSave(storage, profileId);
    if (!raw) return null;

    let data;
    try {
        data = JSON.parse(raw);
    } catch (error) {
        console.warn('Failed to parse saved skills:', error);
        keepBrokenSave(storage, profileId);
        return null;
    }
    if (!data || typeof data !== 'object') {
        console.warn('Saved skills are not an object:', raw);
        keepBrokenSave(storage, profileId);
        return null;
    }

    return {
        version: typeof data.version === 'number' ? data.version : 1,
        // The oldest saves stored the skills at the root, without `{ skills }`.
        skills: data.skills || data,
        theme: data.theme,
        stats: data.stats,
    };
};

/**
 * @param {{ set: (key: string, value: string) => void }} storage
 * @param {number} profileId
 * @param {{ skills: object, theme: string, stats: object }} save
 */
export const writeProfileSave = (storage, profileId, { skills, theme, stats }) => {
    storage.set(
        STORAGE_KEYS.skills(profileId),
        JSON.stringify({ version: SAVE_VERSION, skills, theme, stats }),
    );
};

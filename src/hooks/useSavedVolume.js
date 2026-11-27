import { useCallback, useState } from 'react';

/**
 * A volume (0 to 1) kept between launches (DEBT-P-14).
 *
 * Reads the saved value once, when the game starts; a missing, unreadable or out-of-range
 * value, or a blocked storage, gives `fallback`. A change made by the player is saved under `key`; nothing is
 * written at startup, so a first launch writes the same keys as before. Shared by all profiles, like
 * the language: it is a setting of the device, not of the player.
 *
 * @param {{ get: (key: string) => string | null, set: (key: string, value: unknown) => void }} storage
 * @param {string} key storage key (see `STORAGE_KEYS` in `services/config.js`)
 * @param {number} fallback volume used when nothing valid is saved
 * @returns {[number, (volume: number) => void]}
 */
export const useSavedVolume = (storage, key, fallback) => {
    const [volume, setVolume] = useState(() => {
        let saved;
        try {
            saved = storage.get(key);
        } catch {
            return fallback; // storage blocked: same as nothing saved
        }
        if (saved === null || saved.trim() === '') return fallback;
        const value = Number(saved);
        return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
    });
    const change = useCallback((next) => {
        setVolume(next);
        try {
            storage.set(key, next);
        } catch {
            // storage blocked or full: the volume still changes, it is just not kept
        }
    }, [storage, key]);
    return [volume, change];
};

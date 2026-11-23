/**
 * The three player profiles: which one is open, their names, their parental check.
 *
 * Moved out of `App.jsx` (DEBT-P-11). Same storage keys and same values as before, so
 * existing saves load unchanged. Skills, theme and stats of a profile are not here:
 * they live in `src/platform/profileSave.js`.
 */
import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../services/config.js';
import { useServices } from '../services/servicesContext.js';

export const DEFAULT_PROFILE_NAMES = Object.freeze({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' });
export const DEFAULT_PARENT_STATUS = Object.freeze({ 1: false, 2: false, 3: false });

const readJson = (storage, key, fallback) => {
    const raw = storage.get(key);
    return raw ? JSON.parse(raw) : { ...fallback };
};

export const useProfiles = () => {
    const { storage } = useServices();

    const [currentProfile, setCurrentProfile] = useState(() => {
        const raw = storage.get(STORAGE_KEYS.CURRENT_PROFILE);
        return raw ? parseInt(raw, 10) : 1;
    });
    const [profileNames, setProfileNames] = useState(() =>
        readJson(storage, STORAGE_KEYS.PROFILE_NAMES, DEFAULT_PROFILE_NAMES),
    );
    const [parentStatus, setParentStatus] = useState(() =>
        readJson(storage, STORAGE_KEYS.PARENT_STATUS, DEFAULT_PARENT_STATUS),
    );

    useEffect(() => {
        storage.set(STORAGE_KEYS.CURRENT_PROFILE, currentProfile);
        storage.set(STORAGE_KEYS.PROFILE_NAMES, JSON.stringify(profileNames));
        storage.set(STORAGE_KEYS.PARENT_STATUS, JSON.stringify(parentStatus));
    }, [storage, currentProfile, profileNames, parentStatus]);

    const renameProfile = useCallback((id, name) => {
        setProfileNames((prev) => ({ ...prev, [id]: name }));
    }, []);

    const setParentVerified = useCallback((id, verified) => {
        setParentStatus((prev) => ({ ...prev, [id]: verified }));
    }, []);

    return {
        currentProfile,
        setCurrentProfile,
        profileNames,
        renameProfile,
        parentStatus,
        setParentVerified,
    };
};

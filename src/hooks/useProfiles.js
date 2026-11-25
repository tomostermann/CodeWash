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
import { useI18n } from '../i18n/i18nContext.js';
import { translateEnglish } from '../i18n/locales.js';

/**
 * Default name of a profile, in the language of the moment ("Player 1"). A name is data:
 * it is written once (first launch, profile reset) and never translated again, so a
 * name the player kept or typed does not change when the language does (ADR-0006).
 * @param {number} id 1 to 3
 * @param {Function} [t] translator of `useI18n()`, English by default
 */
export const defaultProfileName = (id, t = translateEnglish) =>
    t('menu.profile.defaultName', { number: id });

export const defaultProfileNames = (t = translateEnglish) => ({
    1: defaultProfileName(1, t),
    2: defaultProfileName(2, t),
    3: defaultProfileName(3, t),
});

export const DEFAULT_PROFILE_NAMES = Object.freeze(defaultProfileNames());
export const DEFAULT_PARENT_STATUS = Object.freeze({ 1: false, 2: false, 3: false });

const readJson = (storage, key, fallback) => {
    const raw = storage.get(key);
    return raw ? JSON.parse(raw) : { ...fallback };
};

export const useProfiles = () => {
    const { storage } = useServices();
    const { t } = useI18n();

    const [currentProfile, setCurrentProfile] = useState(() => {
        const raw = storage.get(STORAGE_KEYS.CURRENT_PROFILE);
        return raw ? parseInt(raw, 10) : 1;
    });
    const [profileNames, setProfileNames] = useState(() =>
        readJson(storage, STORAGE_KEYS.PROFILE_NAMES, defaultProfileNames(t)),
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

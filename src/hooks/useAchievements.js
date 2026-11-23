/**
 * Achievements on screen: which ones are unlocked, and the toast when a new one is.
 *
 * Moved out of `App.jsx` (DEBT-P-11). The rules themselves stay in
 * `src/utils/achievementUtils.js`; this hook only turns them into React state.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    getNewlyUnlockedAchievements,
    getNewTierAchievements,
    isAchievementUnlocked,
} from '../utils/achievementUtils.js';
import { playAchievement } from '../utils/soundManager.js';

/** One-time achievements shown as unlocked in the drawer. */
const ONE_TIME_IDS = ['speed_demon', 'world_ender', 'monster_manual', 'perfectionist', 'full_set'];

/** How long the toast stays on screen (ms). */
export const TOAST_DURATION = 6000;

/**
 * @param {object} options
 * @param {object} options.stats player stats of the open profile
 * @param {object} options.skills skills of the open profile
 * @param {() => void} [options.onUnlock] sound played with the toast
 */
export const useAchievements = ({ stats, skills, onUnlock = playAchievement }) => {
    const [achievementToast, setAchievementToast] = useState(null);

    const unlockedAchievements = useMemo(
        () => ONE_TIME_IDS.filter((id) => isAchievementUnlocked(id, stats, skills)),
        [stats, skills],
    );

    /** Compare before/after a change and show a toast for the first new unlock, if any. */
    const checkAchievements = useCallback(
        (oldStats, newStats, oldSkills, newSkills) => {
            const newlyUnlocked = getNewlyUnlockedAchievements(oldStats, newStats, oldSkills, newSkills);
            const newTiers = getNewTierAchievements(oldStats, newStats, oldSkills, newSkills);
            if (newlyUnlocked.length > 0) {
                setAchievementToast({ achievementId: newlyUnlocked[0], tierIndex: null });
                onUnlock();
            } else if (newTiers.length > 0) {
                setAchievementToast({
                    achievementId: newTiers[0].achievementId,
                    tierIndex: newTiers[0].tierIndex,
                });
                onUnlock();
            }
        },
        [onUnlock],
    );

    // DEBT-P-13: the timer is never cleared, kept as is (same behavior as before the move).
    useEffect(() => {
        if (achievementToast) {
            setTimeout(() => setAchievementToast(null), TOAST_DURATION);
        }
    }, [achievementToast]);

    return { achievementToast, unlockedAchievements, checkAchievements };
};

/**
 * The game save of the open profile: skills, theme, stats and border cosmetics.
 *
 * Moved out of `App.jsx` (DEBT-P-11). It loads the profile's save, writes it back on
 * every change, and reloads everything at once on a profile switch (`loadProfile`,
 * DEBT-P-10). The save format is in `src/platform/profileSave.js`; the code below is
 * the same as it was in `App.jsx`, only moved.
 */
import { useEffect, useState } from 'react';
import { SKILL_DATA } from '../constants/gameData';
import { keepBrokenSave, readProfileSave, writeProfileSave } from '../platform/profileSave.js';
import { STORAGE_KEYS } from '../services/config.js';
import { useServices } from '../services/servicesContext.js';
import { getDefaultStats, recordLoginDate } from '../utils/achievementUtils.js';
import {
    calculateMobHealth, getRandomBoss, getRandomFriendlyMob, getRandomMiniboss, getRandomMob,
} from '../utils/gameUtils.js';
import { getRandomAura } from '../utils/mobDisplayUtils.js';

/**
 * Fields added to the save over time, in the order the old code filled them (same
 * order of random draws). Each rule fills one field only when an old save lacks it.
 * `only`: the skills that have the field; `except`: the skills that do not.
 */
const LATE_FIELDS = [
    { field: 'memoryMob', only: ['memory'], make: (random) => getRandomFriendlyMob(random) },
    { field: 'patternMob', only: ['patterns'], make: (random) => getRandomMob(null, random) },
    { field: 'readingMob', only: ['reading'], make: (random) => getRandomMob(null, random) },
    { field: 'mathMob', only: ['math'], make: (random) => getRandomMob(null, random) },
    { field: 'writingMob', only: ['writing'], make: (random) => getRandomMob(null, random) },
    { field: 'readingMobAura', only: ['reading'], make: (random) => getRandomAura(random) },
    { field: 'mathMobAura', only: ['math'], make: (random) => getRandomAura(random) },
    { field: 'writingMobAura', only: ['writing'], make: (random) => getRandomAura(random) },
    { field: 'patternMobAura', only: ['patterns'], make: (random) => getRandomAura(random) },
    // Only skills that use encounter types (not cleaning or memory).
    { field: 'currentMiniboss', except: ['cleaning', 'memory'], make: (random) => getRandomMiniboss(random) },
    { field: 'currentBoss', except: ['cleaning', 'memory'], make: (random) => getRandomBoss(random) },
    { field: 'currentMinibossAura', except: ['cleaning', 'memory'], make: (random) => getRandomAura(random) },
    { field: 'currentBossAura', except: ['cleaning', 'memory'], make: (random) => getRandomAura(random) },
];

const appliesTo = (rule, key) =>
    rule.only ? rule.only.includes(key) : !rule.except.includes(key);

/**
 * Backward compatibility: complete one skill read from an old save, in place.
 * @param {string} key skill id
 * @param {object} skill saved values merged over the defaults
 * @param {{ next: () => number }} [random] draws the missing mobs and auras
 */
export const fillMissingFields = (key, skill, random) => {
    if (typeof skill.difficulty !== 'number') skill.difficulty = 1;
    if (!Array.isArray(skill.earnedBadges)) skill.earnedBadges = [];
    if (typeof skill.mobHealth !== 'number') {
        const diff = skill.difficulty || 1;
        skill.mobHealth = calculateMobHealth(diff);
        skill.mobMaxHealth = calculateMobHealth(diff);
    }
    if (typeof skill.lostLevel !== 'boolean') skill.lostLevel = false;
    if (skill.recoveryDifficulty === undefined) skill.recoveryDifficulty = null;
    for (const rule of LATE_FIELDS) {
        if (appliesTo(rule, key) && !skill[rule.field]) skill[rule.field] = rule.make(random);
    }
    return skill;
};

/**
 * @param {number} currentProfile id of the open profile (from useProfiles)
 */
export const usePersistence = (currentProfile) => {
    const { storage, clock, random } = useServices();

    const loadSkills = (profileId) => {
        const initial = {};
        // Initialize each skill with level, xp, currentMob, difficulty (1-7), earnedBadges array,
        // mobHealth for HP-based combat, and death/recovery state
        SKILL_DATA.forEach(skill => { 
            const initialDifficulty = 1;
            initial[skill.id] = { 
                level: 1, 
                xp: 0, 
                currentMob: getRandomMob(null, random),
                difficulty: initialDifficulty,  // Per-skill difficulty (1-7)
                earnedBadges: [], // Badge tiers won in play: 1-7 (boss level / 20, capped at MAX_DIFFICULTY in battle/rules.js). BADGE_TIERS has 8: tier 8 only comes from Parent Privilege
                mobHealth: calculateMobHealth(initialDifficulty), // Mob's current HP
                mobMaxHealth: calculateMobHealth(initialDifficulty), // Mob's max HP
                lostLevel: false, // True if player died and lost a level
                recoveryDifficulty: null, // Difficulty to suggest for recovery
                memoryMob: skill.id === 'memory' ? getRandomFriendlyMob(random) : null, // Stable mob for Memory card display
                patternMob: skill.id === 'patterns' ? getRandomMob(null, random) : null, // Stable hostile mob for Patterns card display
                currentMiniboss: getRandomMiniboss(random), // Stable miniboss for miniboss encounters
                currentBoss: getRandomBoss(random), // Stable boss for boss encounters
                readingMob: skill.id === 'reading' ? getRandomMob(null, random) : null, // Stable mob for Reading card display
                mathMob: skill.id === 'math' ? getRandomMob(null, random) : null, // Stable mob for Math card display
                writingMob: skill.id === 'writing' ? getRandomMob(null, random) : null, // Stable mob for Writing card display
                // Auras for each mob type
                readingMobAura: skill.id === 'reading' ? getRandomAura(random) : null,
                mathMobAura: skill.id === 'math' ? getRandomAura(random) : null,
                writingMobAura: skill.id === 'writing' ? getRandomAura(random) : null,
                patternMobAura: skill.id === 'patterns' ? getRandomAura(random) : null,
                currentMinibossAura: getRandomAura(random), // Aura for miniboss encounters
                currentBossAura: getRandomAura(random) // Aura for boss encounters
            }; 
        });
        const save = readProfileSave(storage, profileId);
        try { 
            if (save) { 
                const data = save.skills; 
                Object.keys(data).forEach(key => { 
                    // Merge first, then complete in place, as before: if completing throws,
                    // the saved values already merged are kept (checked against the old code).
                    initial[key] = { ...initial[key], ...data[key] };
                    fillMissingFields(key, initial[key], random);
                }); 
                return initial; 
            } 
        } catch (e) {
            console.warn('Failed to parse saved skills:', e);
            keepBrokenSave(storage, profileId);
        }
        return initial;
    };
    const loadTheme = (profileId) => readProfileSave(storage, profileId)?.theme || 'minecraft';
    
    const loadStats = (profileId) => {
        const stats = readProfileSave(storage, profileId)?.stats;
        // Merge with default stats to ensure all fields exist
        return stats ? { ...getDefaultStats(), ...stats } : getDefaultStats();
    };
    
    const getProfileStats = (id, liveSkills = null) => {
        const initial = {};
        SKILL_DATA.forEach(skill => { initial[skill.id] = { level: 1 }; });
        
        // Use live skills if provided (for current profile with pending state changes)
        if (liveSkills) {
            let totalLevel = 0;
            let highestLevel = 0;
            Object.values(liveSkills).forEach(s => {
                if (s && typeof s.level === 'number') {
                    totalLevel += s.level;
                    if (s.level > highestLevel) highestLevel = s.level;
                }
            });
            return { totalLevel, highestLevel, skills: liveSkills, theme: activeTheme };
        }
        
        const save = readProfileSave(storage, id);
        if (!save) return null;
        const skillsData = save.skills;
        const theme = save.theme || 'minecraft';
        let totalLevel = 0;
        let highestLevel = 0;
        Object.values(skillsData).forEach(s => {
            if (s && typeof s.level === 'number') {
                totalLevel += s.level;
                if (s.level > highestLevel) highestLevel = s.level;
            }
        });
        return { totalLevel, highestLevel, skills: skillsData, theme };
    };

    const [skills, setSkills] = useState(() => loadSkills(currentProfile));
    const [activeTheme, setActiveTheme] = useState(() => loadTheme(currentProfile));
    const [stats, setStats] = useState(() => loadStats(currentProfile));

    // Cosmetics state
    const loadBorder = (profileId) => storage.get(STORAGE_KEYS.borderEffect(profileId)) || 'solid';
    const loadBorderColor = (profileId) => storage.get(STORAGE_KEYS.borderColor(profileId)) || '#FFD700';
    const [selectedBorder, setSelectedBorder] = useState(() => loadBorder(currentProfile));
    const [borderColor, setBorderColor] = useState(() => loadBorderColor(currentProfile));

    useEffect(() => { 
        writeProfileSave(storage, currentProfile, { theme: activeTheme, skills, stats });
    }, [storage, skills, currentProfile, activeTheme, stats]);
    
    // Save cosmetics preferences
    useEffect(() => {
        storage.set(STORAGE_KEYS.borderEffect(currentProfile), selectedBorder);
        storage.set(STORAGE_KEYS.borderColor(currentProfile), borderColor);
    }, [storage, selectedBorder, borderColor, currentProfile]);

    /**
     * Load everything the save effects write for `profileId`. Contract: call it in the
     * SAME event handler as the profile change (`setCurrentProfile`), so React applies
     * both in one render. Called alone, the next render still has the old profile id and
     * the save effect writes the new profile's data into the old one (DEBT-P-10). The login effect only runs on mount, so today's
     * login is recorded here for the profile we open.
     */
    const loadProfile = (profileId) => {
        setSkills(loadSkills(profileId));
        setActiveTheme(loadTheme(profileId));
        const newStats = loadStats(profileId);
        setStats({ ...newStats, loginDates: recordLoginDate(newStats.loginDates || [], clock.today()) });
        setSelectedBorder(loadBorder(profileId));
        setBorderColor(loadBorderColor(profileId));
    };

    return {
        skills, setSkills, activeTheme, setActiveTheme, stats, setStats,
        selectedBorder, setSelectedBorder, borderColor, setBorderColor,
        loadProfile, getProfileStats,
    };
};

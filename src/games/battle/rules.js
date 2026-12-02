// Battle rules, without React: what a hit, a miss or a death does to a skill's state.
// useBattle (src/hooks/useBattle.js) calls them and plays the sounds and messages.
// Extracted from App.jsx (task 20); the behaviour is the one the characterization tests pin.
import {
    calculateDamage, calculateMobHealth, calculateXPReward, calculateXPToLevel, getEncounterType,
    getRandomBoss, getRandomFriendlyMob, getRandomMiniboss, getRandomMob,
} from '../../utils/gameUtils';
import { getRandomAura } from '../../utils/mobDisplayUtils';
import { addUniqueToArray } from '../../utils/achievementUtils';

export const MAX_PLAYER_HEALTH = 10;
export const MAX_DIFFICULTY = 7;
// A boss every 20 levels; beating one raises the difficulty and earns a badge
const BOSS_EVERY = 20;
// Games where one success beats the mob, whatever its health
const INSTANT_DEFEAT_GAMES = ['cleaning', 'memory'];
// Games whose card keeps its own mob between battles: [mob key, aura key]
const STABLE_MOBS = {
    reading: ['readingMob', 'readingMobAura'],
    math: ['mathMob', 'mathMobAura'],
    writing: ['writingMob', 'writingMobAura'],
    patterns: ['patternMob', 'patternMobAura'],
};

const difficultyOf = (skill) => skill.difficulty || 1;

/**
 * Difficulty of the challenges for a whole battle: one more against a miniboss (max 7).
 * @param {object} skill - State of the skill (level, difficulty)
 */
export const battleDifficultyFor = (skill) => {
    const difficulty = difficultyOf(skill);
    return getEncounterType(skill.level) === 'miniboss' ? Math.min(MAX_DIFFICULTY, difficulty + 1) : difficulty;
};

/**
 * Damage of one right answer, before the state changes.
 * Cleaning, memory and minibosses (except for cleaning) fall in one hit.
 * @returns {{ damage: number, perHit: number, isInstantDefeat: boolean, willDefeat: boolean }}
 *   damage is what the mob loses now, perHit what a normal hit takes (for the XP split)
 */
export const previewHit = (skill, gameId) => {
    const perHit = calculateDamage(skill.level, difficultyOf(skill));
    const isMiniboss = getEncounterType(skill.level) === 'miniboss' && gameId !== 'cleaning';
    const isInstantDefeat = INSTANT_DEFEAT_GAMES.includes(gameId) || isMiniboss;
    const damage = isInstantDefeat ? skill.mobHealth : perHit;
    return { damage, perHit, isInstantDefeat, willDefeat: skill.mobHealth - damage <= 0 };
};

// New mobs after a defeat, in the same order as before the extraction (the draws are random).
const refreshMobs = (next, skill, gameId, encounterType, random) => {
    if (gameId === 'memory') next.memoryMob = getRandomFriendlyMob(random);
    if (gameId === 'patterns') {
        next.patternMob = getRandomMob(skill.currentMob, random);
        next.patternMobAura = getRandomAura(random);
    } else if (STABLE_MOBS[gameId]) {
        const [mobKey, auraKey] = STABLE_MOBS[gameId];
        next[mobKey] = getRandomMob(skill[mobKey], random);
        next[auraKey] = getRandomAura(random);
    }
    if (encounterType === 'miniboss') {
        next.currentMiniboss = getRandomMiniboss(random);
        next.currentMinibossAura = getRandomAura(random);
    }
    if (encounterType === 'boss') {
        next.currentBoss = getRandomBoss(random);
        next.currentBossAura = getRandomAura(random);
    }
};

// Each boss level passed (20, 40...) raises the difficulty and may earn a badge.
// Cleaning never changes difficulty. Returns the boss levels that earned a new badge.
const passBosses = (next, fromLevel, gameId) => {
    const badgeLevels = [];
    if (gameId === 'cleaning') return badgeLevels;
    for (let level = fromLevel; level < next.level; level++) {
        if (level % BOSS_EVERY !== 0) continue;
        const tier = level / BOSS_EVERY;
        if (next.difficulty < MAX_DIFFICULTY) next.difficulty++;
        if (!next.earnedBadges.includes(tier) && tier <= MAX_DIFFICULTY) {
            next.earnedBadges.push(tier);
            badgeLevels.push(level);
        }
    }
    return badgeLevels;
};

/**
 * One right answer: the mob loses health and the player gets their share of the XP.
 * When the mob falls: the rest of the XP, new mobs, a lost level given back, level ups,
 * bosses passed, and a new mob with full health.
 * @param {object} skill - State of the skill before the hit
 * @param {string} gameId - The skill's id (reading, math...)
 * @param {{ next: () => number }} [random] - Draws the new mobs and auras
 * @returns {{ skill: object, defeated: boolean, encounterType: string, levelRestored: boolean,
 *   leveledUp: boolean, badgeLevels: number[] }}
 */
export const resolveHit = (skill, gameId, random) => {
    const { damage, perHit, isInstantDefeat } = previewHit(skill, gameId);
    const encounterType = getEncounterType(skill.level);
    const next = { ...skill, difficulty: difficultyOf(skill), earnedBadges: [...(skill.earnedBadges || [])] };
    const result = { skill: next, defeated: false, encounterType, levelRestored: false, leveledUp: false, badgeLevels: [] };

    // The mob's XP is split evenly between the hits it takes; the killing hit gets the rest
    const totalXP = calculateXPReward(next.difficulty, skill.level);
    const hitDamage = isInstantDefeat ? skill.mobMaxHealth : perHit;
    const xpPerHit = Math.floor(totalXP / Math.ceil(skill.mobMaxHealth / hitDamage));
    next.mobHealth = skill.mobHealth - damage;
    if (next.mobHealth > 0) {
        next.xp = skill.xp + xpPerHit;
        return result;
    }

    result.defeated = true;
    const hitsDealt = Math.ceil((skill.mobMaxHealth - skill.mobHealth) / hitDamage);
    next.xp = skill.xp + totalXP - hitsDealt * xpPerHit;
    refreshMobs(next, skill, gameId, encounterType, random);

    // A level lost by dying comes back with the next victory
    if (skill.lostLevel) {
        next.level += 1;
        next.lostLevel = false;
        next.recoveryDifficulty = null;
        result.levelRestored = true;
    }

    const xpToLevel = calculateXPToLevel(next.difficulty, next.level);
    if (next.xp >= xpToLevel) {
        const fromLevel = next.level;
        next.level += Math.floor(next.xp / xpToLevel);
        next.xp %= xpToLevel;
        result.leveledUp = true;
        result.badgeLevels = passBosses(next, fromLevel, gameId);
        if (next.level % BOSS_EVERY !== 0 && (next.level - 1) % BOSS_EVERY !== 0) next.currentMob = getRandomMob(skill.currentMob, random);
    }

    next.mobMaxHealth = calculateMobHealth(next.difficulty);
    next.mobHealth = next.mobMaxHealth;
    if (next.level % BOSS_EVERY !== 0) next.currentMob = getRandomMob(skill.currentMob, random);
    return result;
};

/**
 * Stats after a defeat: one more battle, and the mob, miniboss or boss counted.
 * @param {object} stats
 * @param {string} encounterType - 'hostile', 'miniboss' or 'boss'
 * @param {object} skill - State of the skill before the hit (names the beaten mob)
 */
export const statsAfterDefeat = (stats, encounterType, skill) => {
    const next = { ...stats, battlesThisSession: (stats.battlesThisSession || 0) + 1 };
    if (encounterType === 'boss') {
        next.totalBossesDefeated = (stats.totalBossesDefeated || 0) + 1;
        next.uniqueBossesDefeated = addUniqueToArray(stats.uniqueBossesDefeated || [], skill.currentBoss);
    } else if (encounterType === 'miniboss') {
        next.totalMinibossesDefeated = (stats.totalMinibossesDefeated || 0) + 1;
        next.uniqueMinibossesDefeated = addUniqueToArray(stats.uniqueMinibossesDefeated || [], skill.currentMiniboss);
    } else {
        next.totalMobsDefeated = (stats.totalMobsDefeated || 0) + 1;
        next.uniqueMobsDefeated = addUniqueToArray(stats.uniqueMobsDefeated || [], skill.currentMob);
    }
    return next;
};

/**
 * Dying costs one level (never under 1), given back by the next victory at one difficulty less.
 * @param {object} skill
 */
export const skillAfterDeath = (skill) => ({
    ...skill,
    level: Math.max(1, skill.level - 1),
    lostLevel: skill.level > 1,
    recoveryDifficulty: Math.max(1, difficultyOf(skill) - 1),
});

/**
 * A new difficulty chosen by the player: the mob comes back with the matching full health.
 * @param {object} skill
 * @param {number} difficulty
 */
export const skillWithDifficulty = (skill, difficulty) => {
    const mobMaxHealth = calculateMobHealth(difficulty);
    return { ...skill, difficulty, mobHealth: mobMaxHealth, mobMaxHealth };
};

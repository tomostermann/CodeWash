import { useRef, useState } from 'react';
import { BASE_ASSETS, SKILL_DATA } from '../constants/gameData';
import { getGame } from '../games/registry';
import {
    battleDifficultyFor, MAX_PLAYER_HEALTH, previewHit, resolveHit, skillAfterDeath, skillWithDifficulty,
    statsAfterDefeat,
} from '../games/battle/rules';
import { getEncounterType } from '../utils/gameUtils';
import {
    playDeath, playFail, playLevelUp, playMobDeath, playMobHurt, playNotification, playSuccessfulHit,
} from '../utils/soundManager';

const BOSS_HEALING_MS = 600;
const DAMAGE_NUMBER_MS = 800;
const DEATH_MS = 2000;
const LEVEL_RESTORED_MS = 2000;
const ACHIEVEMENT_CHECK_MS = 100;

const findSkill = (skillId) => SKILL_DATA.find((skill) => skill.id === skillId);

/**
 * The battle, out of App.jsx (task 20): which card is fighting, its challenge, the
 * player's hearts, the damage numbers, and what a right or wrong answer does.
 * The rules themselves are in src/games/battle/rules.js; this hook keeps the state,
 * plays the sounds and shows the messages. The microphone stays in App.jsx.
 *
 * @param {object} options
 * @param {object} options.skills - State of every skill (usePersistence)
 * @param {Function} options.setSkills
 * @param {Function} options.setStats
 * @param {Function} options.checkAchievements - (prevStats, newStats, prevSkills, newSkills) => void
 * @param {{ next: () => number }} options.random - Draws the challenges and the mobs, places the damage numbers
 * @param {(lootBox: object) => void} options.showLoot - Shows a badge won by beating a boss
 * @param {(challengeType: string) => void} [options.onNewChallenge] - After each new challenge
 * @param {() => void} [options.onDeath] - When the player dies (App.jsx turns the microphone off)
 */
export const useBattle = ({ skills, setSkills, setStats, checkAchievements, random, showLoot, onNewChallenge, onDeath }) => {
    const [battlingSkillId, setBattlingSkillId] = useState(null);
    // Challenges keep the difficulty the battle started with (a boss does not change mid-fight)
    const [battleDifficulty, setBattleDifficulty] = useState(null);
    const [challengeData, setChallengeData] = useState(null);
    const [playerHealth, setPlayerHealth] = useState(MAX_PLAYER_HEALTH);
    const [damageNumbers, setDamageNumbers] = useState([]);
    const [bossHealing, setBossHealing] = useState(null); // skillId of the boss being healed
    const [showDeathOverlay, setShowDeathOverlay] = useState(false);
    const [showLevelRestored, setShowLevelRestored] = useState(false);
    const damageIdRef = useRef(0);

    // Stats change, then the achievements are checked once the new stats are saved
    const updateStats = (update, prevSkills, nextSkills) => {
        setStats((prevStats) => {
            const newStats = update(prevStats);
            setTimeout(() => checkAchievements(prevStats, newStats, prevSkills, nextSkills), ACHIEVEMENT_CHECK_MS);
            return newStats;
        });
    };

    const die = () => {
        playDeath();
        onDeath?.();
        setShowDeathOverlay(true);
        updateStats((stats) => ({ ...stats, totalDeaths: (stats.totalDeaths || 0) + 1 }), skills, skills);
        if (battlingSkillId) setSkills((prev) => ({ ...prev, [battlingSkillId]: skillAfterDeath(prev[battlingSkillId]) }));
        setTimeout(() => {
            setBattlingSkillId(null);
            setShowDeathOverlay(false);
        }, DEATH_MS);
    };

    // A miss: a boss heals fully, any other mob costs the player a heart.
    const miss = () => {
        if (battlingSkillId && getEncounterType(skills[battlingSkillId].level) === 'boss') {
            setSkills((prev) => ({ ...prev, [battlingSkillId]: { ...prev[battlingSkillId], mobHealth: prev[battlingSkillId].mobMaxHealth } }));
            setBossHealing(battlingSkillId);
            setTimeout(() => setBossHealing(null), BOSS_HEALING_MS);
            playFail();
            return;
        }
        // The microphone answers through an old render: only the updater sees the real hearts
        setPlayerHealth((health) => {
            if (health - 1 > 0) {
                playFail();
                return health - 1;
            }
            die();
            return MAX_PLAYER_HEALTH;
        });
    };

    const showDamage = (skillId, skill, hit) => {
        const id = ++damageIdRef.current;
        // Drawn here, not in the updater: React runs an updater later, and may run it twice
        const x = random.next() * 100 - 50;
        const y = random.next() * 50 - 25;
        setDamageNumbers((prev) => [...prev, { id, skillId, val: hit.damage, x, y }]);
        setTimeout(() => setDamageNumbers((prev) => prev.filter((n) => n.id !== id)), DAMAGE_NUMBER_MS);
        if (hit.willDefeat) playMobDeath(skill.currentMob);
        else playMobHurt(skill.currentMob);
        playSuccessfulHit();
    };

    const celebrate = (result, skillConfig) => {
        if (result.levelRestored) {
            setShowLevelRestored(true);
            setTimeout(() => setShowLevelRestored(false), LEVEL_RESTORED_MS);
            playNotification();
        }
        for (const level of result.badgeLevels) {
            showLoot({ level, skillName: skillConfig.fantasyName, itemKey: 'newRank', img: BASE_ASSETS.badges.Wood });
            playNotification();
        }
        if (result.leveledUp) playLevelUp();
    };

    const hit = (skillId) => {
        const skillConfig = findSkill(skillId);
        const skill = skills[skillId];
        if (skillConfig.id !== 'memory') showDamage(skillId, skill, previewHit(skill, skillConfig.id));

        setSkills((prev) => {
            const result = resolveHit(prev[skillId], skillConfig.id, random);
            const nextSkills = { ...prev, [skillId]: result.skill };
            if (result.defeated) {
                updateStats((stats) => statsAfterDefeat(stats, result.encounterType, prev[skillId]), prev, nextSkills);
                celebrate(result, skillConfig);
            }
            return nextSkills;
        });

        // Memory ends with its single victory; the other games go on with a new challenge
        if (skillConfig.id === 'memory') {
            setBattlingSkillId(null);
            setBattleDifficulty(null);
            return;
        }
        const difficulty = battleDifficulty || skill.difficulty || 1;
        setChallengeData(getGame(skillConfig.challengeType).createChallenge(difficulty, random));
        onNewChallenge?.(skillConfig.challengeType);
    };

    /**
     * A game's answer: 'WRONG' is a miss, anything else hits the mob.
     * @param {string} skillId
     * @param {string} [value]
     */
    const answer = (skillId, value) => {
        if (value === 'WRONG') miss();
        else if (skillId) hit(skillId);
    };

    const startBattle = (skillId) => {
        const difficulty = battleDifficultyFor(skills[skillId]);
        setBattlingSkillId(skillId);
        setBattleDifficulty(difficulty);
        setChallengeData(getGame(findSkill(skillId).challengeType).createChallenge(difficulty, random));
    };

    const endBattle = () => {
        setBattlingSkillId(null);
        setBattleDifficulty(null);
        setChallengeData(null);
    };

    const setSkillDifficulty = (skillId, difficulty) => {
        setSkills((prev) => ({ ...prev, [skillId]: skillWithDifficulty(prev[skillId], difficulty) }));
    };

    return {
        battlingSkillId, challengeData, playerHealth, damageNumbers, bossHealing, showDeathOverlay, showLevelRestored,
        answer, startBattle, endBattle, setSkillDifficulty,
    };
};

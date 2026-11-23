// Contract 6: what every theme manifest must hold. The check runs when the themes are
// loaded (src/themes/index.js), so a broken theme is left out instead of breaking the game.
import { COSTUME_SLOTS } from './costumes.js';

// Mini-games a theme must name. Kept here (not read from gameData) to avoid an import
// cycle; tests/unit/themes.test.js checks it matches SKILL_DATA.
export const THEME_SKILL_IDS = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns', 'trivia'];
export const THEME_IMAGE_KEYS = ['background', 'logo', 'cardBack'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isAssetPath = (value) => isText(value) && value.startsWith('assets/');

const checkImages = (images) => {
    if (!images || typeof images !== 'object') return ['images is missing'];
    return THEME_IMAGE_KEYS
        .filter((key) => !isAssetPath(images[key]))
        .map((key) => `images.${key} must be a path starting with "assets/"`);
};

const checkSkills = (skills) => {
    if (!skills || typeof skills !== 'object') return ['skills is missing'];
    return THEME_SKILL_IDS
        .filter((id) => !isText(skills[id]?.name))
        .map((id) => `skills.${id}.name is missing`);
};

// Costumes are optional (Minecraft has none), but a theme that has them needs all 8.
const checkCostumes = (costumes) => {
    if (costumes === undefined) return [];
    if (!costumes || typeof costumes !== 'object') return ['costumes must be an object'];
    return COSTUME_SLOTS
        .filter((slot) => !isText(costumes[slot]?.name) || !isAssetPath(costumes[slot]?.img))
        .map((slot) => `costumes.${slot} needs a name and an image path`);
};

/**
 * Check a theme manifest against contract 6
 * @param {object} manifest - Theme manifest (see src/themes/minecraft.js)
 * @returns {string[]} - One message per problem, empty when the theme is valid
 */
export const validateTheme = (manifest) => {
    if (!manifest || typeof manifest !== 'object') return ['manifest is not an object'];
    const errors = [];
    if (!isText(manifest.id) || !/^[a-z0-9_-]+$/.test(manifest.id)) {
        errors.push('id must be lowercase letters, digits, "-" or "_"');
    }
    if (!isText(manifest.name)) errors.push('name is missing');
    return [
        ...errors,
        ...checkImages(manifest.images),
        ...checkSkills(manifest.skills),
        ...checkCostumes(manifest.costumes)
    ];
};

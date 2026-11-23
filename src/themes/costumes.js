// Mob costumes: a theme can dress the combat mobs with its own name and image.
// The mob keeps its Minecraft id inside the game (sounds, achievements, save), only
// what the player sees changes. Several mobs share one costume, so a theme needs
// 8 drawings instead of 28. A theme without costumes (Minecraft) shows the original mobs.

// Combat mob id → costume slot.
export const MOB_COSTUME_SLOT = {
    // Hostile mobs
    'Zombie': 'grunt', 'Drowned': 'grunt', 'Skeleton': 'grunt', 'Bogged': 'grunt',
    'Piglin': 'brute', 'Hoglin': 'brute', 'Pillager': 'brute', 'Parched': 'brute',
    'Creeper': 'critter', 'Slime': 'critter', 'Magma Cube': 'critter', 'Spider': 'critter',
    'Witch': 'caster', 'Evoker': 'caster', 'Enderman': 'caster', 'Breeze': 'caster',
    'Blaze': 'flyer', 'Ghast': 'flyer', 'Guardian': 'flyer', 'Phantom': 'flyer',
    // Miniboss mobs
    'Creaking': 'miniboss', 'Elder Guardian': 'miniboss', 'Ravager': 'miniboss', 'Wither Skeleton': 'miniboss',
    // Boss mobs
    'Ender Dragon': 'boss', 'Wither': 'boss',
    'Warden': 'overlord', 'Herobrine': 'overlord'
};

export const COSTUME_SLOTS = ['grunt', 'brute', 'critter', 'caster', 'flyer', 'miniboss', 'boss', 'overlord'];

/**
 * Build a theme's costumes from one name per slot. Each image is the slot's SVG
 * in the theme's own folder: assets/themes/ + themeId + /mobs/ + slot + .svg
 * @param {string} themeId - Theme id, also the folder name under assets/themes/
 * @param {Record<string, string>} names - Display name for each slot
 */
export const costumeSet = (themeId, names) =>
    Object.fromEntries(COSTUME_SLOTS.map((slot) => [
        slot,
        { name: names[slot], img: `assets/themes/${themeId}/mobs/${slot}.svg` }
    ]));

/**
 * Costume a theme gives to a mob
 * @param {object} themeData - Entry of THEME_CONFIG
 * @param {string} mobName - Mob id (Minecraft name)
 * @returns {{name: string, img: string}|null} - null when the theme keeps the original mob
 */
export const getMobCostume = (themeData, mobName) =>
    themeData?.assets?.costumes?.[MOB_COSTUME_SLOT[mobName]] ?? null;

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

const costumes = (theme, names) =>
    Object.fromEntries(COSTUME_SLOTS.map((slot) => [
        slot,
        { name: names[slot], img: `assets/themes/${theme}/mobs/${slot}.svg` }
    ]));

// All drawings are original, made by the team (no characters from the films or games
// the themes are inspired by, see DEBT-G-16).
export const THEME_MOB_COSTUMES = {
    kpop: costumes('kpop', {
        grunt: 'Shadow Imp',
        brute: 'Horned Brute',
        critter: 'Static Blob',
        caster: 'Mask Spirit',
        flyer: 'Neon Bat',
        miniboss: 'Drum Ogre',
        boss: 'Demon Idol',
        overlord: 'Shadow Queen'
    }),
    pokemon: costumes('pokemon', {
        grunt: 'Leafling',
        brute: 'Pebblor',
        critter: 'Bubblop',
        caster: 'Mystifox',
        flyer: 'Zapwing',
        miniboss: 'Thornox',
        boss: 'Volcadon',
        overlord: 'Abyssor'
    }),
    spy: costumes('spy', {
        grunt: 'Henchman',
        brute: 'Bodyguard',
        critter: 'Robo Spider',
        caster: 'Hypnotist',
        flyer: 'Spy Drone',
        miniboss: 'Tank Bot',
        boss: 'Dr. Monocle',
        overlord: 'The Mastermind'
    })
};

/**
 * Costume a theme gives to a mob
 * @param {object} themeData - Entry of THEME_CONFIG
 * @param {string} mobName - Mob id (Minecraft name)
 * @returns {{name: string, img: string}|null} - null when the theme keeps the original mob
 */
export const getMobCostume = (themeData, mobName) =>
    themeData?.assets?.costumes?.[MOB_COSTUME_SLOT[mobName]] ?? null;

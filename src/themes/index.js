// Theme registry: one manifest per theme (contract 6), checked when the game loads.
// Adding a theme = adding a manifest file and listing it in THEME_MANIFESTS.
import minecraft from './minecraft.js';
import kpop from './kpop.js';
import pokemon from './pokemon.js';
import spy from './spy.js';
import scifi from './scifi.js';
import fantasy from './fantasy.js';
import { validateTheme } from './validateTheme.js';

export const DEFAULT_THEME_ID = 'minecraft';
export const THEME_MANIFESTS = [minecraft, kpop, pokemon, spy, scifi, fantasy];

/**
 * Keep the valid manifests, report the others. The default theme is the fallback of
 * the whole game, so an invalid default theme stops the load.
 * @param {object[]} manifests - Theme manifests
 * @param {(message: string) => void} [warn] - Where problems are reported
 * @returns {object[]} - Valid manifests, in the same order
 */
export const loadThemes = (manifests, warn = (message) => console.warn(message)) => {
    const seen = new Set();
    const valid = manifests.filter((manifest) => {
        const errors = validateTheme(manifest);
        if (seen.has(manifest?.id)) errors.push(`id "${manifest.id}" is used twice`);
        if (errors.length > 0) {
            warn(`[themes] "${manifest?.id ?? '?'}" left out: ${errors.join('; ')}`);
            return false;
        }
        seen.add(manifest.id);
        return true;
    });
    if (!seen.has(DEFAULT_THEME_ID)) {
        throw new Error(`[themes] the default theme "${DEFAULT_THEME_ID}" is missing or invalid`);
    }
    return valid;
};

// Shape the rest of the game already reads (App.jsx, SkillCard).
export const toThemeConfig = (manifest) => ({
    id: manifest.id,
    name: manifest.name,
    style: { backgroundImage: `url('${manifest.images.background}')`, backgroundSize: 'cover', backgroundPosition: 'center' },
    assets: {
        logo: manifest.images.logo,
        cardBack: manifest.images.cardBack,
        mobs: manifest.mobImages ?? {},
        ...(manifest.costumes && { costumes: manifest.costumes })
    },
    skills: manifest.skills
});

export const THEMES = loadThemes(THEME_MANIFESTS);

export const THEME_CONFIG = Object.fromEntries(THEMES.map((manifest) => [manifest.id, toThemeConfig(manifest)]));

// Theme picker entries (CosmeticsDrawer, ProfileCard).
export const THEMES_LIST = THEMES.map((manifest) => ({ id: manifest.id, name: manifest.name, img: manifest.images.background }));

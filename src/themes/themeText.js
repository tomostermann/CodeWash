// Theme texts in the chosen language (locales/<code>/themes.json, keyed by theme id).
// A new theme can ship without translations: its manifest names then show as they are.

/**
 * @param {(key: string) => string} t - translator from useI18n()
 * @param {string} key - e.g. 'themes.kpop.skills.math'
 * @param {string} fallback - the manifest's own text
 */
export const themeText = (t, key, fallback) => {
    const text = t(key);
    return text === key ? fallback : text;
};

/** Name of a skill in a theme ("Decryption" for reading in K-Pop). */
export const themeSkillName = (t, themeId, skillId, fallback) =>
    themeText(t, `themes.${themeId}.skills.${skillId}`, fallback);

/** Name of a mob costume slot in a theme ("Shadow Imp" for grunt in K-Pop). */
export const themeCostumeName = (t, themeId, slot, fallback) =>
    themeText(t, `themes.${themeId}.costumes.${slot}`, fallback);

/**
 * App configuration read in one place: storage key names and the build mode.
 *
 * The key names were spread as string literals across `App.jsx` (DEBT-P-12). Changing
 * one of them breaks every existing save, so they are frozen here and covered by a test.
 */

export const STORAGE_KEYS = Object.freeze({
    /** Skills, theme and stats of one profile: `{ skills, theme, stats }`. */
    skills: (profileId) => `heroSkills_v23_p${profileId}`,
    /** Save from before profiles existed. Read by profile 1 only, never written. */
    LEGACY_SKILLS: 'heroSkills_v23',
    /** Copy of a save that could not be read, kept under its own key. */
    broken: (key) => `${key}_broken`,
    /** Id of the profile opened last (1, 2 or 3). */
    CURRENT_PROFILE: 'currentProfile_v1',
    /** `{ 1: name, 2: name, 3: name }` */
    PROFILE_NAMES: 'heroProfileNames_v1',
    /** `{ 1: boolean, 2: boolean, 3: boolean }`, true once the parental check passed. */
    PARENT_STATUS: 'heroParentStatus_v1',
    /** Border effect chosen by one profile (`solid`, `rainbow`…). */
    borderEffect: (profileId) => `borderEffect_p${profileId}`,
    /** Border color chosen by one profile (`#RRGGBB`). */
    borderColor: (profileId) => `borderColor_p${profileId}`,
    /** Time of the last Phantom (milliseconds), shared by all profiles. */
    PHANTOM_LAST_SPAWN: 'phantomEvent_lastSpawn_v1',
    /** Language chosen in the menu (`en`, `fr`…), shared by all profiles. */
    LANGUAGE: 'language_v1',
    /** Music volume (0 to 1), shared by all profiles. */
    BGM_VOLUME: 'bgmVolume_v1',
    /** Sound effects volume (0 to 1), shared by all profiles. */
    SFX_VOLUME: 'sfxVolume_v1',
});

/** True in `npm run dev`, false in a production build. */
export const isDev = Boolean(import.meta.env.DEV);

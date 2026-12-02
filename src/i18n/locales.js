/**
 * Finds the languages on disk. Adding a language = adding a folder, no code change:
 *
 *   src/i18n/locales/<code>/meta.json   { "name": "Français" }  shown in the language menu
 *   src/i18n/locales/<code>/<ns>.json   one file per namespace (menu, games, themes…)
 *
 * Vite bundles every matching file at build time (`import.meta.glob`).
 */
import { createTranslator, FALLBACK_LANGUAGE } from './translator.js';

/**
 * Builds `{ messages, languages }` from the files found.
 * Kept separate from `import.meta.glob` so tests can pass their own files.
 * @param {Record<string, { default: object }>} modules path → JSON module
 */
export const buildMessages = (modules) => {
    const messages = {};
    const languages = [];
    for (const [path, module] of Object.entries(modules)) {
        const match = /\/locales\/([^/]+)\/([^/]+)\.json$/.exec(path);
        if (!match) continue;
        const [, code, namespace] = match;
        messages[code] ??= {};
        if (namespace === 'meta') {
            languages.push({ code, name: module.default.name ?? code });
        } else {
            messages[code][namespace] = module.default;
        }
    }
    languages.sort((a, b) => a.code.localeCompare(b.code));
    return { messages, languages };
};

const LOCALE_FILES = import.meta.glob('./locales/*/*.json', { eager: true });

/** Every language shipped with the game. */
export const { messages: MESSAGES, languages: LANGUAGES } = buildMessages(LOCALE_FILES);

/**
 * English translator for code outside React (utils, constants) and for the default
 * context: same texts as before the i18n, so tests without a provider read English.
 */
export const translateEnglish = createTranslator({ messages: MESSAGES, language: FALLBACK_LANGUAGE });

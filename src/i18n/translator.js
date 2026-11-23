/**
 * The translator: turns a key into the text of the chosen language. Pure, no React.
 *
 * Messages are grouped by language, then by namespace (one JSON file each):
 *   { en: { menu: { play: 'Play' } }, fr: { menu: { play: 'Jouer' } } }
 * A key is `namespace.path`: `t('menu.play')`, `t('menu.reset.title')`.
 */

/** Language used when the chosen one lacks a key. Every key must exist in it. */
export const FALLBACK_LANGUAGE = 'en';

/** Reads `a.b.c` in a nested object; undefined when a step is missing. */
const lookup = (tree, key) =>
    key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), tree);

/**
 * Replaces `{name}` with `params.name`; an unknown `{x}` is left as is. Only the
 * object's own keys count, so `{constructor}` never shows `Object`'s function.
 */
const interpolate = (text, params) =>
    text.replace(/\{(\w+)\}/g, (match, name) =>
        Object.hasOwn(params, name) ? String(params[name]) : match,
    );

/**
 * @param {object} options
 * @param {Record<string, object>} options.messages all languages, see the file comment
 * @param {string} options.language the chosen language
 * @param {(message: string) => void} [options.warn] called once per missing key
 * @returns {(key: string, params?: Record<string, unknown>) => string}
 */
export const createTranslator = ({ messages, language, warn = console.warn }) => {
    const warned = new Set();
    const report = (message) => {
        if (warned.has(message)) return;
        warned.add(message);
        warn(message);
    };

    return (key, params) => {
        let text = lookup(messages[language], key);
        if (typeof text !== 'string' && language !== FALLBACK_LANGUAGE) {
            report(`[i18n] "${key}" missing in "${language}", using "${FALLBACK_LANGUAGE}"`);
            text = lookup(messages[FALLBACK_LANGUAGE], key);
        }
        if (typeof text !== 'string') {
            // Showing the key keeps the game usable and makes the gap visible.
            report(`[i18n] "${key}" missing in "${FALLBACK_LANGUAGE}"`);
            return key;
        }
        return interpolate(text, params ?? {});
    };
};

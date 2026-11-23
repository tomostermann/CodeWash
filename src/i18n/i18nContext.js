/**
 * React access to the translator: `const { t, language, setLanguage, languages } = useI18n()`.
 *
 * Without an `I18nProvider` (tests that render a component alone), `t` falls back to
 * English, so existing tests keep reading the same texts.
 */
import { createContext, useContext } from 'react';
import { LANGUAGES, MESSAGES } from './locales.js';
import { createTranslator, FALLBACK_LANGUAGE } from './translator.js';

/**
 * Language to open the game in: the saved choice, else the browser language if we
 * have it, else English. `fr-FR`, `fr_FR` and `FR` match `fr`.
 * @param {object} options
 * @param {string | null} options.saved value read from storage
 * @param {string | undefined} options.browser e.g. `navigator.language`
 * @param {{ code: string }[]} options.available
 */
export const pickLanguage = ({ saved, browser, available }) => {
    const codes = available.map((language) => language.code);
    if (saved && codes.includes(saved)) return saved;
    const base = browser?.toLowerCase().split(/[-_]/)[0];
    if (base && codes.includes(base)) return base;
    return FALLBACK_LANGUAGE;
};

export const I18nContext = createContext({
    language: FALLBACK_LANGUAGE,
    languages: LANGUAGES,
    setLanguage: () => {},
    t: createTranslator({ messages: MESSAGES, language: FALLBACK_LANGUAGE }),
});

/** The translator of the nearest `I18nProvider`, or English. */
export const useI18n = () => useContext(I18nContext);

import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../services/config.js';
import { useServices } from '../services/servicesContext.js';
import { I18nContext, pickLanguage } from './i18nContext.js';
import { LANGUAGES, MESSAGES } from './locales.js';
import { createTranslator } from './translator.js';

/** The saved language, or null when the storage cannot be read (blocked, private mode). */
const readSaved = (storage) => {
    try {
        return storage.get(STORAGE_KEYS.LANGUAGE);
    } catch {
        return null;
    }
};

/**
 * Gives the translator to every component below it and remembers the chosen language
 * through the storage service (ADR-0006).
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {Record<string, object>} [props.messages] tests pass their own texts
 * @param {{ code: string, name: string }[]} [props.languages]
 * @param {() => string | undefined} [props.getBrowserLanguage]
 */
const I18nProvider = ({
    children,
    messages = MESSAGES,
    languages = LANGUAGES,
    getBrowserLanguage = () => globalThis.navigator?.language,
}) => {
    const { storage } = useServices();
    const [language, setLanguageState] = useState(() =>
        pickLanguage({
            saved: readSaved(storage),
            browser: getBrowserLanguage(),
            available: languages,
        }),
    );

    const setLanguage = useCallback(
        (code) => {
            if (!languages.some((available) => available.code === code)) return;
            setLanguageState(code);
            // Remembering the choice is a comfort: if the storage fails, the game still
            // switches language for this session.
            try {
                storage.set(STORAGE_KEYS.LANGUAGE, code);
            } catch {
                // nothing to do: the language stays chosen until the game is closed
            }
        },
        [languages, storage],
    );

    // Screen readers and the browser (hyphenation, spellcheck) read the page language from
    // <html lang>; index.html says "en", so it follows the chosen language.
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const value = useMemo(
        () => ({ language, languages, setLanguage, t: createTranslator({ messages, language }) }),
        [language, languages, messages, setLanguage],
    );

    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export default I18nProvider;

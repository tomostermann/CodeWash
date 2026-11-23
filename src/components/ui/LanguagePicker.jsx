import { Globe } from 'lucide-react';
import { useI18n } from '../../i18n/i18nContext';

/**
 * One button per shipped language, built from `src/i18n/locales/<code>/` (ADR-0006):
 * adding a language folder adds its button, with no change here. Each name is written in
 * its own language (« Français », not « French »), so a player finds theirs whatever the
 * current language. The choice is common to every profile and saved by `I18nProvider`.
 */
const LanguagePicker = () => {
    const { t, language, languages, setLanguage } = useI18n();
    return (
        <div>
            <h3 className="text-xl text-blue-300 mb-5 font-bold flex items-center gap-3 uppercase tracking-wider">
                <Globe size={20} /> {t('menu.language.label')}
            </h3>
            <div className="flex flex-wrap gap-3" role="group" aria-label={t('menu.language.label')}>
                {languages.map(({ code, name }) => {
                    const isCurrent = code === language;
                    return (
                        <button
                            key={code}
                            type="button"
                            lang={code}
                            aria-pressed={isCurrent}
                            onClick={() => setLanguage(code)}
                            className={`px-5 py-2 rounded-lg border-2 font-bold text-lg transition-all ${
                                isCurrent
                                    ? 'border-yellow-400 bg-yellow-400/20 text-yellow-300'
                                    : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'
                            }`}
                        >
                            {name}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default LanguagePicker;

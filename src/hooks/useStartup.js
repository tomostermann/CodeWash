import { useEffect } from 'react';
import { useI18n } from '../i18n/i18nContext';
import { followProgress, pageNeeds } from '../services/preloader';
import { PROGRESS } from '../services/startup';

/** The game opens after this delay whatever happens: a stuck file must not lock the player out. */
export const STARTUP_TIMEOUT_MS = 8000;

/**
 * Keeps the loading screen up to date from the first render of the game to the moment
 * everything in the window is ready, then removes it.
 * @param {{ root: Element, screen: { setLabel: Function, setProgress: Function, hide: Function } }} options
 *   Stable objects, created once outside the render.
 */
export const useStartup = ({ root, screen }) => {
    const { t } = useI18n();

    useEffect(() => {
        screen.setLabel(t('menu.loading'));
    }, [screen, t]);

    useEffect(() => {
        let active = true;
        const open = () => {
            if (active) screen.hide();
        };
        const timer = setTimeout(open, STARTUP_TIMEOUT_MS);
        // The game is drawn when this runs: what is left is the files it shows.
        followProgress(pageNeeds(root), (ratio) => {
            if (active) screen.setProgress(PROGRESS.drawn + (1 - PROGRESS.drawn) * ratio);
        }).then(open);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [root, screen]);
};

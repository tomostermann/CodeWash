import React from 'react';
import ReactDOM from 'react-dom/client';
import Game from './Game.jsx';
import I18nProvider from './i18n/I18nProvider.jsx';

/**
 * Renders the game behind the loading screen. Loaded by `main.jsx`.
 * @param {object} screen the loading screen (`createLoadingScreen`)
 */
export const start = (screen, container = document.getElementById('root')) => {
    const root = ReactDOM.createRoot(container, {
        // A crash of the first drawing would leave the loading screen over an empty page.
        onUncaughtError: (error) => {
            screen.fail();
            reportError(error);
        },
    });
    root.render(
        <React.StrictMode>
            <I18nProvider>
                <Game root={container} screen={screen} />
            </I18nProvider>
        </React.StrictMode>,
    );
    return root;
};

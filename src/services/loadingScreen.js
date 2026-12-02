/**
 * The loading screen written in `index.html`: it is on screen before any script runs, and lives
 * outside React's root. This adapter is the only code that touches it. Without the element
 * (tests, hot reload) every call does nothing.
 */
export const LOADING_SCREEN_ID = 'loading-screen';

/** @param {Document} [doc] */
export const createLoadingScreen = (doc = document) => {
    let shown = 0;
    const find = (selector = '') => doc.querySelector(`#${LOADING_SCREEN_ID} ${selector}`.trim());

    return {
        setLabel: (text) => find()?.setAttribute('aria-label', text),
        /** @param {number} ratio from 0 to 1. The bar never goes back. */
        setProgress: (ratio) => {
            const screen = find();
            if (!screen || !find('[data-bar]')) return;
            shown = Math.max(shown, Math.floor(ratio * 100));
            screen.setAttribute('aria-valuenow', String(shown));
            find('[data-percent]').textContent = `${shown} %`;
            find('[data-bar]').style.transform = `scaleX(${shown / 100})`;
        },
        /** Opens the game: it can be reached by the keyboard and screen readers again. */
        hide: () => {
            doc.getElementById('root')?.removeAttribute('inert');
            find()?.remove();
        },
        /** Says that the game could not start. Once the game is open, does nothing. */
        fail: () => {
            if (!find()) return;
            find('[data-error]').hidden = false;
            find('[data-percent]')?.remove();
            find('.track')?.remove();
        },
    };
};

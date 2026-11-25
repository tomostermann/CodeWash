/**
 * Last part of the startup: the files the menu waits for, and how much of them is there.
 *
 * Nothing is estimated from a clock: the progress is the share of the tasks that are finished
 * (fonts, theme background, every image in the window). A missing file counts as finished, so it
 * can never keep the player out of the game.
 */

/** Calls `onProgress` with a ratio from 0 to 1 each time a task ends, well or not. */
export const followProgress = async (tasks, onProgress) => {
    let done = 0;
    const advance = () => {
        done += 1;
        onProgress(done / tasks.length);
    };
    onProgress(tasks.length === 0 ? 1 : 0);
    await Promise.all(tasks.map((task) => Promise.resolve(task).then(advance, advance)));
};

/** Resolves when an `<img>` is loaded, or failed. */
export const imageSettled = (image) =>
    image.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
              image.addEventListener('load', resolve, { once: true });
              image.addEventListener('error', resolve, { once: true });
          });

/** Loads a file that no `<img>` shows (the theme background is a CSS image). */
export const preloadImage = (url, createImage = () => new Image()) => {
    const image = createImage();
    image.src = url;
    return imageSettled(image);
};

/** A hidden image has no box at all; one not loaded yet has a box, which may be 0 wide. */
const isInWindow = (element) => {
    if (element.getClientRects().length === 0) return false;
    const box = element.getBoundingClientRect();
    return (
        box.right >= 0 && box.bottom >= 0 && box.left <= globalThis.innerWidth && box.top <= globalThis.innerHeight
    );
};

const backgroundUrls = (root) =>
    [...root.querySelectorAll('[style*="url("]')]
        .map((element) => /url\(["']?([^"')]+)/.exec(element.style.backgroundImage)?.[1])
        .filter(Boolean);

/**
 * Everything the page just rendered in `root` still needs before it can be shown.
 * Read from the page itself, not from a list: the mobs on the cards are drawn at random.
 * @param {Element} root
 * @param {{ fonts?: FontFaceSet, preload?: (url: string) => Promise<void> }} [options]
 * @returns {Promise<unknown>[]}
 */
export const pageNeeds = (root, { fonts = document.fonts, preload = preloadImage } = {}) => [
    ...(fonts ? [fonts.ready] : []),
    ...[...new Set(backgroundUrls(root))].map((url) => preload(url)),
    ...[...root.querySelectorAll('img')].filter(isInWindow).map(imageSettled),
];

/**
 * Tells if a drawer has been open at least once.
 *
 * The drawers stay in the page when closed (so that they slide), and so did their images: 13 MB
 * loaded at startup for drawers nobody had opened. Their images now wait for the first opening.
 * They stay afterwards: removing them would empty the drawer while it slides out.
 */
import { useState } from 'react';

/**
 * @param {boolean} isOpen
 * @returns {boolean} true from the first render where `isOpen` is true, and forever after.
 */
export const useWasOpened = (isOpen) => {
    const [wasOpened, setWasOpened] = useState(isOpen);
    // Set during the render and not in an effect: the images are there in the first open frame.
    if (isOpen && !wasOpened) setWasOpened(true);
    return wasOpened;
};

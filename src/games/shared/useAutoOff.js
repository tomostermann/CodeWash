import { useEffect } from 'react';

/**
 * Turns a flag back off `ms` after it went on (a hit, a wrong answer flashing red).
 * Raising it again while it is on does not restart the delay.
 * @param {boolean} isOn
 * @param {() => void} turnOff
 * @param {number} ms
 */
export const useAutoOff = (isOn, turnOff, ms) => {
    useEffect(() => {
        if (!isOn) return undefined;
        const timer = setTimeout(turnOff, ms);
        return () => clearTimeout(timer);
        // turnOff is a new function on each render: only isOn decides when the delay starts
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOn, ms]);
};

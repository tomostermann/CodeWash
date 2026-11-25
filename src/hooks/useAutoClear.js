import { useEffect } from 'react';

/**
 * Sets a value back to null after a delay, for messages that leave by themselves.
 * A new value gets its whole delay: the timer of the previous one is cleared (DEBT-P-13).
 * @param {unknown} value nothing is started while it is empty
 * @param {(value: null) => void} setValue the setter of `useState`, or any stable function
 * @param {number} delay in milliseconds
 */
export const useAutoClear = (value, setValue, delay) => {
    useEffect(() => {
        if (!value) return undefined;
        const timer = setTimeout(() => setValue(null), delay);
        return () => clearTimeout(timer);
    }, [value, setValue, delay]);
};

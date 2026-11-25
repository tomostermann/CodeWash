import { useRef, useState } from 'react';
import { playMismatch } from '../../utils/soundManager';

const WRONG_FLASH_MS = 500;
const REFOCUS_MS = 10;

/**
 * Typed-answer panels (math, writing): a wrong answer plays the "mismatch" sound and
 * shakes the slots for 500 ms, then clears the input and gives it the focus back.
 * @param {() => void} onReset - Clears the typed answer
 */
export const useWrongFlash = (onReset) => {
    const [isWrong, setIsWrong] = useState(false);
    const inputRef = useRef(null);
    const flashWrong = () => {
        setIsWrong(true);
        playMismatch();
        setTimeout(() => {
            setIsWrong(false);
            onReset();
            setTimeout(() => inputRef.current?.focus(), REFOCUS_MS);
        }, WRONG_FLASH_MS);
    };
    return { isWrong, inputRef, flashWrong };
};

// Bottom border of a letter slot: red on a wrong answer, green once typed.
export const slotStateClass = (isWrong, isTyped) => {
    if (isWrong) return 'border-red-500 bg-red-900/30';
    return isTyped ? 'border-green-500' : 'border-gray-600';
};

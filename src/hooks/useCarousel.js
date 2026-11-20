/**
 * The skill carousel: which card is in the center, dragging, clicking a side card.
 *
 * Moved out of `App.jsx` (DEBT-P-11). It knows nothing about skills or sounds: it turns
 * a list into 7 slots and tells the caller, through `onStep`, each time it moves.
 */
import { useState } from 'react';

/** Pixels to drag before the carousel moves one card. */
export const DRAG_THRESHOLD = 100;

/** Slots on each side of the center: 2 visible + 1 hidden for the entry/exit animation. */
const SIDE_SLOTS = 3;

/**
 * @param {object} options
 * @param {object[]} options.items cards, in carousel order
 * @param {boolean} [options.locked] true during a battle: nothing moves
 * @param {(direction: 1 | -1) => void} [options.onStep] called after each move
 */
export const useCarousel = ({ items, locked = false, onStep }) => {
    // Never wrapped: it only grows or shrinks, the slot `key` stays stable for React.
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);

    /** Move by `offset` cards, even when locked: the side arrows of App.jsx always work. */
    const step = (offset) => {
        setSelectedIndex((index) => index + offset);
        onStep?.(offset > 0 ? 1 : -1);
    };

    /** 7 slots, offsets -3 to +3, wrapping around the list. */
    const visibleItems = [];
    for (let offset = -SIDE_SLOTS; offset <= SIDE_SLOTS; offset++) {
        const index = selectedIndex + offset;
        const dataIndex = ((index % items.length) + items.length) % items.length;
        visibleItems.push({ ...items[dataIndex], offset, key: index });
    }

    const startDrag = (clientX) => {
        if (locked) return;
        setIsDragging(true);
        setDragStartX(clientX);
    };

    const moveDrag = (clientX) => {
        if (!isDragging || locked) return;
        const distance = dragStartX - clientX;
        if (Math.abs(distance) >= DRAG_THRESHOLD) {
            step(distance > 0 ? 1 : -1);
            setIsDragging(false);
        }
    };

    const endDrag = () => setIsDragging(false);

    const clickCard = (offset) => {
        if (locked || offset === 0) return;
        step(offset);
    };

    return { selectedIndex, isDragging, visibleItems, step, startDrag, moveDrag, endDrag, clickCard };
};

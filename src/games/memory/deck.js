import { FRIENDLY_MOBS } from '../../constants/gameData';

// Deal the pairs: pick `pairs` friendly mobs, double them and shuffle.
// (A sort with a random comparator: biased, but kept to play exactly as before.)
export const dealCards = (pairs, random) => {
    const shuffledMobs = Object.keys(FRIENDLY_MOBS).sort(() => random.next() - 0.5);
    const selectedMobs = shuffledMobs.slice(0, pairs);
    const deck = [...selectedMobs, ...selectedMobs].sort(() => random.next() - 0.5);
    return deck.map((mobKey, i) => ({ id: i, color: mobKey, img: FRIENDLY_MOBS[mobKey] }));
};

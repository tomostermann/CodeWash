// Tempo of the Simon sequence: how long each axolotl stays lit (onDelay) and dark
// (offDelay). Difficulty sets the starting speed and how many rounds it takes to reach
// the top speed; difficulty 7 is at top speed from the first round.
export const MAX_TEMPO_DELAY = 800; // slowest: difficulty 1, round 1
export const MIN_TEMPO_DELAY = 200; // fastest: difficulty 7, always

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (start, end, t) => start + (end - start) * clamp(t, 0, 1);

/**
 * @param {number} completedRounds - Rounds already won (0 for the first)
 * @param {number} difficulty - 1 to 7
 * @returns {{ onDelay: number, offDelay: number }} - In milliseconds
 */
export const getTempoDelays = (completedRounds, difficulty) => {
    const round = completedRounds + 1;
    const startingDelay = lerp(MAX_TEMPO_DELAY, MIN_TEMPO_DELAY, (difficulty - 1) / 6);
    // Difficulty 1: ~10 rounds to reach top speed; difficulty 7: 1 round (no acceleration)
    const maxRunwayRounds = lerp(10, 1, (difficulty - 1) / 6);
    const runwayProgress = maxRunwayRounds > 1 ? (round - 1) / (maxRunwayRounds - 1) : 1;
    const onDelay = clamp(lerp(startingDelay, MIN_TEMPO_DELAY, runwayProgress), MIN_TEMPO_DELAY, MAX_TEMPO_DELAY);
    // Dark time is ~35 % of the lit time, never under 100 ms
    const offDelay = Math.max(100, Math.round(onDelay * 0.35));
    return { onDelay, offDelay };
};

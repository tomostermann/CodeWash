/**
 * Clock adapter: the only way Plateforme code reads the current time.
 *
 * Code that needs "now" or "today" receives a clock (through `useServices()` or a
 * parameter) instead of calling `Date` itself. Tests pass a fake clock instead of
 * faking the global `Date` (see ADR-0003).
 */

/** Format a timestamp as `YYYY-MM-DD` in UTC, the format of `stats.loginDates`. */
export const toDay = (ms) => new Date(ms).toISOString().split('T')[0];

/**
 * @param {object} [options]
 * @param {() => number} [options.now] current time in milliseconds since the epoch
 */
export const createClock = ({ now = () => Date.now() } = {}) => ({
    /** Current time in milliseconds since the epoch. */
    now,
    /** Today's date as `YYYY-MM-DD` (UTC). */
    today: () => toDay(now()),
});

/**
 * Clock for tests: time only moves when the test says so.
 * @param {number|string|Date} [start] initial time (anything `new Date()` accepts)
 */
export const createFakeClock = (start = 0) => {
    let current = new Date(start).getTime();
    return {
        ...createClock({ now: () => current }),
        /** Jump to a given time. */
        set(time) {
            current = new Date(time).getTime();
        },
        /** Move forward by `ms` milliseconds. */
        advance(ms) {
            current += ms;
        },
    };
};

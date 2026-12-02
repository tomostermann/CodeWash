/**
 * The I/O services given to React components: storage, clock, random and speech.
 *
 * Components call `useServices()` instead of importing an adapter. Without a provider
 * they get the real services, so the app and the existing tests run unchanged; a test
 * wraps the tree in `<ServicesProvider services={...}>` to swap in fakes (ADR-0003).
 */
import { createContext, useContext } from 'react';
import { createClock } from './clock.js';
import { createRandom } from './random.js';
import { createSpeechService } from './speech.js';
import { createStorage } from './storage.js';

/**
 * Real services, with any of them replaced.
 * @param {Partial<{ storage: object, clock: object, random: object, speech: object }>} [overrides]
 */
export const createServices = (overrides = {}) => {
    // An override left undefined keeps the real service instead of erasing it.
    const given = Object.fromEntries(
        Object.entries(overrides).filter(([, service]) => service !== undefined),
    );
    return { storage: createStorage(), clock: createClock(), random: createRandom(), speech: createSpeechService(), ...given };
};

export const ServicesContext = createContext(createServices());

/** The services of the nearest `ServicesProvider`, or the real ones. */
export const useServices = () => useContext(ServicesContext);

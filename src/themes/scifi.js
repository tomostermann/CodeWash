// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
import { costumeSet } from './costumes.js';

export default {
    id: 'scifi',
    name: 'Sci-Fi',
    images: {
        // Background received with the project (assets/themes/Scifi.png), unused until now.
        background: 'assets/themes/Scifi.png',
        logo: 'assets/themes/scifi_logo.svg',
        cardBack: 'assets/themes/memorycard_scifi.svg'
    },
    // Original drawings by the team (DEBT-G-16), in assets/themes/scifi/mobs/.
    costumes: costumeSet('scifi', {
        grunt: 'Alien Trooper',
        brute: 'Asteroid Brute',
        critter: 'Space Blob',
        caster: 'Psychic Alien',
        flyer: 'UFO',
        miniboss: 'Mech Walker',
        boss: 'Space Kraken',
        overlord: 'Star Emperor'
    }),
    skills: {
        reading: { name: 'Signal Decoding', boss: 'Alien Linguist' },
        math: { name: 'Navigation', boss: 'Rogue AI' },
        writing: { name: 'Ship Log', boss: 'Space Clerk' },
        cleaning: { name: 'Cargo Bay', boss: 'Junk Golem' },
        memory: { name: 'Star Charts', boss: 'Shapeshifter' },
        patterns: { name: 'Hyperdrive', boss: 'Quantum Core' },
        trivia: { name: 'Galactic Archive', boss: 'Archive Keeper' }
    }
};

// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
import { costumeSet } from './costumes.js';

export default {
    id: 'pokemon',
    name: 'Pokemon',
    images: {
        background: 'assets/themes/pokemon.jpg',
        logo: 'assets/themes/pokemon_logo.png',
        cardBack: 'assets/themes/memorycard_pokemon.svg'
    },
    // Original creatures drawn by the team, no official characters (DEBT-G-16).
    costumes: costumeSet('pokemon', {
        grunt: 'Leafling',
        brute: 'Pebblor',
        critter: 'Bubblop',
        caster: 'Mystifox',
        flyer: 'Zapwing',
        miniboss: 'Thornox',
        boss: 'Volcadon',
        overlord: 'Abyssor'
    }),
    skills: {
        reading: { name: 'Spellcasting', boss: 'Lich King' },
        math: { name: 'Alchemy', boss: 'Golem' },
        writing: { name: 'Scribing', boss: 'Dragon' },
        cleaning: { name: 'Looting', boss: 'Mimic' },
        memory: { name: 'Runes', boss: 'Wisp' },
        patterns: { name: 'Rituals', boss: 'Cultist' },
        trivia: { name: 'Trainer Quiz', boss: 'Professor' }
    }
};

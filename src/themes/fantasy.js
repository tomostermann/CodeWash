// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
import { costumeSet } from './costumes.js';

export default {
    id: 'fantasy',
    name: 'Fantasy',
    images: {
        // Background received with the project (assets/themes/fantasy.png), unused until now.
        background: 'assets/themes/fantasy.png',
        logo: 'assets/themes/fantasy_logo.svg',
        cardBack: 'assets/themes/memorycard_fantasy.svg'
    },
    // Original drawings by the team (DEBT-G-16), in assets/themes/fantasy/mobs/.
    costumes: costumeSet('fantasy', {
        grunt: 'Goblin',
        brute: 'Troll',
        critter: 'Mushroom Sprite',
        caster: 'Dark Wizard',
        flyer: 'Giant Bat',
        miniboss: 'Stone Golem',
        boss: 'Dragon',
        overlord: 'Shadow King'
    }),
    skills: {
        reading: { name: 'Spellbook', boss: 'Dark Sorcerer' },
        math: { name: 'Alchemy', boss: 'Mad Alchemist' },
        writing: { name: 'Runes', boss: 'Rune Golem' },
        cleaning: { name: 'Treasure Hoard', boss: 'Mimic' },
        memory: { name: 'Enchanted Cards', boss: 'Trickster Fairy' },
        patterns: { name: 'Ancient Puzzles', boss: 'Sphinx' },
        trivia: { name: 'Oracle', boss: 'Wise Owl' }
    }
};

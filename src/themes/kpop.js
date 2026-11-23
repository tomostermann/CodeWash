// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
import { costumeSet } from './costumes.js';

export default {
    id: 'kpop',
    name: 'K-Pop Demon Hunters',
    images: {
        background: 'assets/themes/kpop.jpg',
        logo: 'assets/themes/kpop_logo.png',
        cardBack: 'assets/themes/memorycard_kpop.svg'
    },
    // Original drawings by the team (DEBT-G-16), in assets/themes/kpop/mobs/.
    costumes: costumeSet('kpop', {
        grunt: 'Shadow Imp',
        brute: 'Horned Brute',
        critter: 'Static Blob',
        caster: 'Mask Spirit',
        flyer: 'Neon Bat',
        miniboss: 'Drum Ogre',
        boss: 'Demon Idol',
        overlord: 'Shadow Queen'
    }),
    skills: {
        reading: { name: 'Decryption', boss: 'Cyborg King' },
        math: { name: 'Engineering', boss: 'Mecha-Brain' },
        writing: { name: 'Hacking', boss: 'Mainframe' },
        cleaning: { name: 'Waste Mgmt', boss: 'Trash Bot' },
        memory: { name: 'Droid Repair', boss: 'Droid' },
        patterns: { name: 'Navigation', boss: 'Star Map' },
        trivia: { name: 'Fan Quiz', boss: 'Quiz Host' }
    }
};

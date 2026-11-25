// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
import { costumeSet } from './costumes.js';

export default {
    id: 'spy',
    name: 'Spy',
    images: {
        background: 'assets/themes/spy.png',
        logo: 'assets/themes/spy_logo.svg',
        cardBack: 'assets/themes/memorycard_spy.svg'
    },
    // Original drawings by the team (DEBT-G-16), in assets/themes/spy/mobs/.
    costumes: costumeSet('spy', {
        grunt: 'Henchman',
        brute: 'Bodyguard',
        critter: 'Robo Spider',
        caster: 'Hypnotist',
        flyer: 'Spy Drone',
        miniboss: 'Tank Bot',
        boss: 'Dr. Monocle',
        overlord: 'The Mastermind'
    }),
    skills: {
        reading: { name: 'Intel Analysis', boss: 'Double Agent' },
        math: { name: 'Gadgetry', boss: 'Mad Scientist' },
        writing: { name: 'Forgery', boss: 'Bureaucrat' },
        cleaning: { name: 'Evidence', boss: 'Safe' },
        memory: { name: 'Identities', boss: 'Mole' },
        patterns: { name: 'Code Breaking', boss: 'Hacker' },
        trivia: { name: 'Interrogation', boss: 'Informant' }
    }
};

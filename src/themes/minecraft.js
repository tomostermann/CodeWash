// Theme manifest (contract 6). See src/themes/validateTheme.js for the rules.
export default {
    id: 'minecraft',
    name: 'Minecraft',
    images: {
        background: 'assets/themes/minecraft.png',
        logo: 'assets/themes/minecraft_logo.png',
        cardBack: 'assets/themes/memorycard.jpg'
    },
    // Minecraft keeps the original mobs: no costumes. These images are a fallback
    // for names the global mob lists do not hold (e.g. Axolotl).
    mobImages: {
        'Zombie': 'assets/mobs/hostile/zombie.png',
        'Creeper': 'assets/mobs/hostile/creeper.png',
        'Skeleton': 'assets/mobs/hostile/skeleton.png',
        'Ender Dragon': 'assets/mobs/boss/enderdragon.gif',
        'Axolotl': 'assets/mobs/axolotl/axolotl_pink.gif',
        'Spider': 'assets/mobs/hostile/spider.png',
        'Phantom': 'assets/mobs/hostile/phantom.gif',
        'Enderman': 'assets/mobs/hostile/enderman.png',
        'Blaze': 'assets/mobs/hostile/blaze.gif',
        'Ghast': 'assets/mobs/hostile/ghast.gif',
        'Slime': 'assets/mobs/hostile/slime.png',
        'Witch': 'assets/mobs/hostile/witch.png',
        'Pillager': 'assets/mobs/hostile/pillager.png',
        'Wither': 'assets/mobs/boss/wither.png',
        'Warden': 'assets/mobs/boss/warden.gif'
    },
    skills: {
        reading: { name: 'Reading', boss: 'Ender Dragon', mobType: 'Standard' },
        math: { name: 'Math', boss: 'Wither', mobType: 'Creeper' },
        writing: { name: 'Writing', boss: 'Warden', mobType: 'Skeleton' },
        cleaning: { name: 'Cleaning', boss: 'Ender Chest', mobType: 'Chest' },
        memory: { name: 'Memory', boss: 'Axolotl', mobType: 'Mascot' },
        patterns: { name: 'Pattern Recognition', boss: 'Iron Golem', mobType: 'Standard' },
        trivia: { name: 'Trivia', boss: 'Elder Guardian', mobType: 'Standard' }
    }
};

/**
 * Sound Manager Utility
 * Centralized sound management for the game including BGM shuffle, UI sounds, and mob sounds.
 */

import { createAudioService } from '../services/audio';
import { createRandom, pickOne } from '../services/random.js';

// Every sound goes through the audio adapter (src/services/audio.js).
let audioService = createAudioService();

/**
 * Replace the audio adapter (tests, or a muted mode).
 * @param {ReturnType<typeof createAudioService>} service
 */
export const setAudioService = (service) => {
    audioService = service;
};

// BGM tracks discovered from public/assets/sounds/bgm/
const BGM_TRACKS = [
    'assets/sounds/bgm/calm1.wav',
    'assets/sounds/bgm/calm2.wav',
    'assets/sounds/bgm/calm3.wav',
    'assets/sounds/bgm/piano1.wav',
    'assets/sounds/bgm/piano2.wav',
    'assets/sounds/bgm/piano3.wav'
];

// UI sound paths
const UI_SOUNDS = {
    actioncard_left: 'assets/sounds/ui/actioncard_left.wav',
    actioncard_right: 'assets/sounds/ui/actioncard_right.wav',
    click: 'assets/sounds/ui/click.wav',
    death: 'assets/sounds/ui/death.wav',
    fail: 'assets/sounds/ui/fail.wav',
    levelup: 'assets/sounds/ui/levelup.wav',
    notification: 'assets/sounds/ui/notification.wav',
    successful_hit: 'assets/sounds/ui/successful_hit.wav'
};

// Mob name to folder name mapping (handles differences between display names and folder names).
// Mobs with no sound folder of their own borrow the folder of a close mob (DEBT-G-06).
export const MOB_FOLDER_MAP = {
    // Hostile mobs
    'Zombie': 'zombie',
    'Creeper': 'creeper',
    'Skeleton': 'skeleton',
    'Spider': 'spider',
    'Enderman': 'endermen',
    'Blaze': 'blaze',
    'Ghast': 'ghast',
    'Slime': 'slime',
    'Phantom': 'phantom',
    'Piglin': 'piglin',
    'Hoglin': 'hoglin',
    'Drowned': 'drowned',
    'Pillager': 'pillager',
    'Evoker': 'evoker',
    'Guardian': 'guardian',
    'Magma Cube': 'magmacube',
    'Witch': 'illusionist', // no witch folder: magic illager
    'Bogged': 'skeleton', // swamp skeleton
    'Parched': 'stray', // desert skeleton
    'Breeze': 'vex', // small flying magic mob
    // Boss mobs
    'Ender Dragon': 'enderdragon',
    'Wither': 'wither',
    'Warden': 'zoglin', // no warden folder: deep growl
    // Miniboss mobs
    'Elder Guardian': 'elderguardian',
    'Ravager': 'ravager',
    'Wither Skeleton': 'wither_skeleton',
    'Creaking': 'irongolem', // no creaking folder: heavy, creaky
    // Friendly mobs
    'Cat': 'cat',
    'Chicken': 'chicken',
    'Cow': 'cow',
    'Pig': 'pig',
    'Sheep': 'sheep',
    'Wolf': 'wolf',
    'Dolphin': 'dolphin',
    'Fox': 'fox',
    'Panda': 'panda',
    'Parrot': 'parrot',
    'Horse': 'horse',
    'Turtle': 'turtle',
    'Rabbit': 'rabbit',
    'Bunny': 'rabbit',
    'Mooshroom': 'mooshroom',
    'Polar Bear': 'polarbear',
    'Llama': 'llama',
    'Bat': 'bat',
    'Bee': 'bee',
    'Villager': 'villager',
    'Iron Golem': 'irongolem',
    'Wandering Trader': 'wandering_trader',
    'Strider': 'strider'
};

// Mobs that make no sound on purpose (DEBT-G-06): Herobrine is a legend, silence fits him.
export const SILENT_MOBS = ['Herobrine'];

// Folders that hold only one of hurt/death: play the other one instead (DEBT-G-06).
const MOB_SOUND_FALLBACK = {
    enderdragon: { death: 'hurt' },
    magmacube: { death: 'hurt' },
    slime: { death: 'hurt' },
    phantom: { hurt: 'death' },
    spider: { hurt: 'death' }
};

// Class for managing BGM playback with shuffle
class BGMManager {
    constructor(random) {
        this.random = random;
        this.audio = null;
        this.volume = 0.3;
        this.isPlaying = false;
        this.currentTrackIndex = -1;
        this.tracks = [...BGM_TRACKS];
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.audio) {
            this.audio.volume = vol;
        }
    }

    getRandomTrack() {
        // Get a random track that's different from the current one
        const availableIndices = this.tracks
            .map((_, i) => i)
            .filter(i => i !== this.currentTrackIndex);
        
        // If only one track or no other tracks available, return current
        if (availableIndices.length === 0) {
            return this.currentTrackIndex >= 0 ? this.currentTrackIndex : 0;
        }
        
        return pickOne(availableIndices, this.random);
    }

    play() {
        if (!this.audio) {
            this.currentTrackIndex = this.getRandomTrack();
            this.audio = audioService.createTrack(this.tracks[this.currentTrackIndex]);
            this.audio.volume = this.volume;
            
            // When a track ends, play a new random track
            this.audio.addEventListener('ended', () => {
                this.playNextTrack();
            });
        }
        
        audioService.resume(this.audio, this.tracks[this.currentTrackIndex]);
        this.isPlaying = true;
    }

    playNextTrack() {
        this.currentTrackIndex = this.getRandomTrack();
        if (this.audio) {
            this.audio.src = this.tracks[this.currentTrackIndex];
            this.audio.volume = this.volume; // Ensure volume is set for new track
            audioService.resume(this.audio, this.tracks[this.currentTrackIndex]);
        }
    }

    pause() {
        if (this.audio) {
            this.audio.pause();
            this.isPlaying = false;
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }
}

/**
 * A new background music player. The caller keeps it (App.jsx makes one).
 * @param {object} [options]
 * @param {{ next: () => number }} [options.random] - Picks the tracks
 */
export const createBGMManager = ({ random = createRandom() } = {}) => new BGMManager(random);

// SFX volume (separate from BGM)
let sfxVolume = 0.5;

export const setSfxVolume = (vol) => {
    sfxVolume = vol;
};

export const getSfxVolume = () => sfxVolume;

/**
 * Play a UI sound
 * @param {string} soundName - Name of the UI sound (click, death, fail, levelup, etc.)
 */
export const playUISound = (soundName) => {
    const path = UI_SOUNDS[soundName];
    if (!path) return;
    audioService.play(path, sfxVolume);
};

/**
 * Play actioncard left sound
 */
export const playActionCardLeft = () => playUISound('actioncard_left');

/**
 * Play actioncard right sound
 */
export const playActionCardRight = () => playUISound('actioncard_right');

/**
 * Play click sound
 */
export const playClick = () => playUISound('click');

/**
 * Play death sound (player death)
 */
export const playDeath = () => playUISound('death');

/**
 * Play fail sound (player takes damage but doesn't die)
 */
export const playFail = () => playUISound('fail');

/**
 * Play level up sound
 */
export const playLevelUp = () => playUISound('levelup');

/**
 * Play notification sound
 */
export const playNotification = () => playUISound('notification');

/**
 * Play successful hit sound
 */
export const playSuccessfulHit = () => playUISound('successful_hit');

/**
 * Play achievement unlock sound
 * Uses the notification sound for achievement unlocks
 */
export const playAchievement = () => playUISound('notification');

/**
 * Get the folder name for a mob
 * @param {string} mobName - Display name of the mob
 * @returns {string|null} - Folder name or null if not found/mapped
 */
const getMobFolder = (mobName) => {
    // Only use explicit mappings to avoid loading non-existent files
    return MOB_FOLDER_MAP[mobName] || null;
};

/**
 * Path of a mob sound, after folder mapping and missing-file fallback
 * @param {string} mobName - Display name of the mob
 * @param {'hurt'|'death'|'say'} kind - Sound kind (files are named hurt.wav, death.wav, say.wav)
 * @returns {string|null} - Asset path, or null if the mob has no sound
 */
export const getMobSoundPath = (mobName, kind) => {
    const folder = getMobFolder(mobName);
    if (!folder) return null;
    const file = MOB_SOUND_FALLBACK[folder]?.[kind] ?? kind;
    return `assets/sounds/mob/${folder}/${file}.wav`;
};

const playMobSound = (mobName, kind) => {
    const path = getMobSoundPath(mobName, kind);
    if (path) audioService.play(path, sfxVolume);
};

/** Play mob hurt sound @param {string} mobName - Display name of the mob */
export const playMobHurt = (mobName) => playMobSound(mobName, 'hurt');

/** Play mob death sound @param {string} mobName - Display name of the mob */
export const playMobDeath = (mobName) => playMobSound(mobName, 'death');

/** Play mob say sound (for friendly mobs) @param {string} mobName - Display name of the mob */
export const playMobSay = (mobName) => playMobSound(mobName, 'say');

// ===== Mini-game sounds (moved from SkillCard, DEBT-G-11) =====

// Axolotl color → note file, so each color always sounds the same in the Simon game.
const AXOLOTL_NOTE_MAP = {
    'Pink': 'c4',
    'Cyan': 'd4',
    'Gold': 'e4',
    'Brown': 'f4',
    'Blue': 'g4',
    'Red': 'a4',
    'Green': 'b4',
    'Black': 'g5'
};

/**
 * Play the note of an axolotl color. Falls back to the click sound when the
 * color has no note or the note file cannot be played.
 * @param {string} color - Axolotl color (Pink, Cyan, ...)
 */
export const playAxolotlNote = (color) => {
    const noteName = AXOLOTL_NOTE_MAP[color];
    if (!noteName) {
        playClick();
        return;
    }
    audioService.play(`assets/sounds/axolotl/${noteName}.wav`, sfxVolume).then((played) => {
        if (!played) playClick();
    });
};

/**
 * Play the "pair found" / "sequence completed" sound.
 * Reuses the UI hit sound: the original match file never existed (DEBT-G-04).
 */
export const playMatch = () => audioService.play(UI_SOUNDS.successful_hit, sfxVolume);

/**
 * Play the "wrong answer" sound.
 * Reuses the UI fail sound: the original mismatch file never existed (DEBT-G-04).
 */
export const playMismatch = () => audioService.play(UI_SOUNDS.fail, sfxVolume);

// Export UI sound names for reference
export const UI_SOUND_NAMES = Object.keys(UI_SOUNDS);

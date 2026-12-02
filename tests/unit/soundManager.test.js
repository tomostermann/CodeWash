// Tests de caractérisation de soundManager : quel fichier est demandé pour chaque son,
// à quel volume. On remplace l'adapter audio par un faux avec setAudioService.
// Ces tests figent ce qui est demandé, assets.test.js vérifie ce qui existe.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  setAudioService,
  setSfxVolume,
  getSfxVolume,
  playUISound,
  playClick,
  playLevelUp,
  playAchievement,
  playMobHurt,
  playMobDeath,
  playMobSay,
  playAxolotlNote,
  playMatch,
  playMismatch,
  createBGMManager,
  UI_SOUND_NAMES,
} from '../../src/utils/soundManager.js'
import { createRandom } from '../../src/services/random.js'
import { BASE_ASSETS } from '../../src/constants/gameData.jsx'

let played
let nextResult

const fakeService = {
  play: vi.fn((src, volume) => {
    played.push([src, volume])
    return Promise.resolve(nextResult)
  }),
  createTrack: vi.fn((src) => ({ src, volume: 1, pause: vi.fn(), addEventListener: vi.fn() })),
  resume: vi.fn(() => Promise.resolve(true)),
}

// Laisse les .then() de playAxolotlNote s'exécuter.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  played = []
  nextResult = true
  vi.clearAllMocks()
  setAudioService(fakeService)
  setSfxVolume(0.5)
})

describe('sons d’interface', () => {
  it('liste les 8 sons UI', () => {
    expect(UI_SOUND_NAMES).toEqual([
      'actioncard_left',
      'actioncard_right',
      'click',
      'death',
      'fail',
      'levelup',
      'notification',
      'successful_hit',
    ])
  })

  it('joue le fichier du son au volume SFX', () => {
    setSfxVolume(0.8)
    playClick()
    playLevelUp()
    expect(played).toEqual([
      ['assets/sounds/ui/click.wav', 0.8],
      ['assets/sounds/ui/levelup.wav', 0.8],
    ])
    expect(getSfxVolume()).toBeCloseTo(0.8)
  })

  it('le succès réutilise le son de notification', () => {
    playAchievement()
    expect(played).toEqual([['assets/sounds/ui/notification.wav', 0.5]])
  })

  it('un nom inconnu ne joue rien', () => {
    playUISound('nope')
    expect(played).toEqual([])
  })
})

describe('sons de mobs', () => {
  it('hurt / death / say vont dans le dossier du mob', () => {
    playMobHurt('Enderman')
    playMobDeath('Zombie')
    playMobSay('Bunny')
    expect(played.map(([src]) => src)).toEqual([
      'assets/sounds/mob/endermen/hurt.wav',
      'assets/sounds/mob/zombie/death.wav',
      'assets/sounds/mob/rabbit/say.wav',
    ])
  })

  it('G-06 : un mob sans dossier emprunte celui d’un mob proche', () => {
    playMobHurt('Witch')
    playMobDeath('Bogged')
    expect(played.map(([src]) => src)).toEqual([
      'assets/sounds/mob/illusionist/hurt.wav',
      'assets/sounds/mob/skeleton/death.wav',
    ])
  })

  it('G-06 : un son absent du dossier est remplacé par l’autre son du mob', () => {
    playMobDeath('Magma Cube')
    playMobHurt('Phantom')
    expect(played.map(([src]) => src)).toEqual([
      'assets/sounds/mob/magmacube/hurt.wav',
      'assets/sounds/mob/phantom/death.wav',
    ])
  })

  it('G-06 : Herobrine reste silencieux exprès', () => {
    playMobHurt('Herobrine')
    playMobDeath('Herobrine')
    expect(played).toEqual([])
  })

  it('un mob sans correspondance ne joue rien', () => {
    playMobHurt('Axolotl')
    expect(played).toEqual([])
  })
})

describe('sons des mini-jeux', () => {
  it('chaque couleur d’axolotl a sa note', () => {
    for (const color of Object.keys(BASE_ASSETS.axolotls)) playAxolotlNote(color)
    expect(played.map(([src]) => src)).toEqual(
      ['c4', 'd4', 'e4', 'f4', 'g4', 'a4', 'b4', 'g5'].map((n) => `assets/sounds/axolotl/${n}.wav`),
    )
  })

  it('note introuvable : on rejoue le clic à la place', async () => {
    nextResult = false
    playAxolotlNote('Pink')
    await flush()
    expect(played.map(([src]) => src)).toEqual([
      'assets/sounds/axolotl/c4.wav',
      'assets/sounds/ui/click.wav',
    ])
  })

  it('couleur inconnue : clic directement', () => {
    playAxolotlNote('Purple')
    expect(played).toEqual([['assets/sounds/ui/click.wav', 0.5]])
  })

  it('DEBT-G-04 : match / mismatch jouent les sons UI "successful_hit" et "fail"', () => {
    playMatch()
    playMismatch()
    expect(played).toEqual([
      ['assets/sounds/ui/successful_hit.wav', 0.5],
      ['assets/sounds/ui/fail.wav', 0.5],
    ])
  })
})

describe('musique de fond', () => {
  it('crée une seule piste, au volume BGM, et la relance par l’adapter', () => {
    const bgm = createBGMManager()
    bgm.setVolume(0.2)
    bgm.play()
    expect(fakeService.createTrack).toHaveBeenCalledOnce()
    expect(fakeService.createTrack.mock.calls[0][0]).toMatch(/^assets\/sounds\/bgm\/.+\.wav$/)
    expect(bgm.audio.volume).toBeCloseTo(0.2)
    expect(fakeService.resume).toHaveBeenCalledOnce()
    expect(bgm.isPlaying).toBe(true)

    bgm.toggle()
    expect(bgm.audio.pause).toHaveBeenCalledOnce()
    expect(bgm.isPlaying).toBe(false)
  })

  // Suite relevée sur le code d'avant l'injection, Math.random remplacé par la même graine.
  it('graine donnée : même suite de pistes, sans toucher à Math.random (DEBT-G-12)', () => {
    const spy = vi.spyOn(Math, 'random')
    const bgm = createBGMManager({ random: createRandom({ seed: 2028 }) })
    bgm.play()
    const heard = [fakeService.createTrack.mock.calls[0][0]]
    for (let i = 0; i < 7; i++) {
      bgm.playNextTrack()
      heard.push(bgm.audio.src)
    }
    expect(heard.map((src) => src.split('/').at(-1))).toEqual([
      'calm1.wav',
      'piano3.wav',
      'calm2.wav',
      'calm3.wav',
      'calm2.wav',
      'piano3.wav',
      'calm1.wav',
      'calm2.wav',
    ])
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('deux lecteurs ne partagent rien (avant : une seule instance globale)', () => {
    const [first, second] = [createBGMManager(), createBGMManager()]
    first.setVolume(0.1)
    first.play()
    expect(second.volume).toBe(0.3)
    expect(second.isPlaying).toBe(false)
    expect(second.audio).toBeNull()
  })

  it('une seule piste : tirée une fois, puis rejouée sans tirage', () => {
    const random = { next: vi.fn(() => 0) }
    const bgm = createBGMManager({ random })
    bgm.tracks = ['seule.wav']
    bgm.play()
    bgm.playNextTrack()
    expect(bgm.audio.src).toBe('seule.wav')
    expect(random.next).toHaveBeenCalledOnce()
  })

  it('piste suivante : toujours différente de la précédente', () => {
    const bgm = createBGMManager()
    for (let i = 0; i < 20; i++) {
      const before = bgm.currentTrackIndex
      bgm.playNextTrack()
      expect(bgm.currentTrackIndex).not.toBe(before)
    }
  })
})

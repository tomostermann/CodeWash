// Tests unitaires de l'adapter audio (src/services/audio.js).
// On injecte un faux createAudio : aucun global à remplacer.
import { describe, it, expect, vi } from 'vitest'
import { createAudioService } from '../../src/services/audio.js'

// Faux élément audio : play() réussit, échoue (promesse rejetée) ou lève une exception.
const fakeElement = (behavior = 'ok') => ({
  volume: 1,
  play: vi.fn(() => {
    if (behavior === 'throws') throw new Error('not supported')
    return behavior === 'rejects' ? Promise.reject(new Error('404')) : Promise.resolve()
  }),
})

const setup = (behavior, options = {}) => {
  const created = []
  const warn = vi.fn()
  const service = createAudioService({
    createAudio: (src) => {
      const element = fakeElement(behavior)
      created.push({ src, element })
      return element
    },
    warn,
    isDev: true,
    ...options,
  })
  return { service, created, warn }
}

describe('createAudioService', () => {
  it('play : crée l’élément avec le chemin, règle le volume et le lance', async () => {
    const { service, created } = setup('ok')
    await expect(service.play('assets/a.wav', 0.4)).resolves.toBe(true)
    expect(created).toHaveLength(1)
    expect(created[0].src).toBe('assets/a.wav')
    expect(created[0].element.volume).toBeCloseTo(0.4)
    expect(created[0].element.play).toHaveBeenCalledOnce()
  })

  it('volume par défaut : 1', async () => {
    const { service, created } = setup('ok')
    await service.play('assets/a.wav')
    expect(created[0].element.volume).toBe(1)
  })

  it('fichier introuvable : résout à false, ne rejette jamais, et le signale', async () => {
    const { service, warn } = setup('rejects')
    await expect(service.play('assets/missing.wav')).resolves.toBe(false)
    expect(warn).toHaveBeenCalledExactlyOnceWith('[audio] cannot play "assets/missing.wav": 404')
  })

  it('play() qui lève une exception : résout à false aussi', async () => {
    const { service, warn } = setup('throws')
    await expect(service.play('assets/x.wav')).resolves.toBe(false)
    expect(warn).toHaveBeenCalledOnce()
  })

  it('un même chemin cassé n’est signalé qu’une fois', async () => {
    const { service, warn } = setup('rejects')
    await service.play('assets/missing.wav')
    await service.play('assets/missing.wav')
    await service.play('assets/other.wav')
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('hors développement : aucun message, le joueur ne voit rien', async () => {
    const { service, warn } = setup('rejects', { isDev: false })
    await expect(service.play('assets/missing.wav')).resolves.toBe(false)
    expect(warn).not.toHaveBeenCalled()
  })

  it('createTrack + resume : pour la musique de fond, élément créé une fois et relancé', async () => {
    const { service, created } = setup('ok')
    const track = service.createTrack('assets/bgm.wav')
    expect(track.play).not.toHaveBeenCalled()
    await expect(service.resume(track, 'assets/bgm.wav')).resolves.toBe(true)
    await service.resume(track, 'assets/bgm.wav')
    expect(created).toHaveLength(1)
    expect(track.play).toHaveBeenCalledTimes(2)
  })

  it('par défaut, utilise le constructeur Audio du navigateur', async () => {
    const instances = []
    vi.stubGlobal(
      'Audio',
      class {
        constructor(src) {
          this.src = src
          instances.push(this)
        }
        play() {
          return Promise.resolve()
        }
      },
    )
    await createAudioService({ isDev: false }).play('assets/a.wav')
    expect(instances.map((a) => a.src)).toEqual(['assets/a.wav'])
    vi.unstubAllGlobals()
  })

  it('par défaut, signale un fichier cassé dans la console', async () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const service = createAudioService({ createAudio: () => fakeElement('rejects'), isDev: true })
    await service.play('assets/missing.wav')
    expect(consoleWarn).toHaveBeenCalledWith('[audio] cannot play "assets/missing.wav": 404')
    consoleWarn.mockRestore()
  })
})

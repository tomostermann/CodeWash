// DEBT-P-14 : les volumes de la musique et des sons sont gardés entre deux lancements.
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import { useSavedVolume } from '../../../src/hooks/useSavedVolume.js'
import { createMemoryStorage } from '../../../src/services/storage.js'

const KEY = 'bgmVolume_v1'
const follow = (storage) => renderHook(() => useSavedVolume(storage, KEY, 0.3))

describe('useSavedVolume', () => {
  it('rien de sauvegardé : la valeur par défaut, et rien n’est écrit au lancement', () => {
    const storage = createMemoryStorage()
    const { result } = follow(storage)
    expect(result.current[0]).toBe(0.3)
    expect(storage.get(KEY)).toBeNull()
  })

  it('reprend le volume sauvegardé au lancement suivant', () => {
    const storage = createMemoryStorage()
    const first = follow(storage)
    act(() => first.result.current[1](0.8))
    expect(storage.get(KEY)).toBe('0.8')
    first.unmount()
    const next = follow(storage)
    expect(next.result.current[0]).toBe(0.8)
  })

  it('le volume coupé (0) est gardé, pas remplacé par la valeur par défaut', () => {
    const { result } = follow(createMemoryStorage({ [KEY]: '0' }))
    expect(result.current[0]).toBe(0)
  })

  it.each(['abc', '', '1.5', '-0.2', 'NaN'])(
    'valeur illisible ou hors de 0 à 1 (%j) : la valeur par défaut',
    (saved) => {
      const { result } = follow(createMemoryStorage({ [KEY]: saved }))
      expect(result.current[0]).toBe(0.3)
    },
  )
})

describe('stockage bloqué (mode privé, quota plein)', () => {
  const blocked = {
    get: () => {
      throw new Error('blocked')
    },
    set: () => {
      throw new Error('blocked')
    },
  }

  it('le jeu démarre avec la valeur par défaut, et changer le volume ne plante pas', () => {
    const { result } = renderHook(() => useSavedVolume(blocked, KEY, 0.3))
    expect(result.current[0]).toBe(0.3)
    act(() => result.current[1](0.6))
    expect(result.current[0]).toBe(0.6)
  })
})

describe('volumes dans le jeu (App)', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('les curseurs des réglages reprennent les volumes sauvegardés, et un changement est gardé', () => {
    localStorage.setItem('bgmVolume_v1', '0.8')
    localStorage.setItem('sfxVolume_v1', '0.1')
    render(<App />)
    const [music, sounds] = screen.getAllByRole('slider', { hidden: true })
    expect(music.value).toBe('0.8')
    expect(sounds.value).toBe('0.1')
    fireEvent.change(music, { target: { value: '0.25' } })
    expect(localStorage.getItem('bgmVolume_v1')).toBe('0.25')
  })
})

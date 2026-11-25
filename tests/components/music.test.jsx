// La musique vue depuis <App /> : démarrage au premier combat, curseur de volume, arrêt.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import { createAudioService } from '../../src/services/audio.js'
import { setAudioService } from '../../src/utils/soundManager.js'

let tracks

beforeEach(() => {
  localStorage.clear()
  tracks = []
  setAudioService({
    play: () => Promise.resolve(true),
    createTrack: (src) => {
      const track = { src, volume: 1, pause: vi.fn(), addEventListener: vi.fn() }
      tracks.push(track)
      return track
    },
    resume: () => Promise.resolve(true),
  })
})

afterEach(() => {
  cleanup()
  setAudioService(createAudioService())
  localStorage.clear()
})

const startBattle = () => fireEvent.click(screen.getByText('Enchant!'))

describe('musique du jeu', () => {
  it('démarre au premier combat, une seule piste, même en mode strict', () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    expect(tracks).toHaveLength(0)
    startBattle()
    expect(tracks).toHaveLength(1)
    expect(tracks[0].volume).toBe(0.3)
    expect(tracks[0].pause).not.toHaveBeenCalled()
  })

  it('suit le curseur de volume des réglages', () => {
    const { container } = render(<App />)
    startBattle()
    const [musicSlider] = container.querySelectorAll('input[type="range"]')
    fireEvent.change(musicSlider, { target: { value: '0.75' } })
    expect(tracks[0].volume).toBe(0.75)
  })

  it('s’arrête quand le jeu est retiré : jamais deux musiques à la fois', () => {
    const { unmount } = render(<App />)
    startBattle()
    unmount()
    expect(tracks[0].pause).toHaveBeenCalledOnce()
  })
})

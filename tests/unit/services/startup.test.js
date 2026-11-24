import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextPaint, PROGRESS, runStartup } from '../../../src/services/startup.js'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('runStartup', () => {
  it('shows each step before starting the next one', async () => {
    const log = []
    const screen = { setProgress: (ratio) => log.push(ratio) }
    const result = await runStartup({
      screen,
      loadEngine: async () => log.push('engine'),
      loadGame: async () => {
        log.push('game')
        return {
          start: (given) => {
            log.push('start')
            return given
          },
        }
      },
      paint: async () => log.push('paint'),
    })
    expect(log).toEqual([
      'paint',
      'engine',
      PROGRESS.engine,
      'paint',
      'game',
      PROGRESS.code,
      'paint',
      'start',
    ])
    expect(result).toBe(screen)
  })

  it.each([
    ['engine', { loadEngine: () => Promise.reject(new Error('missing')) }],
    ['game', { loadGame: () => Promise.reject(new Error('missing')) }],
  ])('says it when the %s cannot be loaded', async (_name, broken) => {
    const screen = { setProgress: () => {}, fail: vi.fn() }
    const options = { screen, loadEngine: async () => {}, paint: async () => {}, ...broken }
    await expect(runStartup(options)).rejects.toThrow('missing')
    expect(screen.fail).toHaveBeenCalledOnce()
  })

  it('goes forward, and leaves a share for the files of the menu', () => {
    const steps = [0, PROGRESS.engine, PROGRESS.code, PROGRESS.drawn, 1]
    expect(steps).toEqual([...new Set(steps)].sort((a, b) => a - b))
  })
})

describe('nextPaint', () => {
  it('waits for the next frame', async () => {
    let draw
    vi.stubGlobal('requestAnimationFrame', (callback) => (draw = callback))
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    const painted = vi.fn()
    nextPaint().then(painted)
    await vi.advanceTimersByTimeAsync(20)
    expect(painted).not.toHaveBeenCalled()
    draw()
    await vi.advanceTimersByTimeAsync(0)
    expect(painted).toHaveBeenCalledOnce()
  })

  it('does not wait forever in a hidden window, which draws nothing', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    const painted = vi.fn()
    nextPaint().then(painted)
    await vi.advanceTimersByTimeAsync(100)
    expect(painted).toHaveBeenCalledOnce()
  })
})

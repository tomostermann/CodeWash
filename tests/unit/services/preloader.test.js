import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  followProgress,
  imageSettled,
  pageNeeds,
  preloadImage,
} from '../../../src/services/preloader.js'

// Un faux chargeur : chaque tâche se termine quand le test le décide.
const deferred = () => {
  const task = {}
  task.promise = new Promise((resolve, reject) => Object.assign(task, { resolve, reject }))
  return task
}
const settle = () => new Promise((resolve) => setTimeout(resolve))

describe('followProgress', () => {
  it('moves by one share each time a task ends, in any order', async () => {
    const tasks = [deferred(), deferred(), deferred(), deferred()]
    const seen = []
    const end = followProgress(
      tasks.map((task) => task.promise),
      (ratio) => seen.push(ratio),
    )
    expect(seen).toEqual([0])
    tasks[2].resolve()
    await settle()
    expect(seen).toEqual([0, 0.25])
    tasks[0].resolve()
    tasks[3].resolve()
    await settle()
    expect(seen).toEqual([0, 0.25, 0.5, 0.75])
    tasks[1].resolve()
    await end
    expect(seen.at(-1)).toBe(1)
  })

  it('counts a failed task as finished: a missing file does not lock the game', async () => {
    const seen = []
    await followProgress([Promise.reject(new Error('404')), Promise.resolve()], (r) => seen.push(r))
    expect(seen).toEqual([0, 0.5, 1])
  })

  it('does not end while a task is pending', async () => {
    const pending = deferred()
    const ended = vi.fn()
    followProgress([pending.promise], () => {}).then(ended)
    await settle()
    expect(ended).not.toHaveBeenCalled()
    pending.resolve()
    await settle()
    expect(ended).toHaveBeenCalledOnce()
  })

  it('is complete at once with nothing to wait for', async () => {
    const seen = []
    await followProgress([], (ratio) => seen.push(ratio))
    expect(seen).toEqual([1])
  })
})

const fakeImage = (complete) => Object.assign(new EventTarget(), { complete })

describe('imageSettled and preloadImage', () => {
  it('is ready at once for an image already loaded', async () => {
    await expect(imageSettled(fakeImage(true))).resolves.toBeUndefined()
  })

  it.each(['load', 'error'])('waits for the %s event', async (event) => {
    const image = fakeImage(false)
    const ready = vi.fn()
    imageSettled(image).then(ready)
    await settle()
    expect(ready).not.toHaveBeenCalled()
    image.dispatchEvent(new Event(event))
    await settle()
    expect(ready).toHaveBeenCalledOnce()
  })

  it('asks for the file and waits for it', async () => {
    const image = fakeImage(false)
    const ready = vi.fn()
    preloadImage('assets/themes/minecraft.png', () => image).then(ready)
    expect(image.src).toBe('assets/themes/minecraft.png')
    image.dispatchEvent(new Event('load'))
    await settle()
    expect(ready).toHaveBeenCalledOnce()
  })

  it('uses a real image by default', () => {
    const asked = []
    vi.stubGlobal(
      'Image',
      class extends EventTarget {
        complete = false
        set src(url) {
          asked.push(url)
        }
      },
    )
    preloadImage('a.png')
    expect(asked).toEqual(['a.png'])
    vi.unstubAllGlobals()
  })
})

describe('pageNeeds', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const page = (html) => {
    document.body.innerHTML = `<div id="root">${html}</div>`
    return document.getElementById('root')
  }
  const place = (image, box) => {
    image.getBoundingClientRect = () => ({ left: 0, top: 0, right: 10, bottom: 10, ...box })
    image.getClientRects = () => [image.getBoundingClientRect()]
  }

  it('waits for the images in the window, not for those outside', () => {
    const root = page('<img src="in.png"><img src="left.png"><img src="below.png">')
    const [inside, left, below] = root.querySelectorAll('img')
    place(inside, {})
    place(left, { left: -800, right: -700 })
    place(below, { top: window.innerHeight + 1, bottom: window.innerHeight + 50 })
    expect(pageNeeds(root, { fonts: null })).toHaveLength(1)
  })

  it('waits for an image not loaded yet, 0 wide, but not for a hidden one', () => {
    const root = page('<img src="loading.png"><img src="hidden.png">')
    const [loading, hidden] = root.querySelectorAll('img')
    place(loading, { right: 0, bottom: 0 })
    hidden.getClientRects = () => []
    expect(pageNeeds(root, { fonts: null })).toHaveLength(1)
  })

  it('loads each CSS background once, and ignores gradients', () => {
    const root = page(`
      <div style="background-image: url('assets/themes/spy.png')"></div>
      <div style="background-image: url('assets/themes/spy.png')"></div>
      <div style="background-image: linear-gradient(red, blue)"></div>`)
    const preload = vi.fn(() => Promise.resolve())
    expect(pageNeeds(root, { fonts: null, preload })).toHaveLength(1)
    expect(preload.mock.calls).toEqual([['assets/themes/spy.png']])
  })

  it('waits for the fonts', async () => {
    const font = deferred()
    const [task] = pageNeeds(page(''), { fonts: { ready: font.promise } })
    font.resolve('loaded')
    await expect(task).resolves.toBe('loaded')
  })

  it('works where the page has no font API', () => {
    expect(pageNeeds(page(''))).toEqual([])
  })
})

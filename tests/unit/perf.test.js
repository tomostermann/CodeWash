import { describe, expect, it } from 'vitest'
import {
  BUDGET,
  METRICS,
  budgetApplies,
  checkBudget,
  commonFiles,
  frameStats,
  mannWhitney,
  median,
  percentile,
  summarize,
  toMarkdown,
  toMetrics,
} from '../../scripts/perf/stats.mjs'

// Écran à 100 Hz : une image toutes les 10 ms, lente au-delà de 15 ms.
const RAW = {
  processStart: 1000,
  windowShown: 1200,
  firstPaint: 1500,
  menuReady: 2000.4,
  files: [
    ['assets/items/book.gif', 12_206_000],
    ['index.html', 318_000],
  ],
  externalRequests: 3,
  domNodes: 2856,
  images: 230,
  refreshRate: 100,
  // Temps processeur cumulé, en secondes : 0,6 s de page et 1,5 s de dessin pendant 3 s de repos.
  idleCpu: { ms: 3000, before: { page: 2, drawing: 4 }, after: { page: 2.6, drawing: 5.5 } },
  idleFrames: [0, 10, 20, 30],
  carouselFrames: [0, 10, 40],
}

describe('percentile and median', () => {
  it('reads the value at the nearest rank, whatever the order', () => {
    expect(percentile([40, 10, 30, 20], 50)).toBe(20)
    expect(percentile([40, 10, 30, 20], 95)).toBe(40)
    expect(percentile([7], 1)).toBe(7)
  })

  it('takes the middle value, or the mean of the two middle ones', () => {
    expect(median([9, 1, 5])).toBe(5)
    expect(median([4, 1, 3, 2])).toBe(2.5)
  })

  it('is not moved by one slow launch', () => {
    expect(median([100, 101, 102, 103, 9000])).toBe(102)
  })

  it('gives null without values', () => {
    expect(percentile([], 95)).toBeNull()
    expect(median([])).toBeNull()
  })

  it('does not reorder the list it reads', () => {
    const values = [3, 1, 2]
    median(values)
    percentile(values, 50)
    expect(values).toEqual([3, 1, 2])
  })
})

describe('frameStats', () => {
  it('counts the frames per second and the slow frames', () => {
    expect(frameStats([0, 10, 20, 30], 100)).toEqual({ fps: 100, p95: 10, slowFrames: 0 })
    expect(frameStats([0, 10, 40], 100)).toEqual({ fps: 50, p95: 30, slowFrames: 50 })
  })

  it('follows the refresh rate of the screen', () => {
    // 16,7 ms par image : normal à 60 Hz, lent à 120 Hz.
    const frames = [0, 16.7, 33.4, 50.1]
    expect(frameStats(frames, 60).slowFrames).toBe(0)
    expect(frameStats(frames, 120).slowFrames).toBe(100)
  })

  it('gives null with fewer than two frames', () => {
    const nothing = { fps: null, p95: null, slowFrames: null }
    expect(frameStats([], 60)).toEqual(nothing)
    expect(frameStats([12], 60)).toEqual(nothing)
  })
})

describe('toMetrics', () => {
  it('counts every time from the start of the process', () => {
    expect(toMetrics(RAW)).toEqual({
      windowShown: 200,
      firstPaint: 500,
      menuReady: 1000,
      blankTime: 300,
      startupMB: 12.52,
      startupFiles: 2,
      externalRequests: 3,
      domNodes: 2856,
      images: 230,
      idlePageCpu: 20,
      idleDrawingCpu: 50,
      idleFps: 100,
      idleSlowFrames: 0,
      carouselFps: 50,
      carouselP95: 30,
      carouselSlowFrames: 50,
    })
  })

  it('has no blank time when the window opens already painted', () => {
    expect(toMetrics({ ...RAW, windowShown: 1600 }).blankTime).toBe(0)
  })

  it('never says the menu is ready before the first paint', () => {
    expect(toMetrics({ ...RAW, menuReady: 1400 }).menuReady).toBe(500)
  })

  it('gives no processor share for a process it could not read, instead of zero', () => {
    const idleCpu = { ...RAW.idleCpu, before: { page: 2 }, after: { page: 2.6 } }
    expect(toMetrics({ ...RAW, idleCpu })).toMatchObject({ idlePageCpu: 20, idleDrawingCpu: null })
    // Le processus de dessin a redémarré pendant la mesure : son compteur repart de zéro.
    const restarted = { ...RAW.idleCpu, after: { page: 2.6, drawing: 0.1 } }
    expect(toMetrics({ ...RAW, idleCpu: restarted }).idleDrawingCpu).toBeNull()
  })

  it('refuses a missing time instead of counting it as zero', () => {
    expect(() => toMetrics({ ...RAW, firstPaint: null })).toThrow('missing time: firstPaint')
  })

  it('fills exactly the metrics of the report', () => {
    expect(Object.keys(toMetrics(RAW))).toEqual(METRICS.map((metric) => metric.key))
  })
})

describe('summarize', () => {
  it('keeps the median, the minimum and the maximum', () => {
    const runs = [900, 1000, 1400].map((menuReady) => ({ ...toMetrics(RAW), menuReady }))
    expect(summarize(runs).menuReady).toEqual({ median: 1000, min: 900, max: 1400 })
  })

  it('ignores a launch without value, and says nothing when none has one', () => {
    const runs = [null, 60].map((idleFps) => ({ ...toMetrics(RAW), idleFps }))
    expect(summarize(runs).idleFps).toEqual({ median: 60, min: 60, max: 60 })
    expect(summarize([{ ...toMetrics(RAW), idleFps: null }]).idleFps).toBeNull()
  })
})

describe('mannWhitney', () => {
  it('finds two groups that do not mix, whatever the size of the gap', () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    expect(
      mannWhitney(
        a,
        a.map((v) => v + 9),
      ),
    ).toBeLessThan(0.001)
    expect(
      mannWhitney(
        a,
        a.map((v) => v + 9000),
      ),
    ).toBeLessThan(0.001)
  })

  it('gives the p-value worked out by hand, without and with ties', () => {
    // U = 0, moyenne 4,5, variance 9/12 × 7 = 5,25 : z = (4,5 − 0,5) / 2,291 = 1,746.
    expect(mannWhitney([1, 2, 3], [4, 5, 6])).toBeCloseTo(0.0809, 3)
    // Rangs 1, 3, 3 contre 3, 5,5, 5,5 : U = 1, variance 9/12 × (7 − 30/30) = 4,5, z = 1,414.
    expect(mannWhitney([1, 2, 2], [2, 3, 3])).toBeCloseTo(0.1573, 3)
  })

  it('finds nothing between equal groups', () => {
    expect(mannWhitney([5, 5, 5], [5, 5, 5])).toBe(1)
    expect(mannWhitney([1, 2, 3, 4], [1, 2, 3, 4])).toBeCloseTo(1, 5)
  })

  it('gives the same answer in both directions', () => {
    const [a, b] = [
      [3, 5, 5, 8, 9, 12],
      [5, 9, 11, 14, 15, 20],
    ]
    expect(mannWhitney(a, b)).toBeCloseTo(mannWhitney(b, a), 10)
  })

  it('sees a steady shift better with more launches, even when the ranges overlap', () => {
    // Le défaut de la première version : min–max se chevauchent dès qu'on mesure longtemps.
    const shifted = (n, by) => Array.from({ length: n }, (_, i) => ((i * 37) % 100) + by)
    expect(mannWhitney(shifted(5, 0), shifted(5, 40))).toBeGreaterThan(0.01)
    expect(mannWhitney(shifted(30, 0), shifted(30, 40))).toBeLessThan(0.01)
  })
})

describe('checkBudget', () => {
  const launches = (values) => [{ ...toMetrics(RAW), ...values }]
  const within = Object.fromEntries(BUDGET.map(({ key, max }) => [key, max]))
  const failed = (values) =>
    checkBudget(launches({ ...within, ...values }))
      .filter(({ ok }) => !ok)
      .map(({ key }) => key)

  it('only holds metrics that are measured', () => {
    const keys = METRICS.map((metric) => metric.key)
    expect(BUDGET.filter(({ key }) => !keys.includes(key))).toEqual([])
  })

  it('accepts a value at the limit, refuses the next one, for each line', () => {
    expect(failed({})).toEqual([])
    for (const { key, max } of BUDGET) expect(failed({ [key]: max + 0.01 })).toEqual([key])
  })

  it('judges the median: one bad launch is not enough', () => {
    const three = [1, 1, 99].map((factor) => ({ ...within, menuReady: 500 * factor }))
    expect(checkBudget(three).find(({ key }) => key === 'menuReady')).toMatchObject({
      value: 500,
      ok: true,
    })
  })

  it('refuses a metric that most launches could not measure', () => {
    const verdict = (values) =>
      checkBudget(values.map((carouselSlowFrames) => ({ ...within, carouselSlowFrames }))).find(
        ({ key }) => key === 'carouselSlowFrames',
      ).ok
    expect(verdict([0, null, null])).toBe(false)
    expect(verdict([0, null])).toBe(false)
    expect(verdict([0, 0, null])).toBe(true)
  })

  it('is only judged in the conditions it was chosen for', () => {
    expect(budgetApplies({ cpu: 4, offline: false })).toBe(true)
    expect(budgetApplies({ cpu: 1, offline: false })).toBe(false)
    expect(budgetApplies({ cpu: 4, offline: true })).toBe(false)
  })

  it('refuses a metric without value instead of letting it pass', () => {
    expect(failed({ carouselSlowFrames: null })).toEqual(['carouselSlowFrames'])
  })
})

describe('commonFiles', () => {
  it('keeps the files of every launch, heaviest first', () => {
    const raws = [
      {
        files: [
          ['menu.png', 10],
          ['mob-a.gif', 99],
          ['book.gif', 50],
        ],
      },
      {
        files: [
          ['book.gif', 50],
          ['mob-b.gif', 80],
          ['menu.png', 10],
        ],
      },
    ]
    expect(commonFiles(raws)).toEqual([
      ['book.gif', 50],
      ['menu.png', 10],
    ])
  })
})

describe('commonFiles, bundle names', () => {
  it('drops the hash of the bundle, so that two versions line up', () => {
    const files = [
      ['assets/index-DDghiE4w.js', 3],
      ['assets/index-D-PDBcQA.css', 2],
      ['assets/themes/minecraft_logo.png', 1],
    ]
    expect(commonFiles([{ files }]).map(([file]) => file)).toEqual([
      'assets/index.js',
      'assets/index.css',
      'assets/themes/minecraft_logo.png',
    ])
  })
})

describe('toMarkdown', () => {
  const version = (name, values, files = [['assets/items/book.gif', 12_206_000]]) => ({
    name,
    commit: 'abc1234',
    launches: values.map((o) => ({ ...toMetrics(RAW), ...o })),
    files,
  })
  const render = (before, after, files, baseFiles = [], conditions = { cpu: 4, offline: false }) =>
    toMarkdown({
      ...conditions,
      date: '2026-11-24',
      runs: before.length,
      machine: 'Test machine.',
      base: version('legacy-baseline', before, baseFiles),
      now: version('dev', after, files),
    })
  const row = (markdown, name) =>
    markdown.split('\n').find((line) => line.startsWith(`| ${name} |`))
  const nine = (from, step, key) =>
    Array.from({ length: 9 }, (_, i) => ({ [key]: from + i * step }))

  it('shows both versions and the weight of each file', () => {
    const markdown = render([{}], [{}])
    expect(row(markdown, 'Menu ready (ms)')).toBe(
      '| Menu ready (ms) | 1000 (1000–1000) | 1000 (1000–1000) | = |',
    )
    expect(markdown).toContain('| `assets/items/book.gif` | - | 12.21 |')
  })

  it('keeps a heavy file that was removed: it is the gain', () => {
    const markdown = render(
      [{}],
      [{}],
      [['index.html', 1000]],
      [['assets/items/book.gif', 12_206_000]],
    )
    expect(markdown).toContain('| `assets/items/book.gif` | 12.21 | - |')
  })

  it('says « = » only when every launch gives the same value', () => {
    const smooth = Array.from({ length: 9 }, () => ({ idleSlowFrames: 0 }))
    const uneven = smooth.map((_, i) => ({ idleSlowFrames: i < 5 ? 0 : 40 }))
    const name = 'Slow frames, menu at rest (%)'
    expect(row(render(smooth, smooth), name)).toMatch(/\| = \|$/)
    expect(row(render(smooth, uneven), name)).toContain('| 0 (0–40) | 0, not conclusive |')
  })

  it('says better or worse, in the direction of the metric', () => {
    const faster = render(nine(1000, 1, 'menuReady'), nine(400, 1, 'menuReady'))
    expect(row(faster, 'Menu ready (ms)')).toContain('-600 (-60 %), better')
    const choppier = render(nine(100, 1, 'idleFps'), nine(50, 1, 'idleFps'))
    expect(row(choppier, 'FPS, menu at rest')).toContain('-50 (-48 %), worse')
  })

  it('does not conclude on a small gap, or with too few launches', () => {
    const close = render(nine(1000, 50, 'menuReady'), nine(1010, 50, 'menuReady'))
    expect(row(close, 'Menu ready (ms)')).toContain('+10 (+1 %), not conclusive')
    const few = render([{ menuReady: 1000 }], [{ menuReady: 400 }])
    expect(row(few, 'Menu ready (ms)')).toContain('not conclusive')
  })

  it('shows the budget, met or not', () => {
    const markdown = render([{}], [{ startupMB: 0.5, menuReady: 99999 }])
    const line = (name) => row(markdown.split('## Budget')[1], name)
    expect(line('Files loaded at startup (MB)')).toContain('| 0.5 | yes |')
    expect(line('Menu ready (ms)')).toContain('| 99999 | **no** |')
  })

  it('does not judge the budget in other conditions', () => {
    const markdown = render([{}], [{}], [], [], { cpu: 1, offline: false })
    expect(markdown).toContain('Not judged')
    expect(markdown).not.toMatch(/\| yes \||\*\*no\*\*/)
  })

  it('handles a missing value and a reference at zero', () => {
    const markdown = render(
      nine(0, 0, 'externalRequests').map((o) => ({ ...o, idleFps: null })),
      nine(3, 0, 'externalRequests'),
    )
    expect(row(markdown, 'Requests to the Internet')).toContain('| +3, worse |')
    expect(row(markdown, 'FPS, menu at rest')).toContain('| n/a | 100 (100–100) |  |')
  })
})

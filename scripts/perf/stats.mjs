// Calculs du script de mesure (npm run perf), sans Electron : testés dans tests/unit/perf.test.js.

// Les mesures gardées, dans l'ordre du rapport. `lower` : plus petit = mieux.
export const METRICS = [
  { key: 'windowShown', label: 'Window visible (ms)', lower: true },
  { key: 'firstPaint', label: 'First contentful paint (ms)', lower: true },
  { key: 'menuReady', label: 'Menu ready (ms)', lower: true },
  { key: 'blankTime', label: 'Blank window (ms)', lower: true },
  { key: 'startupMB', label: 'Files loaded at startup (MB)', lower: true },
  { key: 'startupFiles', label: 'Files loaded at startup', lower: true },
  { key: 'externalRequests', label: 'Requests to the Internet', lower: true },
  { key: 'domNodes', label: 'DOM nodes', lower: true },
  { key: 'images', label: 'Images in the page', lower: true },
  { key: 'idlePageCpu', label: 'Processor used by the page, menu at rest (%)', lower: true },
  { key: 'idleDrawingCpu', label: 'Processor used to draw, menu at rest (%)', lower: true },
  { key: 'idleFps', label: 'FPS, menu at rest', lower: false },
  { key: 'idleSlowFrames', label: 'Slow frames, menu at rest (%)', lower: true },
  { key: 'carouselFps', label: 'FPS, carousel moving', lower: false },
  { key: 'carouselP95', label: 'Frame time p95, carousel moving (ms)', lower: true },
  { key: 'carouselSlowFrames', label: 'Slow frames, carousel moving (%)', lower: true },
]

// Le budget de performance (ADR-0008), pour la version mesurée, processeur ralenti 4 fois.
export const BUDGET = [
  { key: 'firstPaint', max: 500 },
  { key: 'menuReady', max: 800 },
  { key: 'blankTime', max: 150 },
  { key: 'startupMB', max: 3 },
  { key: 'externalRequests', max: 1 },
  { key: 'idleDrawingCpu', max: 70 },
  { key: 'idleSlowFrames', max: 1 },
  { key: 'carouselSlowFrames', max: 2 },
]

const round = (n, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits

// Valeur sous laquelle se trouvent p % des valeurs (rang le plus proche).
export function percentile(values, p) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)]
}

// La médiane et non la moyenne : un lancement ralenti par autre chose ne la déplace pas.
export function median(values) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

// timestamps : heure de chaque image affichée (requestAnimationFrame), en ms.
// Une image est lente si elle dure plus de 1,5 fois l'intervalle de l'écran : au moins une est sautée.
export function frameStats(timestamps, refreshRate) {
  const durations = timestamps.slice(1).map((time, i) => time - timestamps[i])
  if (durations.length === 0) return { fps: null, p95: null, slowFrames: null }
  const total = durations.reduce((sum, d) => sum + d, 0)
  const limit = (1000 / refreshRate) * 1.5
  const slow = durations.filter((d) => d > limit).length
  return {
    fps: round((durations.length * 1000) / total),
    p95: round(percentile(durations, 95)),
    slowFrames: round((slow * 100) / durations.length),
  }
}

// Part d'un cœur utilisée par un processus : temps processeur dépensé / temps passé. 100 = un cœur plein.
// Processus absent, ou compteur qui recule (processus redémarré) : on ne sait pas, donc null.
function cpuShare({ ms, before, after }, name) {
  const seconds = after[name] - before[name]
  return seconds >= 0 ? round((seconds * 100) / (ms / 1000)) : null
}

// Un lancement brut (run-electron.cjs) -> une valeur par mesure.
export function toMetrics(raw) {
  const idle = frameStats(raw.idleFrames, raw.refreshRate)
  const carousel = frameStats(raw.carouselFrames, raw.refreshRate)
  // Un temps manquant arrête la mesure : soustrait tel quel, null vaudrait 0 et donnerait un faux résultat.
  for (const key of ['processStart', 'windowShown', 'firstPaint', 'menuReady']) {
    if (!Number.isFinite(raw[key])) throw new Error(`missing time: ${key}`)
  }
  const since = (time) => Math.round(time - raw.processStart)
  return {
    windowShown: since(raw.windowShown),
    firstPaint: since(raw.firstPaint),
    // La page se croit prête juste avant que l'écran la montre : on garde le plus tardif des deux.
    menuReady: since(Math.max(raw.menuReady, raw.firstPaint)),
    // Fenêtre ouverte mais rien dedans. Jamais négatif : elle peut s'afficher déjà peinte.
    blankTime: Math.max(0, Math.round(raw.firstPaint - raw.windowShown)),
    startupMB: round(raw.files.reduce((sum, [, size]) => sum + size, 0) / 1e6, 2),
    startupFiles: raw.files.length,
    externalRequests: raw.externalRequests,
    domNodes: raw.domNodes,
    images: raw.images,
    idlePageCpu: cpuShare(raw.idleCpu, 'page'),
    idleDrawingCpu: cpuShare(raw.idleCpu, 'drawing'),
    idleFps: idle.fps,
    idleSlowFrames: idle.slowFrames,
    carouselFps: carousel.fps,
    carouselP95: carousel.p95,
    carouselSlowFrames: carousel.slowFrames,
  }
}

// Plusieurs lancements -> médiane, minimum et maximum de chaque mesure.
export function summarize(runs) {
  return Object.fromEntries(
    METRICS.map(({ key }) => {
      const values = runs.map((run) => run[key]).filter((value) => value !== null)
      if (values.length === 0) return [key, null]
      return [
        key,
        { median: round(median(values), 2), min: Math.min(...values), max: Math.max(...values) },
      ]
    }),
  )
}

// Fonction de répartition de la loi normale (approximation d'Abramowitz et Stegun, 7.1.26).
function normalCdf(z) {
  const t = 1 / (1 + (0.3275911 * Math.abs(z)) / Math.SQRT2)
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  const erf = 1 - poly * Math.exp((-z * z) / 2)
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2
}

// Test de Mann-Whitney : probabilité de voir un tel écart si les deux versions étaient identiques.
// Il compare des rangs, pas des moyennes : pas besoin de mesures « en cloche », et un lancement
// aberrant compte pour un rang. Approximation normale, avec correction des ex aequo.
export function mannWhitney(a, b) {
  const all = [...a.map((v) => [v, 0]), ...b.map((v) => [v, 1])].sort((x, y) => x[0] - y[0])
  let rankSumA = 0
  let ties = 0
  for (let i = 0; i < all.length; ) {
    let j = i
    while (j < all.length && all[j][0] === all[i][0]) j++
    const rank = (i + 1 + j) / 2 // rang moyen des ex aequo
    for (let k = i; k < j; k++) if (all[k][1] === 0) rankSumA += rank
    ties += (j - i) ** 3 - (j - i)
    i = j
  }
  const n = all.length
  const u = rankSumA - (a.length * (a.length + 1)) / 2
  const spread = ((a.length * b.length) / 12) * (n + 1 - ties / (n * (n - 1)))
  if (!(spread > 0)) return 1 // toutes les valeurs égales, ou trop peu de lancements
  const distance = Math.max(0, Math.abs(u - (a.length * b.length) / 2) - 0.5)
  return 2 * (1 - normalCdf(distance / Math.sqrt(spread)))
}

// Seuil plus strict que 0,05 : le rapport fait 16 comparaisons à la fois.
export const SIGNIFICANT = 0.01

const valuesOf = (launches, key) => launches.map((l) => l[key]).filter((v) => v !== null)

function delta(base, now, { key, lower }) {
  const [before, after] = [valuesOf(base, key), valuesOf(now, key)]
  if (before.length === 0 || after.length === 0) return ''
  const diff = round(median(after) - median(before), 2)
  if ([...before, ...after].every((value) => value === before[0])) return '='
  const sign = diff > 0 ? '+' : ''
  const percent = median(before) ? ` (${sign}${Math.round((diff * 100) / median(before))} %)` : ''
  const better = diff < 0 === lower ? 'better' : 'worse'
  const conclusive = diff !== 0 && mannWhitney(before, after) < SIGNIFICANT
  const verdict = conclusive ? better : 'not conclusive'
  return `${sign}${diff}${percent}, ${verdict}`
}

// index-DDghiE4w.js -> index.js : Vite met une empreinte du contenu dans le nom, différente à chaque version.
const withoutHash = (file) => file.replace(/-[\w-]{8}(?=\.(?:js|css)$)/, '')

// Fichiers demandés à tous les lancements : écarte ceux qui dépendent du mob tiré au hasard.
export function commonFiles(raws) {
  const [first, ...others] = raws.map((raw) => new Map(raw.files))
  return [...first]
    .filter(([file]) => others.every((files) => files.has(file)))
    .map(([file, size]) => [withoutHash(file), size])
    .sort((a, b) => b[1] - a[1])
}

// Ailleurs que dans ces conditions, les limites ne veulent rien dire : on ne juge pas.
export const budgetApplies = ({ cpu, offline }) => cpu === 4 && !offline

// Une mesure absente de la moitié des lancements ou plus ne tient pas le budget : on ne sait pas.
export const checkBudget = (launches) =>
  BUDGET.map(({ key, max }) => {
    const { label } = METRICS.find((metric) => metric.key === key)
    const values = valuesOf(launches, key)
    const value = values.length * 2 > launches.length ? median(values) : null
    return { key, label, max, value, ok: value !== null && value <= max }
  })

const cell = (summary) => (summary ? `${summary.median} (${summary.min}–${summary.max})` : 'n/a')
const weight = (file, files) => {
  const found = files.find(([name]) => name === file)
  return found ? round(found[1] / 1e6, 2) : '-'
}

function budgetLines({ cpu, offline, now }) {
  const intro = 'Limits of ADR-0008, on the median, processor slowed down 4 times and network on.'
  if (!budgetApplies({ cpu, offline })) return [intro, '', 'Not judged: measured in other conditions.']
  return [
    intro,
    '',
    '| Metric | Limit | Measured | Met |',
    '| --- | ---: | ---: | --- |',
    ...checkBudget(now.launches).map(
      ({ label, max, value, ok }) =>
        `| ${label} | ${max} | ${value ?? 'n/a'} | ${ok ? 'yes' : '**no**'} |`,
    ),
  ]
}

export function toMarkdown({ date, runs, machine, cpu, offline, base, now }) {
  const [before, after] = [summarize(base.launches), summarize(now.launches)]
  // Les deux listes : un fichier lourd retiré doit rester visible, c'est le gain.
  const sizes = new Map()
  for (const [file, size] of [...base.files, ...now.files]) {
    sizes.set(file, Math.max(size, sizes.get(file) ?? 0))
  }
  const heaviest = [...sizes]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([file]) => file)
  return [
    `# Performance: ${now.name}`,
    '',
    `Generated by \`npm run perf\` on ${date}: \`${base.name}\` (\`${base.commit}\`) against \`${now.name}\` (\`${now.commit}\`).`,
    `${runs} launches of each version, one after the other in turn. Median (min–max).`,
    machine,
    '',
    `Verdict: Mann-Whitney test, p < ${SIGNIFICANT}. « Not conclusive » does not mean « no difference ».`,
    '',
    `| Metric | ${base.name} | ${now.name} | Δ |`,
    '| --- | ---: | ---: | --- |',
    ...METRICS.map(
      (metric) =>
        `| ${metric.label} | ${cell(before[metric.key])} | ${cell(after[metric.key])} | ${delta(base.launches, now.launches, metric)} |`,
    ),
    '',
    '## Budget',
    '',
    ...budgetLines({ cpu, offline, now }),
    '',
    '## Heaviest files loaded at every startup (MB)',
    '',
    `| File | ${base.name} | ${now.name} |`,
    '| --- | ---: | ---: |',
    ...heaviest.map(
      (file) => `| \`${file}\` | ${weight(file, base.files)} | ${weight(file, now.files)} |`,
    ),
    '',
  ].join('\n')
}

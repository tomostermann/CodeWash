#!/usr/bin/env node
// Mesure du démarrage et de la fluidité du jeu, dans Electron (mission Improve performance).
//
//   npm run perf                              legacy-baseline contre le code actuel
//   npm run perf -- --base dev                n'importe quel tag, branche ou commit comme référence
//   npm run perf -- --ref dev                 ... et comme version mesurée
//   npm run perf -- --runs 15 --cpu 1 --label fast     plus de lancements, processeur non ralenti
//   npm run perf -- --offline --label offline          Internet coupé, autre nom de rapport
//
// Les deux versions sont mesurées dans la même session, en alternance : même machine, même réglage,
// même réseau. Ouvre une fenêtre d'environ 10 s par lancement : ne pas la réduire ni la fermer.
// Écrit docs/metrics/perf-<label>.{json,md}. Code de sortie 1 si le budget (ADR-0008) n'est pas tenu.

import { execFileSync } from 'node:child_process'
import {
  constants, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { cpus, platform, release, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { budgetApplies, checkBudget, commonFiles, median, toMarkdown, toMetrics } from './perf/stats.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const METRICS_DIR = join(ROOT, 'docs', 'metrics')
const RUNNER = join(ROOT, 'scripts', 'perf', 'run-electron.cjs')
const LAUNCH_TIMEOUT_MS = 90000
const MAX_DISCARDED = 3
const MIN_RUNS = 6 // en dessous, le test ne peut rien conclure, même sur un écart énorme
const GAME_FILES = [
  'electron', 'public', 'src', 'index.html', 'package.json',
  'vite.config.js', 'postcss.config.js', 'tailwind.config.js',
]
const electron = createRequire(import.meta.url)('electron')

const { values: args } = parseArgs({
  options: {
    base: { type: 'string', default: 'legacy-baseline' },
    ref: { type: 'string' },
    label: { type: 'string', default: 'latest' },
    runs: { type: 'string', default: '9' },
    cpu: { type: 'string', default: '4' },
    offline: { type: 'boolean', default: false },
  },
})
const runs = Number(args.runs)
const cpu = Number(args.cpu)
if (!Number.isInteger(runs) || runs < MIN_RUNS) throw new Error(`--runs must be ${MIN_RUNS} or more: ${args.runs}`)
if (!(cpu >= 1)) throw new Error(`--cpu must be 1 or more: ${args.cpu}`)

const log = (message) => process.stderr.write(`[perf] ${message}\n`)
const git = (...gitArgs) => execFileSync('git', gitArgs, { cwd: ROOT, encoding: 'utf8' }).trim()
const remove = (path) => rmSync(path, { recursive: true, force: true, maxRetries: 5 })

// Copie (ou extrait de git) une version du jeu dans un dossier temporaire et la construit :
// dist/ du dépôt n'est pas touché. ref absent = le code actuel, modifications comprises.
function prepare(dir, ref) {
  mkdirSync(dir)
  if (ref) {
    execFileSync('git', ['archive', '-o', join(dir, 'ref.tar'), ref], { cwd: ROOT })
    execFileSync('tar', ['-xf', 'ref.tar'], { cwd: dir })
    rmSync(join(dir, 'ref.tar'))
  } else {
    // De vraies copies : à travers un lien, Electron retrouverait le dépôt et ouvrirait son dist/.
    for (const path of GAME_FILES) {
      cpSync(join(ROOT, path), join(dir, path), { recursive: true, mode: constants.COPYFILE_FICLONE })
    }
  }
  // Mêmes dépendances pour toutes les versions : on compare le code, pas les versions de React.
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'), 'junction')
  log(`build ${ref ?? 'working tree'}`)
  const vite = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  execFileSync(process.execPath, [vite, 'build', '--logLevel', 'error'], { cwd: dir, stdio: 'inherit' })

  const dirty = !ref && git('status', '--porcelain', '--', ...GAME_FILES) !== ''
  const commit = git('rev-parse', '--short', ref ? `${ref}^{commit}` : 'HEAD')
  return { name: ref ?? 'working tree', commit: commit + (dirty ? ' + local changes' : ''), dir, raws: [] }
}

function launch(work, version) {
  const output = join(work, 'run.json')
  const userData = join(work, 'profile')
  // Fenêtre fermée à la main : Electron sort sans erreur et sans résultat. Sans cette ligne, on
  // relirait le résultat du lancement d'avant.
  rmSync(output, { force: true })
  const options = JSON.stringify({ gameDir: version.dir, output, userData, cpu, offline: args.offline })
  try {
    execFileSync(electron, [RUNNER, options], {
      stdio: ['ignore', 'ignore', 'pipe'],
      timeout: LAUNCH_TIMEOUT_MS,
      killSignal: 'SIGKILL',
    })
    const raw = JSON.parse(readFileSync(output, 'utf8'))
    toMetrics(raw) // jette tout de suite si un temps manque
    return raw
  } finally {
    remove(userData)
  }
}

// Un lancement sans résultat valable (fenêtre fermée, couverte…) est refait, et compté dans le rapport.
let discarded = 0
async function launchUntilValid(work, version) {
  for (;;) {
    let raw, error
    try {
      raw = launch(work, version)
    } catch (e) {
      error = e
    }
    // launch bloque Node : sans cette pause, un Ctrl+C reçu pendant ce temps ne serait jamais lu.
    await new Promise((resolve) => setImmediate(resolve))
    if (interrupted) throw new Error('interrupted')
    if (raw) return raw
    discarded++
    log(`launch discarded: ${String(error.stderr || error.message).trim().split('\n').slice(0, 3).join(' ')}`)
    if (discarded > MAX_DISCARDED) throw error
  }
}

const publish = ({ name, commit, raws }) => ({
  name,
  commit,
  launches: raws.map(toMetrics),
  files: commonFiles(raws),
})

// Ctrl+C arrête Electron, puis le finally fait le ménage.
let interrupted = false
process.on('SIGINT', () => (interrupted = true))
const work = mkdtempSync(join(tmpdir(), 'codewash-perf-'))
try {
  const base = prepare(join(work, 'base'), args.base)
  const now = prepare(join(work, 'now'), args.ref)
  for (const version of [base, now]) {
    log(`first launch of ${version.name} (not counted: the system has not read the files yet)`)
    await launchUntilValid(work, version)
  }
  for (let i = 1; i <= runs; i++) {
    for (const version of [base, now]) {
      log(`launch ${i}/${runs} of ${version.name}`)
      version.raws.push(await launchUntilValid(work, version))
    }
  }

  const raws = [...base.raws, ...now.raws]
  const loop = Math.round(median(raws.map((raw) => raw.referenceLoop)))
  const report = {
    date: new Date().toISOString().slice(0, 10),
    runs,
    cpu,
    offline: args.offline,
    discarded,
    machine: [
      `${cpus()[0].model}, ${platform()} ${release()}, screen at ${Math.round(raws[0].refreshRate)} Hz,`,
      `processor slowed down ${cpu} times (reference loop: ${loop} ms),`,
      `network ${args.offline ? 'cut' : 'on'}, ${discarded} invalid launches discarded.`,
    ].join(' '),
    base: publish(base),
    now: publish(now),
  }
  const markdown = toMarkdown(report)
  writeFileSync(join(METRICS_DIR, `perf-${args.label}.json`), JSON.stringify(report, null, 2) + '\n')
  writeFileSync(join(METRICS_DIR, `perf-${args.label}.md`), markdown)
  process.stdout.write(markdown)
  const missed = budgetApplies(report) ? checkBudget(report.now.launches).filter(({ ok }) => !ok) : []
  if (!budgetApplies(report)) log('budget not judged: measured in other conditions than ADR-0008')
  for (const { label, value, max } of missed) log(`over budget (ADR-0008): ${label} ${value}, limit ${max}`)
  if (missed.length > 0) process.exitCode = 1
} finally {
  remove(work)
}

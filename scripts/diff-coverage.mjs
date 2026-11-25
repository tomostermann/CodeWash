#!/usr/bin/env node
// Couverture du diff : vérifie que les lignes ajoutées ou modifiées par une PR sont testées.
//
// Règle du sujet CodeWash :
//   - fichier nouveau dans src/ : 100 % de ses lignes exécutables couvertes ;
//   - fichier existant modifié : au moins 80 % des lignes touchées couvertes.
//
// Entrées : le rapport coverage/lcov.info (produit par `npm run coverage`) et `git diff`
// entre la branche de base et HEAD. Seules les lignes « exécutables » (présentes dans lcov)
// comptent : un commentaire ou une ligne vide ne fait pas baisser le score.
//
// Usage : node scripts/diff-coverage.mjs [base]   (base par défaut : origin/dev)
// Code de sortie : 0 si la règle est respectée, 1 sinon.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const NEW_FILE_THRESHOLD = 100
export const MODIFIED_FILE_THRESHOLD = 80

// lcov -> Map<fichier, Map<ligne, nombre d'exécutions>>
export function parseLcov(text) {
  const files = new Map()
  let current = null
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('SF:')) {
      current = new Map()
      files.set(line.slice(3), current)
    } else if (line.startsWith('DA:') && current) {
      const [lineNumber, hits] = line.slice(3).split(',').map(Number)
      current.set(lineNumber, hits)
    } else if (line === 'end_of_record') {
      current = null
    }
  }
  return files
}

// `git diff -U0` -> Map<fichier, { isNew, lines: Set<numéro de ligne côté nouveau fichier> }>
export function parseDiff(text) {
  const files = new Map()
  let current = null
  let isNew = false
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git')) {
      current = null
      isNew = false
    } else if (line.startsWith('new file mode')) {
      isNew = true
    } else if (line.startsWith('+++ ')) {
      const path = line.slice(4)
      current = path === '/dev/null' ? null : { isNew, lines: new Set() }
      if (current) files.set(path.replace(/^b\//, ''), current)
    } else if (line.startsWith('@@') && current) {
      // @@ -a,b +c,d @@ : les lignes c .. c+d-1 du nouveau fichier ont été ajoutées ou modifiées.
      const match = /\+(\d+)(?:,(\d+))?/.exec(line)
      const start = Number(match[1])
      const count = match[2] === undefined ? 1 : Number(match[2])
      for (let n = start; n < start + count; n++) current.lines.add(n)
    }
  }
  return files
}

// Croise le diff et la couverture, fichier par fichier.
export function computeDiffCoverage(diff, coverage) {
  const results = []
  for (const [file, { isNew, lines }] of diff) {
    const hitsByLine = coverage.get(file)
    if (!hitsByLine) continue // fichier hors du périmètre mesuré (tests, docs, config…)
    const executable = [...lines].filter((n) => hitsByLine.has(n))
    if (executable.length === 0) continue
    const uncovered = executable.filter((n) => hitsByLine.get(n) === 0)
    const covered = executable.length - uncovered.length
    const percent = Math.round((covered / executable.length) * 1000) / 10
    const threshold = isNew ? NEW_FILE_THRESHOLD : MODIFIED_FILE_THRESHOLD
    results.push({
      file,
      isNew,
      covered,
      total: executable.length,
      percent,
      threshold,
      uncovered,
      ok: percent >= threshold,
    })
  }
  return results
}

export function formatReport(results) {
  if (results.length === 0) return 'Diff coverage: no executable line of src/ changed.'
  const rows = results.map((r) => {
    const status = r.ok ? 'ok' : 'FAIL'
    const kind = r.isNew ? 'new' : 'modified'
    const missing = r.uncovered.length ? `  uncovered lines: ${r.uncovered.join(', ')}` : ''
    return `${status.padEnd(4)} ${r.file} (${kind}) ${r.covered}/${r.total} = ${r.percent} % (min ${r.threshold} %)${missing}`
  })
  return ['Diff coverage:', ...rows].join('\n')
}

function main() {
  const base = process.argv[2] || 'origin/dev'
  const lcovPath = 'coverage/lcov.info'
  if (!existsSync(lcovPath)) {
    console.error(`${lcovPath} not found: run "npm run coverage" first.`)
    process.exit(1)
  }
  const diffText = execFileSync('git', ['diff', '-U0', '--no-color', `${base}...HEAD`, '--', 'src'], {
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  })
  const results = computeDiffCoverage(parseDiff(diffText), parseLcov(readFileSync(lcovPath, 'utf8')))
  console.log(formatReport(results))
  process.exit(results.every((r) => r.ok) ? 0 : 1)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()

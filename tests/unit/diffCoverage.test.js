import { describe, it, expect } from 'vitest'
import {
  parseLcov,
  parseDiff,
  computeDiffCoverage,
  formatReport,
} from '../../scripts/diff-coverage.mjs'

const LCOV = `TN:
SF:src/utils/old.js
DA:1,3
DA:2,0
DA:3,5
DA:4,0
end_of_record
SF:src/services/clock.js
DA:1,1
DA:2,1
end_of_record
`

const DIFF = `diff --git a/src/utils/old.js b/src/utils/old.js
index 111..222 100644
--- a/src/utils/old.js
+++ b/src/utils/old.js
@@ -2,0 +3,2 @@ const a = 1
diff --git a/src/services/clock.js b/src/services/clock.js
new file mode 100644
--- /dev/null
+++ b/src/services/clock.js
@@ -0,0 +1,3 @@
diff --git a/src/removed.js b/src/removed.js
deleted file mode 100644
--- a/src/removed.js
+++ /dev/null
@@ -1,2 +0,0 @@
`

describe('parseLcov', () => {
  it('lit le nombre d’exécutions de chaque ligne, par fichier', () => {
    const coverage = parseLcov(LCOV)
    expect(coverage.get('src/utils/old.js').get(2)).toBe(0)
    expect(coverage.get('src/services/clock.js').size).toBe(2)
  })
})

describe('parseDiff', () => {
  it('relève les lignes ajoutées et repère les fichiers nouveaux', () => {
    const diff = parseDiff(DIFF)
    expect([...diff.get('src/utils/old.js').lines]).toEqual([3, 4])
    expect(diff.get('src/utils/old.js').isNew).toBe(false)
    expect(diff.get('src/services/clock.js')).toEqual({ isNew: true, lines: new Set([1, 2, 3]) })
  })

  it('ignore les fichiers supprimés', () => {
    expect(parseDiff(DIFF).has('src/removed.js')).toBe(false)
  })

  it('un hunk sans nombre de lignes compte pour une ligne', () => {
    const diff = parseDiff('diff --git a/x b/x\n+++ b/src/x.js\n@@ -5 +7 @@\n')
    expect([...diff.get('src/x.js').lines]).toEqual([7])
  })
})

describe('computeDiffCoverage', () => {
  it('fichier modifié : 80 % exigés, seules les lignes exécutables comptent', () => {
    const [old] = computeDiffCoverage(parseDiff(DIFF), parseLcov(LCOV))
    expect(old).toMatchObject({ file: 'src/utils/old.js', covered: 1, total: 2, percent: 50 })
    expect(old.threshold).toBe(80)
    expect(old.uncovered).toEqual([4])
    expect(old.ok).toBe(false)
  })

  it('fichier nouveau : 100 % exigés', () => {
    const results = computeDiffCoverage(parseDiff(DIFF), parseLcov(LCOV))
    const clock = results.find((r) => r.file === 'src/services/clock.js')
    expect(clock).toMatchObject({ isNew: true, percent: 100, threshold: 100, ok: true })
  })

  it('ignore un fichier sans couverture mesurée ou sans ligne exécutable touchée', () => {
    const diff = parseDiff('diff --git a/x b/x\n+++ b/README.md\n@@ -1 +1 @@\n')
    expect(computeDiffCoverage(diff, parseLcov(LCOV))).toEqual([])
    const comment = parseDiff('diff --git a/x b/x\n+++ b/src/utils/old.js\n@@ -9 +9 @@\n')
    expect(computeDiffCoverage(comment, parseLcov(LCOV))).toEqual([])
  })
})

describe('formatReport', () => {
  it('signale les fichiers en échec et leurs lignes non couvertes', () => {
    const report = formatReport(computeDiffCoverage(parseDiff(DIFF), parseLcov(LCOV)))
    expect(report).toContain('FAIL src/utils/old.js (modified) 1/2 = 50 % (min 80 %)')
    expect(report).toContain('uncovered lines: 4')
    expect(report).toContain('ok   src/services/clock.js (new)')
  })

  it('le dit quand aucune ligne de src/ n’a changé', () => {
    expect(formatReport([])).toMatch(/no executable line/)
  })
})

// Code health metrics for CodeWash.
//
//   npm run metrics                      -> docs/metrics/latest.{json,md}, compared with baseline
//   npm run metrics -- --label baseline  -> docs/metrics/baseline.{json,md}
//   npm run metrics -- --no-build        -> skip the bundle size step (faster)
//
// Measures: size, complexity, lint, duplication, dependencies, side effects,
// bundle and asset sizes, tests/coverage (if a coverage summary exists).

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, extname, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import madge from 'madge';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');
const OUT_DIR = join(ROOT, 'docs', 'metrics');
const BIN = join(ROOT, 'node_modules', '.bin');

const args = process.argv.slice(2);
const label = args.includes('--label') ? args[args.indexOf('--label') + 1] : 'latest';
const withBuild = !args.includes('--no-build');

// Thresholds used to count "too complex" / "too long" code.
const COMPLEXITY_LIMIT = 10;
const FUNCTION_LINES_LIMIT = 50;
const FILE_LINES_LIMIT = 300;

const rel = (p) => relative(ROOT, p).split(sep).join('/');
const kb = (bytes) => Math.round(bytes / 1024);
const mb = (bytes) => Math.round((bytes / 1024 / 1024) * 10) / 10;
const log = (msg) => process.stderr.write(`[metrics] ${msg}\n`);

function walk(dir, filter = () => true) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full, filter));
    else if (filter(full)) files.push(full);
  }
  return files;
}

const dirSize = (dir) => (existsSync(dir) ? walk(dir).reduce((sum, f) => sum + statSync(f).size, 0) : 0);

function git(...gitArgs) {
  const res = spawnSync('git', gitArgs, { cwd: ROOT, encoding: 'utf8' });
  return res.status === 0 ? res.stdout.trim() : null;
}

// ---------------------------------------------------------------- size
function measureSize(files) {
  const perFile = files.map((file) => {
    const lines = readFileSync(file, 'utf8').split('\n');
    return { file: rel(file), lines: lines.length, code: lines.filter((l) => l.trim() !== '').length };
  });
  perFile.sort((a, b) => b.lines - a.lines);
  return {
    files: perFile.length,
    lines: perFile.reduce((s, f) => s + f.lines, 0),
    codeLines: perFile.reduce((s, f) => s + f.code, 0),
    filesOverLimit: perFile.filter((f) => f.lines > FILE_LINES_LIMIT).length,
    largest: perFile.slice(0, 10),
  };
}

// ---------------------------------------------------------------- complexity + lint
// ESLint names arrow functions "Arrow function"; read the declaration line to find the real name.
function functionName(line = '', message = '') {
  const declared = /(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/.exec(line);
  if (declared) return declared[1];
  const assigned = /([A-Za-z_$][\w$]*)\s*[:=]\s*(?:useCallback\(|useMemo\(|React\.useMemo\()?\s*(?:async\s*)?\(/.exec(line);
  if (assigned) return assigned[1];
  const quoted = /'([^']+)'/.exec(message.split(' has ')[0]);
  // Markdown-safe preview of the line for anonymous callbacks.
  return quoted ? quoted[1] : `(anonymous) ${line.trim().slice(0, 30).replace(/[|`]/g, '')}`;
}

async function measureComplexityAndLint() {
  // Normal project config: lint errors/warnings as the team sees them.
  const lintResults = await new ESLint({ cwd: ROOT }).lintFiles(['src']);
  const lint = {
    errors: lintResults.reduce((s, r) => s + r.errorCount, 0),
    warnings: lintResults.reduce((s, r) => s + r.warningCount, 0),
    byRule: {},
  };
  for (const r of lintResults) {
    for (const m of r.messages) lint.byRule[m.ruleId ?? 'parse'] = (lint.byRule[m.ruleId ?? 'parse'] ?? 0) + 1;
  }

  // Same config with threshold 0 so every function is reported with its value.
  const probe = new ESLint({
    cwd: ROOT,
    overrideConfig: {
      rules: {
        complexity: ['warn', { max: 0 }],
        'max-lines-per-function': ['warn', { max: 0, skipBlankLines: true, skipComments: true }],
      },
    },
  });
  const probeResults = await probe.lintFiles(['src']);
  // Both rules report the same function on the same line (columns differ), so key by file + line.
  const functions = new Map();
  for (const r of probeResults) {
    const source = readFileSync(r.filePath, 'utf8').split('\n');
    for (const m of r.messages) {
      if (m.ruleId !== 'complexity' && m.ruleId !== 'max-lines-per-function') continue;
      const key = `${rel(r.filePath)}:${m.line}`;
      const fn = functions.get(key) ?? {
        file: rel(r.filePath),
        line: m.line,
        name: functionName(source[m.line - 1], m.message),
        complexity: 1,
        lines: 0,
      };
      if (m.ruleId === 'complexity') {
        fn.complexity = Math.max(fn.complexity, Number(/complexity of (\d+)/.exec(m.message)?.[1] ?? 1));
      } else {
        fn.lines = Math.max(fn.lines, Number(/too many lines \((\d+)\)/.exec(m.message)?.[1] ?? 0));
      }
      functions.set(key, fn);
    }
  }
  const all = [...functions.values()];
  const total = all.reduce((s, f) => s + f.complexity, 0);
  return {
    lint,
    complexity: {
      functions: all.length,
      average: all.length ? Math.round((total / all.length) * 100) / 100 : 0,
      max: Math.max(0, ...all.map((f) => f.complexity)),
      overLimit: all.filter((f) => f.complexity > COMPLEXITY_LIMIT).length,
      longFunctions: all.filter((f) => f.lines > FUNCTION_LINES_LIMIT).length,
      mostComplex: [...all].sort((a, b) => b.complexity - a.complexity).slice(0, 10),
      longest: [...all].sort((a, b) => b.lines - a.lines).slice(0, 10),
    },
  };
}

// ---------------------------------------------------------------- duplication
function measureDuplication() {
  const out = mkdtempSync(join(tmpdir(), 'codewash-jscpd-'));
  try {
    spawnSync(join(BIN, 'jscpd'), ['src', '--min-tokens', '50', '--reporters', 'json', '--output', out, '--silent'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const report = JSON.parse(readFileSync(join(out, 'jscpd-report.json'), 'utf8'));
    const t = report.statistics.total;
    return {
      percentage: Math.round(t.percentage * 100) / 100,
      duplicatedLines: t.duplicatedLines,
      clones: t.clones,
      biggest: report.duplicates
        .sort((a, b) => b.lines - a.lines)
        .slice(0, 5)
        .map((d) => ({
          lines: d.lines,
          a: `${d.firstFile.name}:${d.firstFile.start}`,
          b: `${d.secondFile.name}:${d.secondFile.start}`,
        })),
    };
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- dependencies
async function measureDependencies() {
  const res = await madge(SRC, { fileExtensions: ['js', 'jsx'], baseDir: SRC });
  const graph = res.obj();
  const modules = Object.keys(graph);
  const fanIn = Object.fromEntries(modules.map((m) => [m, 0]));
  for (const deps of Object.values(graph)) for (const d of deps) fanIn[d] = (fanIn[d] ?? 0) + 1;
  const top = (entries) => entries.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([module, count]) => ({ module, count }));
  return {
    modules: modules.length,
    edges: Object.values(graph).reduce((s, d) => s + d.length, 0),
    circular: res.circular(),
    // Modules nobody imports. main.jsx is the entry point, so it is expected here.
    orphans: res.orphans(),
    topFanOut: top(Object.entries(graph).map(([m, d]) => [m, d.length])),
    topFanIn: top(Object.entries(fanIn)),
  };
}

// ---------------------------------------------------------------- side effects
const SIDE_EFFECTS = {
  'Math.random': /Math\.random\(/g,
  localStorage: /localStorage\./g,
  'setTimeout/setInterval': /\bset(Timeout|Interval)\(/g,
  Audio: /new Audio\(|\.play\(\)/g,
  'console.*': /console\.(log|warn|error|info|debug)\(/g,
  'Date.now/new Date': /Date\.now\(|new Date\(/g,
  SpeechRecognition: /SpeechRecognition/g,
};

function measureSideEffects(files) {
  const result = {};
  for (const [name, re] of Object.entries(SIDE_EFFECTS)) {
    const byFile = {};
    for (const file of files) {
      const count = (readFileSync(file, 'utf8').match(re) ?? []).length;
      if (count) byFile[rel(file)] = count;
    }
    result[name] = { total: Object.values(byFile).reduce((s, n) => s + n, 0), byFile };
  }
  return result;
}

// ---------------------------------------------------------------- bundle + assets
function measureBundle() {
  const out = mkdtempSync(join(tmpdir(), 'codewash-build-'));
  try {
    const t0 = Date.now();
    const build = spawnSync(join(BIN, 'vite'), ['build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    if (build.status !== 0) return { error: (build.stderr || build.stdout).slice(0, 500) };
    const buildSeconds = Math.round((Date.now() - t0) / 100) / 10;
    const code = walk(join(out, 'assets'), (f) => ['.js', '.css'].includes(extname(f))).map((f) => {
      const buf = readFileSync(f);
      return { file: rel(f).split('/').pop(), kb: kb(buf.length), gzipKb: kb(gzipSync(buf).length) };
    });
    const sum = (ext, key) => code.filter((c) => c.file.endsWith(ext)).reduce((s, c) => s + c[key], 0);
    return {
      buildSeconds,
      jsKb: sum('.js', 'kb'),
      jsGzipKb: sum('.js', 'gzipKb'),
      cssKb: sum('.css', 'kb'),
      cssGzipKb: sum('.css', 'gzipKb'),
      distMb: mb(dirSize(out)),
    };
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

function measureAssets() {
  const base = join(ROOT, 'public', 'assets');
  const byFolder = {};
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    if (entry.isDirectory()) byFolder[entry.name] = mb(dirSize(join(base, entry.name)));
  }
  const files = walk(base);
  const biggest = files
    .map((f) => ({ file: rel(f), mb: mb(statSync(f).size) }))
    .sort((a, b) => b.mb - a.mb)
    .slice(0, 5);
  return { totalMb: mb(dirSize(base)), files: files.length, byFolder, biggest };
}

// ---------------------------------------------------------------- tests
function measureTests(files) {
  // Tests live next to the code (src/) or in the top-level tests/ folder.
  const testsDir = join(ROOT, 'tests');
  const candidates = [...files, ...(existsSync(testsDir) ? walk(testsDir) : [])];
  const testFiles = candidates.filter((f) => /\.(test|spec)\.[jt]sx?$/.test(f)).length;
  const summaryPath = join(ROOT, 'coverage', 'coverage-summary.json');
  let coverage = null;
  if (existsSync(summaryPath)) {
    const t = JSON.parse(readFileSync(summaryPath, 'utf8')).total;
    coverage = { lines: t.lines.pct, statements: t.statements.pct, functions: t.functions.pct, branches: t.branches.pct };
  }
  return { testFiles, coverage };
}

// ---------------------------------------------------------------- report
function headline(m) {
  return {
    'Source files': m.size.files,
    'Lines (src)': m.size.lines,
    [`Files > ${FILE_LINES_LIMIT} lines`]: m.size.filesOverLimit,
    Functions: m.complexity.functions,
    'Average complexity': m.complexity.average,
    'Max complexity': m.complexity.max,
    [`Functions complexity > ${COMPLEXITY_LIMIT}`]: m.complexity.overLimit,
    [`Functions > ${FUNCTION_LINES_LIMIT} lines`]: m.complexity.longFunctions,
    'Lint errors': m.lint.errors,
    'Lint warnings': m.lint.warnings,
    'Duplication %': m.duplication.percentage,
    'Duplicated clones': m.duplication.clones,
    'Circular dependencies': m.dependencies.circular.length,
    'Orphan modules (excl. main.jsx)': m.dependencies.orphans.filter((o) => o !== 'main.jsx').length,
    'Side-effect calls': Object.values(m.sideEffects).reduce((s, e) => s + e.total, 0),
    'Test files': m.tests.testFiles,
    'Line coverage %': m.tests.coverage?.lines ?? 'n/a',
    'JS bundle (KB, gzip)': m.bundle?.jsGzipKb ?? 'n/a',
    'dist/ (MB)': m.bundle?.distMb ?? 'n/a',
    'public/assets (MB)': m.assets.totalMb,
  };
}

function toMarkdown(m, baseline) {
  const head = headline(m);
  const base = baseline ? headline(baseline) : null;
  const delta = (k) => {
    if (!base || typeof head[k] !== 'number' || typeof base[k] !== 'number') return '';
    const d = Math.round((head[k] - base[k]) * 100) / 100;
    return d === 0 ? '=' : d > 0 ? `+${d}` : `${d}`;
  };
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const L = [];
  L.push(`# Metrics: ${m.label}`, '');
  L.push(`Generated by \`npm run metrics\` on ${m.date}, commit \`${m.commit ?? '?'}\`${m.tag ? ` (tag \`${m.tag}\`)` : ''}.`, '');
  L.push('## Summary', '');
  L.push(base ? row(['Metric', 'Value', 'Baseline', 'Δ']) : row(['Metric', 'Value']));
  L.push(base ? row(['---', '---:', '---:', '---:']) : row(['---', '---:']));
  for (const k of Object.keys(head)) L.push(base ? row([k, head[k], base[k], delta(k)]) : row([k, head[k]]));

  L.push('', '## Largest files', '', row(['File', 'Lines']), row(['---', '---:']));
  for (const f of m.size.largest) L.push(row([`\`${f.file}\``, f.lines]));

  L.push('', '## Most complex functions', '', row(['Function', 'Where', 'Complexity', 'Lines']), row(['---', '---', '---:', '---:']));
  for (const f of m.complexity.mostComplex) L.push(row([f.name, `\`${f.file}:${f.line}\``, f.complexity, f.lines]));

  L.push('', '## Longest functions', '', row(['Function', 'Where', 'Lines', 'Complexity']), row(['---', '---', '---:', '---:']));
  for (const f of m.complexity.longest) L.push(row([f.name, `\`${f.file}:${f.line}\``, f.lines, f.complexity]));

  L.push('', '## Lint (project config)', '');
  L.push(`${m.lint.errors} errors, ${m.lint.warnings} warnings.`);
  const rules = Object.entries(m.lint.byRule).sort((a, b) => b[1] - a[1]);
  if (rules.length) {
    L.push('', row(['Rule', 'Count']), row(['---', '---:']));
    for (const [r, c] of rules) L.push(row([`\`${r}\``, c]));
  }

  L.push('', '## Duplication (jscpd, min 50 tokens)', '');
  L.push(`${m.duplication.percentage} % of lines, ${m.duplication.clones} clones, ${m.duplication.duplicatedLines} duplicated lines.`);
  if (m.duplication.biggest.length) {
    L.push('', row(['Lines', 'First', 'Second']), row(['---:', '---', '---']));
    for (const d of m.duplication.biggest) L.push(row([d.lines, `\`${d.a}\``, `\`${d.b}\``]));
  }

  L.push('', '## Dependencies (madge)', '');
  L.push(`${m.dependencies.modules} modules, ${m.dependencies.edges} imports, ${m.dependencies.circular.length} cycles.`, '');
  L.push(`- Orphans (never imported): ${m.dependencies.orphans.map((o) => `\`${o}\``).join(', ') || 'none'}`);
  L.push(`- Most imports (fan-out): ${m.dependencies.topFanOut.map((x) => `\`${x.module}\` ${x.count}`).join(', ')}`);
  L.push(`- Most imported (fan-in): ${m.dependencies.topFanIn.map((x) => `\`${x.module}\` ${x.count}`).join(', ')}`);

  L.push('', '## Side effects to isolate', '', row(['Kind', 'Total', 'Files']), row(['---', '---:', '---']));
  for (const [k, v] of Object.entries(m.sideEffects)) {
    const files = Object.entries(v.byFile).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f.replace('src/', '')} ${n}`).join(', ');
    L.push(row([k, v.total, files]));
  }

  L.push('', '## Build and assets', '');
  if (m.bundle?.error) L.push(`Build failed: \`${m.bundle.error}\``);
  else if (m.bundle) {
    L.push(`- Build time: ${m.bundle.buildSeconds} s`);
    L.push(`- JS: ${m.bundle.jsKb} KB (${m.bundle.jsGzipKb} KB gzip); CSS: ${m.bundle.cssKb} KB (${m.bundle.cssGzipKb} KB gzip)`);
    L.push(`- \`dist/\` total: ${m.bundle.distMb} MB`);
  } else L.push('- Build skipped (`--no-build`).');
  L.push(`- \`public/assets\`: ${m.assets.totalMb} MB in ${m.assets.files} files (${Object.entries(m.assets.byFolder).map(([k, v]) => `${k} ${v} MB`).join(', ')})`);
  L.push(`- Biggest assets: ${m.assets.biggest.map((a) => `\`${a.file.replace('public/assets/', '')}\` ${a.mb} MB`).join(', ')}`);

  L.push('', '## Tests', '');
  L.push(`${m.tests.testFiles} test files. Coverage: ${m.tests.coverage ? `${m.tests.coverage.lines} % lines, ${m.tests.coverage.branches} % branches` : 'not measured yet (no `coverage/coverage-summary.json`)'}.`);
  L.push('');
  return L.join('\n');
}

// ---------------------------------------------------------------- main
const files = walk(SRC, (f) => ['.js', '.jsx'].includes(extname(f)));

log('size');
const size = measureSize(files);
log('complexity + lint');
const { lint, complexity } = await measureComplexityAndLint();
log('duplication');
const duplication = measureDuplication();
log('dependencies');
const dependencies = await measureDependencies();
log('side effects');
const sideEffects = measureSideEffects(files);
let bundle = null;
if (withBuild) {
  log('bundle (vite build in a temp folder)');
  bundle = measureBundle();
}
log('assets + tests');
const assets = measureAssets();
const tests = measureTests(files);

const metrics = {
  label,
  date: new Date().toISOString().slice(0, 10),
  commit: git('rev-parse', '--short', 'HEAD'),
  tag: git('describe', '--tags', '--exact-match', 'HEAD'),
  thresholds: { complexity: COMPLEXITY_LIMIT, functionLines: FUNCTION_LINES_LIMIT, fileLines: FILE_LINES_LIMIT },
  size,
  complexity,
  lint,
  duplication,
  dependencies,
  sideEffects,
  bundle,
  assets,
  tests,
};

const baselinePath = join(OUT_DIR, 'baseline.json');
const baseline = label !== 'baseline' && existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : null;

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, `${label}.json`), `${JSON.stringify(metrics, null, 2)}\n`);
writeFileSync(join(OUT_DIR, `${label}.md`), toMarkdown(metrics, baseline));

console.table(headline(metrics));
log(`written docs/metrics/${label}.json and docs/metrics/${label}.md`);

// La police vient du jeu et non d'Internet : le jeu de bureau démarre hors ligne, et la première
// image n'attend plus un serveur.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = resolve(import.meta.dirname, '../../src')
const css = readFileSync(join(SRC, 'index.css'), 'utf8')

const sources = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(?:css|jsx?)$/.test(file))
  .map((file) => [file, readFileSync(join(SRC, file), 'utf8')])

describe('fonts', () => {
  it('no source file asks Google for a font', () => {
    const asking = sources.filter(([, text]) => /fonts\.(?:googleapis|gstatic)\.com/.test(text))
    expect(asking.map(([file]) => file)).toEqual([])
  })

  it('every font file named in the style sheet exists, with its license', () => {
    const files = [...css.matchAll(/url\('(\.[^']+\.woff2)'\)/g)].map(([, path]) => path)
    expect(files).toHaveLength(2)
    expect(files.filter((path) => !existsSync(join(SRC, path)))).toEqual([])
    expect(existsSync(join(SRC, 'assets/fonts/VT323-OFL.txt'))).toBe(true)
  })

  it('covers every letter of the French version', () => {
    const ranges = [...css.matchAll(/unicode-range: ([^;]+);/g)].flatMap(([, list]) =>
      list.split(',').map((range) => {
        const [from, to = from] = range.trim().slice(2).split('-')
        return [parseInt(from, 16), parseInt(to, 16)]
      }),
    )
    const covered = (code) => ranges.some(([from, to]) => code >= from && code <= to)
    const french = join(SRC, 'i18n/locales/fr')
    const texts = readdirSync(french).map((file) => readFileSync(join(french, file), 'utf8'))
    const letters = [...new Set(texts.join(''))].filter((c) => /\p{Letter}/u.test(c))
    expect(letters).toContain('é')
    expect(letters.filter((c) => !covered(c.codePointAt(0)))).toEqual([])
  })
})

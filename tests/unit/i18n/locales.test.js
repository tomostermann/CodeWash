// Découverte des langues (ADR-0006) : un dossier locales/<code>/ = une langue, sans code à
// modifier. Le dernier bloc vérifie les VRAIS fichiers du jeu : toute langue livrée doit
// avoir exactement les mêmes clés que l'anglais (sinon un texte manque à l'écran).
import { describe, expect, it } from 'vitest'
import { LANGUAGES, MESSAGES, buildMessages } from '../../../src/i18n/locales.js'

const file = (json) => ({ default: json })

describe('buildMessages', () => {
  it('range chaque fichier par langue et par namespace, et liste les langues triées', () => {
    const { messages, languages } = buildMessages({
      './locales/fr/menu.json': file({ play: 'Jouer' }),
      './locales/fr/meta.json': file({ name: 'Français' }),
      './locales/en/menu.json': file({ play: 'Play' }),
      './locales/en/games.json': file({ win: 'Win' }),
      './locales/en/meta.json': file({ name: 'English' }),
    })
    expect(messages).toEqual({
      en: { menu: { play: 'Play' }, games: { win: 'Win' } },
      fr: { menu: { play: 'Jouer' } },
    })
    expect(languages).toEqual([
      { code: 'en', name: 'English' },
      { code: 'fr', name: 'Français' },
    ])
  })

  it('une langue sans meta.json a des textes mais n’apparaît pas dans le menu ; sans nom, son code', () => {
    const { messages, languages } = buildMessages({
      './locales/de/menu.json': file({ play: 'Spielen' }),
      './locales/it/meta.json': file({}),
    })
    expect(messages.de.menu.play).toBe('Spielen')
    expect(languages).toEqual([{ code: 'it', name: 'it' }])
  })

  it('ignore un chemin qui n’est pas locales/<code>/<namespace>.json', () => {
    expect(buildMessages({ './other/en.json': file({}) })).toEqual({ messages: {}, languages: [] })
  })
})

// Toutes les feuilles « a.b.c » d'un arbre de textes.
// Une valeur qui n'est ni un texte ni un groupe est signalée par son chemin, lisiblement.
const leaves = (tree, prefix = '') =>
  Object.entries(tree).flatMap(([key, value]) => {
    if (typeof value === 'string') return [[`${prefix}${key}`, value]]
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return leaves(value, `${prefix}${key}.`)
    }
    return [[`${prefix}${key}`, `<pas un texte : ${JSON.stringify(value)}>`]]
  })
const params = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('fichiers de langue livrés', () => {
  it('l’anglais est livré et chaque langue a un nom pour le menu', () => {
    expect(LANGUAGES.map((language) => language.code)).toContain('en')
    for (const language of LANGUAGES) expect(language.name).not.toBe(language.code)
  })

  // Sans meta.json, un dossier n'est pas dans LANGUAGES : les tests ci-dessous ne le
  // vérifieraient pas, et la langue n'aurait pas de bouton.
  it('chaque dossier de langue a un meta.json', () => {
    expect(Object.keys(MESSAGES).sort()).toEqual(LANGUAGES.map((language) => language.code).sort())
  })

  // La saisie du joueur est passée en majuscules : un mot écrit « Effacer », ou contenant
  // un caractère qui change en majuscule (ß → SS), ne pourrait jamais être confirmé.
  it('les mots à taper sont écrits en majuscules', () => {
    for (const { code } of LANGUAGES) {
      for (const word of [MESSAGES[code].menu.reset.keyword, MESSAGES[code].menu.parental.answer]) {
        expect(word, `${code} « ${word} »`).toBe(word.toUpperCase())
      }
    }
  })

  it('chaque langue a exactement les clés de l’anglais, chacune avec un texte', () => {
    const reference = leaves(MESSAGES.en)
      .map(([key]) => key)
      .sort()
    for (const { code } of LANGUAGES) {
      const entries = leaves(MESSAGES[code])
      expect(entries.map(([key]) => key).sort(), `clés de « ${code} »`).toEqual(reference)
      for (const [key, text] of entries)
        expect(text, `${code} ${key}`).not.toMatch(/^<pas un texte/)
    }
  })

  it('chaque traduction garde les mêmes {paramètres} que l’anglais', () => {
    const english = Object.fromEntries(leaves(MESSAGES.en))
    for (const { code } of LANGUAGES) {
      for (const [key, text] of leaves(MESSAGES[code])) {
        expect(params(text), `${code} ${key}`).toEqual(params(english[key] ?? ''))
      }
    }
  })
})

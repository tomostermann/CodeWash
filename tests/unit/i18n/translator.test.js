// Le traducteur (ADR-0006) : une clé « namespace.chemin » → le texte de la langue choisie,
// avec repli sur l'anglais et paramètres {nom}. Fonction pure, testée sans React.
import { describe, expect, it, vi } from 'vitest'
import { FALLBACK_LANGUAGE, createTranslator } from '../../../src/i18n/translator.js'

const MESSAGES = {
  en: {
    menu: { play: 'Play', hello: 'Hello {name}!', reset: { title: 'Reset' }, only: 'Only EN' },
  },
  fr: { menu: { play: 'Jouer', hello: 'Bonjour {name} !', reset: { title: 'Réinitialiser' } } },
}

const setup = (language) => {
  const warn = vi.fn()
  return { t: createTranslator({ messages: MESSAGES, language, warn }), warn }
}

describe('createTranslator', () => {
  it('l’anglais est la langue de repli', () => {
    expect(FALLBACK_LANGUAGE).toBe('en')
  })

  it('traduit une clé simple et une clé imbriquée dans la langue choisie', () => {
    const { t, warn } = setup('fr')
    expect(t('menu.play')).toBe('Jouer')
    expect(t('menu.reset.title')).toBe('Réinitialiser')
    expect(warn).not.toHaveBeenCalled()
  })

  it('remplace les paramètres {nom} ; un paramètre inconnu reste tel quel', () => {
    const { t } = setup('fr')
    expect(t('menu.hello', { name: 'Lina' })).toBe('Bonjour Lina !')
    expect(t('menu.hello')).toBe('Bonjour {name} !')
    expect(t('menu.hello', { name: 3 })).toBe('Bonjour 3 !')
  })

  it('params null ou absents ne plantent pas ; {constructor} n’affiche pas la fonction d’Object', () => {
    const { t } = setup('en')
    expect(t('menu.hello', null)).toBe('Hello {name}!')
    expect(t('menu.hello', { constructor: 1 })).toBe('Hello {name}!')
    const tricky = createTranslator({
      messages: { en: { a: '{constructor} {toString}' } },
      language: 'en',
    })
    expect(tricky('a', {})).toBe('{constructor} {toString}')
  })

  it('clé absente dans la langue choisie : texte anglais + un seul avertissement', () => {
    const { t, warn } = setup('fr')
    expect(t('menu.only')).toBe('Only EN')
    expect(t('menu.only')).toBe('Only EN')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith('[i18n] "menu.only" missing in "fr", using "en"')
  })

  it('clé absente partout : affiche la clé elle-même, pour garder le jeu utilisable', () => {
    const { t, warn } = setup('en')
    expect(t('menu.nope')).toBe('menu.nope')
    expect(warn).toHaveBeenCalledWith('[i18n] "menu.nope" missing in "en"')
  })

  it('langue inconnue ou namespace absent : repli sur l’anglais', () => {
    expect(setup('de').t('menu.play')).toBe('Play')
    expect(setup('fr').t('games.x')).toBe('games.x')
  })

  it('une clé qui mène à un groupe et non à un texte compte comme absente', () => {
    expect(setup('en').t('menu.reset')).toBe('menu.reset')
  })

  it('sans fonction d’avertissement fournie, utilise console.warn', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    createTranslator({ messages: MESSAGES, language: 'en' })('menu.nope')
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })
})

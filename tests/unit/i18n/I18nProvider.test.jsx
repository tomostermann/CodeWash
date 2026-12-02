// Le provider i18n (ADR-0006) : choix de la langue au démarrage, changement, sauvegarde
// via le service storage injecté. Textes de test passés au provider, pas ceux du jeu.
import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'
import { pickLanguage, useI18n } from '../../../src/i18n/i18nContext.js'
import ServicesProvider from '../../../src/services/ServicesProvider.jsx'
import { createMemoryStorage } from '../../../src/services/storage.js'

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
]
const MESSAGES = { en: { menu: { play: 'Play' } }, fr: { menu: { play: 'Jouer' } } }

const setup = ({
  saved,
  browser,
  storage = createMemoryStorage(saved ? { language_v1: saved } : {}),
} = {}) => {
  const services = { storage }
  const wrapper = ({ children }) => (
    <ServicesProvider services={services}>
      <I18nProvider messages={MESSAGES} languages={LANGUAGES} getBrowserLanguage={() => browser}>
        {children}
      </I18nProvider>
    </ServicesProvider>
  )
  return { ...renderHook(() => useI18n(), { wrapper }), storage }
}

describe('pickLanguage', () => {
  it('choix sauvegardé, sinon langue du navigateur (fr-FR → fr), sinon anglais', () => {
    expect(pickLanguage({ saved: 'fr', browser: 'en-US', available: LANGUAGES })).toBe('fr')
    expect(pickLanguage({ saved: null, browser: 'fr-FR', available: LANGUAGES })).toBe('fr')
    expect(pickLanguage({ saved: 'de', browser: 'es-ES', available: LANGUAGES })).toBe('en')
    expect(pickLanguage({ saved: null, browser: undefined, available: LANGUAGES })).toBe('en')
    expect(pickLanguage({ saved: null, browser: 'FR', available: LANGUAGES })).toBe('fr')
    expect(pickLanguage({ saved: null, browser: 'fr_BE', available: LANGUAGES })).toBe('fr')
  })
})

describe('I18nProvider', () => {
  it('démarre dans la langue du navigateur quand rien n’est sauvegardé', () => {
    const { result } = setup({ browser: 'fr-CA' })
    expect(result.current.language).toBe('fr')
    expect(result.current.t('menu.play')).toBe('Jouer')
    expect(result.current.languages).toEqual(LANGUAGES)
  })

  it('le choix sauvegardé passe avant la langue du navigateur', () => {
    expect(setup({ saved: 'en', browser: 'fr-FR' }).result.current.language).toBe('en')
  })

  it('changer de langue retraduit et sauvegarde le choix', () => {
    const { result, storage } = setup()
    act(() => result.current.setLanguage('fr'))
    expect(result.current.t('menu.play')).toBe('Jouer')
    expect(storage.get('language_v1')).toBe('fr')
  })

  it('une langue inconnue est refusée : rien ne change, rien n’est sauvegardé', () => {
    const { result, storage } = setup()
    act(() => result.current.setLanguage('de'))
    expect(result.current.language).toBe('en')
    expect(storage.get('language_v1')).toBeNull()
  })

  it('avec les valeurs par défaut (vrais textes, navigator) : anglais sous jsdom', () => {
    const wrapper = ({ children }) => <I18nProvider>{children}</I18nProvider>
    const { result } = renderHook(() => useI18n(), { wrapper })
    expect(result.current.language).toBe('en')
    expect(result.current.t('menu.language.label')).toBe('Language')
  })
})

describe('I18nProvider : stockage en panne (navigation privée, stockage bloqué)', () => {
  const broken = {
    get: () => {
      throw new Error('blocked')
    },
    set: () => {
      throw new Error('blocked')
    },
    remove: vi.fn(),
  }

  it('démarre quand même (langue du navigateur) et change de langue pour la session', () => {
    const { result } = setup({ storage: broken, browser: 'en-GB' })
    expect(result.current.language).toBe('en')
    act(() => result.current.setLanguage('fr'))
    expect(result.current.t('menu.play')).toBe('Jouer')
  })
})

describe('I18nProvider : stabilité', () => {
  it('setLanguage garde la même identité d’un rendu à l’autre, même sous StrictMode', () => {
    const storage = createMemoryStorage()
    const services = { storage }
    const wrapper = ({ children }) => (
      <StrictMode>
        <ServicesProvider services={services}>
          <I18nProvider messages={MESSAGES} languages={LANGUAGES} getBrowserLanguage={() => 'en'}>
            {children}
          </I18nProvider>
        </ServicesProvider>
      </StrictMode>
    )
    const { result, rerender } = renderHook(() => useI18n(), { wrapper })
    const first = result.current.setLanguage
    rerender()
    expect(result.current.setLanguage).toBe(first)
    act(() => result.current.setLanguage('fr'))
    expect(result.current.setLanguage).toBe(first)
    expect(result.current.t('menu.play')).toBe('Jouer')
  })
})

describe('useI18n sans provider', () => {
  it('donne l’anglais et un setLanguage sans effet : les composants testés seuls marchent', () => {
    const { result } = renderHook(() => useI18n())
    expect(result.current.t('menu.language.label')).toBe('Language')
    expect(() => result.current.setLanguage('fr')).not.toThrow()
  })
})

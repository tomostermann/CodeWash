// Nom de profil par défaut (« Player 1 ») et langue (ADR-0006). Un nom est une donnée :
// il est écrit dans la langue du moment à sa création (premier lancement, remise à zéro
// du profil), puis ne bouge plus, même si la langue change. On teste avec une langue
// « xx » identique à l'anglais sauf ce nom : « Joueur {number} ».
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import {
  DEFAULT_PROFILE_NAMES,
  defaultProfileName,
  useProfiles,
} from '../../../src/hooks/useProfiles.js'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'
import { useI18n } from '../../../src/i18n/i18nContext.js'
import { MESSAGES } from '../../../src/i18n/locales.js'
import ServicesProvider from '../../../src/services/ServicesProvider.jsx'
import { createMemoryStorage } from '../../../src/services/storage.js'

const xx = structuredClone(MESSAGES.en)
xx.menu.profile.defaultName = 'Joueur {number}'
const MESSAGES_XX = { en: MESSAGES.en, xx }
const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'xx', name: 'Test' },
]

const InLanguage = ({ code, children }) => (
  <I18nProvider messages={MESSAGES_XX} languages={LANGUAGES} getBrowserLanguage={() => code}>
    {children}
  </I18nProvider>
)

const setupHook = (code, entries = {}) => {
  const storage = createMemoryStorage(entries)
  const wrapper = ({ children }) => (
    <ServicesProvider services={{ storage }}>
      <InLanguage code={code}>{children}</InLanguage>
    </ServicesProvider>
  )
  const { result } = renderHook(() => useProfiles(), { wrapper })
  return { storage, result }
}

describe('nom par défaut', () => {
  it('anglais sans traducteur : les mêmes noms qu’avant l’i18n', () => {
    expect(defaultProfileName(2)).toBe('Player 2')
    expect(DEFAULT_PROFILE_NAMES).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' })
  })

  it('premier lancement : les noms sont écrits dans la langue du moment', () => {
    const { storage, result } = setupHook('xx')
    const expected = { 1: 'Joueur 1', 2: 'Joueur 2', 3: 'Joueur 3' }
    expect(result.current.profileNames).toEqual(expected)
    expect(JSON.parse(storage.get('heroProfileNames_v1'))).toEqual(expected)
  })

  it('changer de langue en cours de partie ne réécrit pas les noms déjà écrits', () => {
    const storage = createMemoryStorage()
    const wrapper = ({ children }) => (
      <ServicesProvider services={{ storage }}>
        <InLanguage code="en">{children}</InLanguage>
      </ServicesProvider>
    )
    const { result } = renderHook(() => ({ profiles: useProfiles(), i18n: useI18n() }), {
      wrapper,
    })
    act(() => result.current.i18n.setLanguage('xx'))
    expect(result.current.i18n.language).toBe('xx')
    expect(result.current.profiles.profileNames).toEqual(DEFAULT_PROFILE_NAMES)
    expect(JSON.parse(storage.get('heroProfileNames_v1'))).toEqual(DEFAULT_PROFILE_NAMES)
  })

  it('sauvegarde existante : aucun nom n’est retraduit, pas même « Player 2 »', () => {
    const saved = { 1: 'Lina', 2: 'Player 2', 3: 'Noé' }
    const { storage, result } = setupHook('xx', { heroProfileNames_v1: JSON.stringify(saved) })
    expect(result.current.profileNames).toEqual(saved)
    act(() => result.current.renameProfile(1, 'Sam'))
    expect(JSON.parse(storage.get('heroProfileNames_v1'))).toEqual({ ...saved, 1: 'Sam' })
  })
})

describe('remise à zéro du profil, dans une autre langue', () => {
  let reload
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('seul le profil remis à zéro reprend un nom par défaut, dans la langue du moment', () => {
    localStorage.setItem('currentProfile_v1', '1')
    localStorage.setItem(
      'heroProfileNames_v1',
      JSON.stringify({ 1: 'Lina', 2: 'Noé', 3: 'Player 3' }),
    )
    render(
      <InLanguage code="xx">
        <App />
      </InLanguage>,
    )
    fireEvent.click(screen.getByText('DELETE PROFILE PROGRESS'))
    fireEvent.change(screen.getByText('Delete Progress?').closest('div').querySelector('input'), {
      target: { value: 'DELETE' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(reload).toHaveBeenCalledTimes(1)
    expect(JSON.parse(localStorage.getItem('heroProfileNames_v1'))).toEqual({
      1: 'Joueur 1',
      2: 'Noé',
      3: 'Player 3',
    })
  })
})

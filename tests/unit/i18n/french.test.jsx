// Version française et sélecteur de langue (ADR-0006). On utilise les VRAIS fichiers de
// langue : le sélecteur liste ce qu'il trouve dans src/i18n/locales/, le choix est sauvegardé
// sous language_v1 (commun à tous les profils), et les textes qui servent de réponse
// (mot du reset, réponse du contrôle parental) suivent la langue.
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import LanguagePicker from '../../../src/components/ui/LanguagePicker.jsx'
import ParentalVerificationModal from '../../../src/components/ui/ParentalVerificationModal.jsx'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'
import { LANGUAGES } from '../../../src/i18n/locales.js'

const inLanguage = (ui, browser = 'en-US') => (
  <I18nProvider getBrowserLanguage={() => browser}>{ui}</I18nProvider>
)

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('langues livrées', () => {
  // arrayContaining : une langue ajoutée (un dossier de plus) ne casse pas ce test,
  // voir docs/add-a-language.md.
  it('anglais et français, chacun nommé dans sa propre langue', () => {
    expect(LANGUAGES).toEqual(
      expect.arrayContaining([
        { code: 'en', name: 'English' },
        { code: 'fr', name: 'Français' },
      ]),
    )
  })
})

describe('LanguagePicker', () => {
  it('un bouton par langue livrée, la langue courante est enfoncée', () => {
    render(inLanguage(<LanguagePicker />))
    const group = screen.getByRole('group', { name: 'Language' })
    const buttons = within(group).getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual(
      LANGUAGES.map((language) => language.name),
    )
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Français' })).toHaveAttribute('lang', 'fr')
  })

  it('choisir Français traduit tout de suite et sauvegarde le choix', () => {
    render(inLanguage(<LanguagePicker />))
    fireEvent.click(screen.getByRole('button', { name: 'Français' }))
    expect(screen.getByRole('group', { name: 'Langue' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Français' })).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem('language_v1')).toBe('fr')
  })
})

describe('le jeu en français', () => {
  it('depuis Réglages : passer en français puis revenir en anglais', () => {
    render(inLanguage(<App />))
    expect(screen.getByText('Settings')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Français' }))
    expect(screen.getByText('Réglages')).toBeInTheDocument()
    expect(screen.getByText('Succès spéciaux')).toBeInTheDocument()
    expect(screen.getByText('Chasseur de Phantoms')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('fr')
    fireEvent.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByText('Settings')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('un navigateur en français ouvre le jeu en français, profils « Joueur N »', () => {
    render(inLanguage(<App />, 'fr-FR'))
    expect(screen.getByText('Réglages')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('heroProfileNames_v1'))).toEqual({
      1: 'Joueur 1',
      2: 'Joueur 2',
      3: 'Joueur 3',
    })
  })

  it('reset : il faut taper EFFACER, pas DELETE', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    render(inLanguage(<App />, 'fr-FR'))
    fireEvent.click(screen.getByText('EFFACER LA PROGRESSION DU PROFIL'))
    const input = screen.getByText('Effacer la progression ?').closest('div').querySelector('input')
    const confirm = screen.getByRole('button', { name: 'Effacer' })
    fireEvent.change(input, { target: { value: 'DELETE' } })
    expect(confirm).toBeDisabled()
    fireEvent.change(input, { target: { value: 'effacer' } })
    fireEvent.click(confirm)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('contrôle parental : la réponse attendue est DISQUETTE', () => {
    const onVerified = vi.fn()
    render(
      inLanguage(
        <ParentalVerificationModal isOpen onClose={() => {}} onVerified={onVerified} />,
        'fr',
      ),
    )
    const input = screen.getByText("Qu'est-ce que c'est ?").parentElement.querySelector('input')
    // L'ancienne réponse, coupée à 9 lettres (la longueur de DISQUETTE) : le champ l'accepte,
    // c'est la comparaison qui la refuse.
    fireEvent.change(input, { target: { value: 'FLOPPYDIS' } })
    expect(input.value).toBe('FLOPPYDIS')
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))
    expect(onVerified).not.toHaveBeenCalled()
    expect(screen.getByText('Mauvaise réponse. Réessaie !')).toBeInTheDocument()
    fireEvent.change(input, { target: { value: 'disquette' } })
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))
    expect(onVerified).toHaveBeenCalledTimes(1)
  })
})

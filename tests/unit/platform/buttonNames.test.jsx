// DEBT-P-22 : chaque bouton du menu doit avoir un nom accessible (texte, aria-label ou
// title), sinon un lecteur d'écran annonce « bouton » sans dire lequel, et les tests ne
// peuvent pas le trouver par son rôle.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import ResetModal from '../../../src/components/modals/ResetModal.jsx'
import ParentalVerificationModal from '../../../src/components/ui/ParentalVerificationModal.jsx'

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const unnamedButtons = () =>
  screen
    .getAllByRole('button', { hidden: true })
    .filter(
      (button) =>
        !button.textContent.trim() &&
        !button.getAttribute('aria-label') &&
        !button.getAttribute('title'),
    )
    .map((button) => button.outerHTML.slice(0, 160))

it('aucun bouton du menu (tiroirs compris) sans nom accessible', () => {
  render(<App />)
  expect(unnamedButtons()).toEqual([])
})

it('le bouton qui valide le renommage du profil a un nom', () => {
  const { container } = render(<App />)
  fireEvent.click(container.querySelector('svg.lucide-pencil'))
  expect(unnamedButtons()).toEqual([])
})

it('les boutons de fermeture des fenêtres de remise à zéro et de vérification parentale ont un nom', () => {
  render(<ResetModal isOpen onClose={() => {}} onConfirm={() => {}} />)
  render(<ParentalVerificationModal isOpen onClose={() => {}} onVerified={() => {}} />)
  expect(unnamedButtons()).toEqual([])
})

it('le bouton des réglages se trouve par son rôle et son nom (la preuve de la fiche)', () => {
  render(<App />)
  expect(screen.getByRole('button', { name: /settings/i })).toBeInTheDocument()
})

it('le crayon de renommage est un vrai bouton, avec un nom, qui ouvre la saisie du nom', () => {
  render(<App />)
  const rename = screen.getByRole('button', { name: /rename profile/i, hidden: true })
  fireEvent.click(rename)
  expect(screen.getByDisplayValue(/^Player 1$/)).toBeInTheDocument()
})

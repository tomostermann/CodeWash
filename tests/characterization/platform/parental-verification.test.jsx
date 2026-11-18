// Tests de caractérisation du contrôle parental. La fenêtre (ParentalVerificationModal) pose
// une seule question, « What is this? » devant une icône de disquette : la réponse attendue
// est FLOPPY DISK, comparée sans espaces ni casse. À travers <App />, une réussite passe le
// profil en « Parent » et, pour le profil courant, monte toutes ses compétences au maximum
// (handleParentVerified, App.jsx). Ce n'est pas une vérification d'identité : n'importe quel
// enfant qui connaît le mot passe (noté au registre, DEBT-P-26).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import ParentalVerificationModal from '../../../src/components/ui/ParentalVerificationModal.jsx'

const SKILL_IDS = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns']
const TODAY = '2026-11-16'

const readJson = (key) => JSON.parse(localStorage.getItem(key))
const save = (profileId) => readJson(`heroSkills_v23_p${profileId}`)

// La saisie est un champ invisible posé sur les cases : on le retrouve sous le titre.
const answerInput = () => screen.getByText('What is this?').parentElement.querySelector('input')
const type = (value) => fireEvent.change(answerInput(), { target: { value } })
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('ParentalVerificationModal seule', () => {
  const renderModal = (props = {}) => {
    const onClose = vi.fn()
    const onVerified = vi.fn()
    render(
      <ParentalVerificationModal isOpen onClose={onClose} onVerified={onVerified} {...props} />,
    )
    return { onClose, onVerified }
  }

  it('fermée, elle ne rend rien', () => {
    render(<ParentalVerificationModal isOpen={false} onClose={() => {}} onVerified={() => {}} />)
    expect(screen.queryByText('What is this?')).toBeNull()
  })

  it('s’ouvre dans document.body (portail), avec 10 cases vides', () => {
    const { container } = render(
      <ParentalVerificationModal isOpen onClose={() => {}} onVerified={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
    expect(screen.getByText('What is this?')).toBeInTheDocument()
    expect(answerInput()).toHaveAttribute('maxLength', '10')
  })

  it('accepte « floppy disk » : minuscules et espaces sont normalisés', () => {
    const { onVerified } = renderModal()
    type('floppy disk')
    expect(answerInput()).toHaveValue('FLOPPYDISK')
    submit()
    expect(onVerified).toHaveBeenCalledTimes(1)
  })

  it('masque la saisie : une étoile par lettre tapée', () => {
    renderModal()
    type('flop')
    expect(screen.getAllByText('*')).toHaveLength(4)
  })

  it('refuse une saisie plus longue que la réponse (la valeur ne change pas)', () => {
    renderModal()
    type('FLOPPYDISK')
    type('FLOPPYDISKS')
    expect(answerInput()).toHaveValue('FLOPPYDISK')
  })

  it('mauvaise réponse : message d’erreur, pas de validation ; retaper efface l’erreur', () => {
    const { onVerified } = renderModal()
    type('FLOPPYDISC')
    submit()
    expect(onVerified).not.toHaveBeenCalled()
    expect(screen.getByText('Incorrect answer. Try again!')).toBeInTheDocument()
    type('FLOPPYDIS')
    expect(screen.queryByText('Incorrect answer. Try again!')).toBeNull()
  })

  it('réponse incomplète : refusée', () => {
    const { onVerified } = renderModal()
    type('FLOPPY')
    submit()
    expect(onVerified).not.toHaveBeenCalled()
  })

  it('la croix ferme la fenêtre et vide la saisie', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <ParentalVerificationModal isOpen onClose={onClose} onVerified={() => {}} />,
    )
    type('FLOP')
    fireEvent.click(document.querySelector('svg.lucide-x').closest('button'))
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(<ParentalVerificationModal isOpen onClose={onClose} onVerified={() => {}} />)
    expect(answerInput()).toHaveValue('')
  })

  it('un clic sur le fond ferme aussi la fenêtre', () => {
    const { onClose } = renderModal()
    fireEvent.click(document.querySelector('.backdrop-blur-sm'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('contrôle parental depuis les réglages, à travers <App />', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
  })

  // Une case « Parent? » par carte de profil, dans l'ordre 1, 2, 3.
  const parentBox = (profileId) => screen.getAllByRole('checkbox')[profileId - 1]

  it('chaque profil non parent a sa case « Parent? »', () => {
    render(<App />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(screen.getAllByText('Parent?')).toHaveLength(3)
  })

  it('profil courant : passe en Parent et monte les 6 compétences au niveau 200, difficulté 7, 8 badges', () => {
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({ skills: { reading: { level: 3, xp: 40 } }, theme: 'minecraft', stats: {} }),
    )
    render(<App />)
    fireEvent.click(parentBox(1))
    type('FLOPPY DISK')
    submit()
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false })
    for (const id of SKILL_IDS) {
      expect(save(1).skills[id]).toMatchObject({
        level: 200,
        difficulty: 7,
        earnedBadges: [1, 2, 3, 4, 5, 6, 7, 8],
        mobHealth: 43740, // calculateMobHealth(7), observé le 18/11
        mobMaxHealth: 43740,
      })
    }
    expect(save(1).skills.reading.xp).toBe(40) // l'XP n'est pas touchée
    expect(screen.queryByText('What is this?')).toBeNull()
    expect(screen.getByText('Parent')).toBeInTheDocument() // la couronne remplace la case
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
  })

  it('autre profil : passe en Parent, mais ses compétences ne bougent pas', () => {
    localStorage.setItem(
      'heroSkills_v23_p2',
      JSON.stringify({ skills: { math: { level: 4 } }, theme: 'minecraft', stats: {} }),
    )
    render(<App />)
    fireEvent.click(parentBox(2))
    type('FLOPPY DISK')
    submit()
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: false, 2: true, 3: false })
    expect(localStorage.getItem('currentProfile_v1')).toBe('1') // la case ne change pas de profil
    expect(save(1).skills.reading.level).toBe(1)
    expect(save(2).skills.math.level).toBe(4)
  })

  it('mauvaise réponse : rien ne change', () => {
    render(<App />)
    fireEvent.click(parentBox(1))
    type('DISKETTE')
    submit()
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: false, 2: false, 3: false })
    expect(save(1).skills.reading.level).toBe(1)
  })
})

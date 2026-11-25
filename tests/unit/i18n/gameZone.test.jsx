// Zone Jeu en français : cartes de compétence, panneaux des mini-jeux et textes des thèmes
// passent par t() (locales/<code>/games.json et themes.json).
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SkillCard from '../../../src/components/skills/SkillCard.jsx'
import { SKILL_DATA, THEME_CONFIG } from '../../../src/constants/gameData.jsx'
import CleaningPanel from '../../../src/games/cleaning/CleaningPanel.jsx'
import PatternsPanel from '../../../src/games/patterns/PatternsPanel.jsx'
import ReadingPanel from '../../../src/games/reading/ReadingPanel.jsx'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'
import { themeCostumeName, themeSkillName, themeText } from '../../../src/themes/themeText.js'

const inFrench = (ui) => <I18nProvider getBrowserLanguage={() => 'fr-FR'}>{ui}</I18nProvider>

const renderCard = (props = {}) =>
  render(
    inFrench(
      <SkillCard
        config={SKILL_DATA.find((skill) => skill.id === 'reading')}
        data={{ level: 3, xp: 0, mobHealth: 60, mobMaxHealth: 60 }}
        themeData={THEME_CONFIG.minecraft}
        isCenter={false}
        isBattling={false}
        mobName="Zombie"
        challenge={null}
        damageNumbers={[]}
        difficulty={2}
        unlockedDifficulty={3}
        onMathSubmit={vi.fn()}
        onStartBattle={vi.fn()}
        onEndBattle={vi.fn()}
        onMicClick={vi.fn()}
        setDifficulty={vi.fn()}
        {...props}
      />,
    ),
  )

beforeEach(() => localStorage.clear())

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('textes des thèmes', () => {
  // Un traducteur qui ne connaît aucune clé la renvoie telle quelle.
  const unknown = (key) => key
  const french = (key) => ({ 'themes.kpop.skills.math': 'Ingénierie' })[key] ?? key

  it('la traduction du thème quand elle existe', () => {
    expect(themeSkillName(french, 'kpop', 'math', 'Engineering')).toBe('Ingénierie')
  })

  it('un thème sans traduction garde les noms de son manifeste', () => {
    expect(themeText(unknown, 'themes.new.skills.math', 'Maths!')).toBe('Maths!')
    expect(themeCostumeName(unknown, 'new', 'grunt', 'Goblin')).toBe('Goblin')
  })

  it('chaque thème chargé a un id, utilisé comme clé de traduction', () => {
    for (const [id, theme] of Object.entries(THEME_CONFIG)) expect(theme.id).toBe(id)
  })
})

describe('carte de compétence en français', () => {
  it('nom, niveau, description et bouton', () => {
    renderCard()
    expect(screen.getByText('Lecture')).toBeInTheDocument()
    expect(screen.getByText("Table d'enchantement")).toBeInTheDocument()
    expect(screen.getByText('Niv. 3')).toBeInTheDocument()
    expect(screen.getByText('PV')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enchanter !' })).toBeInTheDocument()
    expect(screen.getByAltText('Difficulté 2')).toBeInTheDocument()
  })

  it('thème K-Pop : compétence et costume du mob traduits', () => {
    renderCard({ themeData: THEME_CONFIG.kpop })
    expect(screen.getByText('Décryptage')).toBeInTheDocument()
    expect(screen.getAllByText("Lutin d'ombre").length).toBeGreaterThan(0)
  })

  it('en combat : fiche « COMBAT » et mob avec aura, adjectif après le nom', () => {
    renderCard({ isCenter: true, isBattling: true, mobAura: 'frost' })
    expect(screen.getByText('⚔ COMBAT ⚔')).toBeInTheDocument()
    expect(screen.getByText('Cible')).toBeInTheDocument()
    expect(screen.getByText('Quête')).toBeInTheDocument()
    expect(screen.getAllByText('Zombie gelé').length).toBeGreaterThan(0)
  })
})

describe('panneaux des mini-jeux en français', () => {
  it('lecture : statuts du micro traduits, le mot entendu affiché tel quel', () => {
    const challenge = { question: 'CAT', answer: 'CAT' }
    const { rerender } = render(inFrench(<ReadingPanel challenge={challenge} onAnswer={vi.fn()} />))
    expect(screen.getByText('Micro coupé')).toBeInTheDocument()
    expect(screen.getByText('Appuie pour parler')).toBeInTheDocument()
    expect(screen.getByText('Passer / Réussite manuelle')).toBeInTheDocument()

    rerender(
      inFrench(
        <ReadingPanel
          challenge={challenge}
          onAnswer={vi.fn()}
          speech={{ spokenText: 'Listening...', isListening: true }}
        />,
      ),
    )
    expect(screen.getByText("J'écoute...")).toBeInTheDocument()

    rerender(
      inFrench(
        <ReadingPanel challenge={challenge} onAnswer={vi.fn()} speech={{ spokenText: 'cat' }} />,
      ),
    )
    expect(screen.getByText('cat')).toBeInTheDocument()
  })

  it('rangement : question et bouton', () => {
    render(
      inFrench(
        <CleaningPanel
          challenge={{ question: 'Task Complete?', answer: 'yes' }}
          onAnswer={vi.fn()}
        />,
      ),
    )
    expect(screen.getByText('Tâche terminée ?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Terminé !' })).toBeInTheDocument()
  })

  it('suites : manche et consignes', () => {
    vi.useFakeTimers()
    render(inFrench(<PatternsPanel onAnswer={vi.fn()} difficulty={1} />))
    expect(screen.getByText(/Manche : 0/)).toBeInTheDocument()
    expect(screen.getByText('Regarde !')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(10_000))
    expect(screen.getByText('À toi !')).toBeInTheDocument()
  })
})

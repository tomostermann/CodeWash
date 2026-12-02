// Mini-jeu Trivia vu par le joueur : la question, 4 réponses, et ce qui se passe
// au clic. On le teste seul (TriviaPanel) puis branché dans une SkillCard en combat.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SkillCard from '../../src/components/skills/SkillCard.jsx'
import { SKILL_DATA, THEME_CONFIG } from '../../src/constants/gameData.jsx'
import { setTriviaDeck } from '../../src/games/trivia'
import TriviaPanel from '../../src/games/trivia/TriviaPanel.jsx'
import * as soundManager from '../../src/utils/soundManager'

vi.mock('../../src/utils/soundManager', async (importOriginal) => ({
  ...(await importOriginal()),
  playMismatch: vi.fn(),
  playClick: vi.fn(),
}))

const challenge = {
  type: 'trivia',
  question: 'How many legs does a spider have?',
  answer: '8',
  options: ['6', '8', '4', '10'],
  category: 'Animals',
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('TriviaPanel', () => {
  it('affiche la catégorie, la question et les 4 réponses', () => {
    render(<TriviaPanel challenge={challenge} onAnswer={vi.fn()} />)
    expect(screen.getByText('Animals')).toBeInTheDocument()
    expect(screen.getByText(challenge.question)).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['6', '8', '4', '10'])
  })

  it('bonne réponse : la renvoie au jeu, sans son d’erreur', () => {
    const onAnswer = vi.fn()
    render(<TriviaPanel challenge={challenge} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByRole('button', { name: '8' }))
    expect(onAnswer).toHaveBeenCalledWith('8')
    expect(soundManager.playMismatch).not.toHaveBeenCalled()
  })

  it('mauvaise réponse : WRONG, son d’erreur, bouton grisé et non recliquable', () => {
    const onAnswer = vi.fn()
    render(<TriviaPanel challenge={challenge} onAnswer={onAnswer} />)
    const wrong = screen.getByRole('button', { name: '6' })
    fireEvent.click(wrong)
    expect(onAnswer).toHaveBeenCalledWith('WRONG')
    expect(soundManager.playMismatch).toHaveBeenCalledTimes(1)
    expect(wrong).toBeDisabled()
    expect(wrong).toHaveClass('animate-shake')
    fireEvent.click(wrong)
    expect(onAnswer).toHaveBeenCalledTimes(1)
  })

  it('sans question (avant le premier tirage) n’affiche rien', () => {
    const { container } = render(<TriviaPanel challenge={null} onAnswer={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('Trivia dans une SkillCard', () => {
  const trivia = SKILL_DATA.find((s) => s.id === 'trivia')
  const props = {
    config: trivia,
    data: { level: 1, xp: 0, mobHealth: 60, mobMaxHealth: 60 },
    themeData: THEME_CONFIG.minecraft,
    mobName: 'Zombie',
    damageNumbers: [],
    difficulty: 1,
    unlockedDifficulty: 1,
    onStartBattle: vi.fn(),
    onEndBattle: vi.fn(),
    onMicClick: vi.fn(),
    setDifficulty: vi.fn(),
  }

  it('en combat, la question remplace la zone de réponse et les réponses touchent le mob', () => {
    const onMathSubmit = vi.fn()
    render(
      <SkillCard
        {...props}
        isCenter={false}
        isBattling
        challenge={challenge}
        onMathSubmit={onMathSubmit}
      />,
    )
    expect(screen.getByTestId('trivia-panel')).toBeInTheDocument()
    expect(screen.queryByText('Skip / Manual Success')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '8' }))
    expect(onMathSubmit).toHaveBeenCalledWith('8')
  })

  it('le thème renomme la carte (Spy : Interrogation)', () => {
    render(
      <SkillCard
        {...props}
        themeData={THEME_CONFIG.spy}
        isCenter={false}
        isBattling={false}
        challenge={null}
        onMathSubmit={vi.fn()}
      />,
    )
    expect(screen.getByText('Interrogation')).toBeInTheDocument()
  })

  it('au centre du carrousel, charge les questions à l’avance au niveau de la carte', () => {
    const deck = { prefetch: vi.fn(), next: vi.fn() }
    setTriviaDeck(deck)
    render(
      <SkillCard
        {...props}
        difficulty={5}
        isCenter
        isBattling={false}
        challenge={null}
        onMathSubmit={vi.fn()}
      />,
    )
    expect(deck.prefetch).toHaveBeenCalledWith(5)
  })

  it('une autre carte au centre ne charge rien', () => {
    const deck = { prefetch: vi.fn(), next: vi.fn() }
    setTriviaDeck(deck)
    const math = SKILL_DATA.find((s) => s.id === 'math')
    render(
      <SkillCard
        {...props}
        config={math}
        isCenter
        isBattling={false}
        challenge={null}
        onMathSubmit={vi.fn()}
      />,
    )
    expect(deck.prefetch).not.toHaveBeenCalled()
  })
})

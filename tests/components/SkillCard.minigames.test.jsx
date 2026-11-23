// Tests de caractérisation : mini-jeux de SkillCard (mémoire, Simon, écriture, maths).
// Ils figent le comportement ACTUEL vu par le joueur, avant le découpage de SkillCard
// (DEBT-G-09). Les délais reposent sur setTimeout : on utilise les faux timers de Vitest.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import SkillCard from '../../src/components/skills/SkillCard.jsx'
import { SKILL_DATA, THEME_CONFIG, FRIENDLY_MOBS } from '../../src/constants/gameData.jsx'

// Seul le clic est neutralisé : les autres sons passent par le vrai soundManager
// et son adapter audio, ce qui vérifie le chemin réel jusqu'à Audio.
vi.mock('../../src/utils/soundManager', async (importOriginal) => ({
  ...(await importOriginal()),
  playClick: vi.fn(),
}))

// DEBT-G-04 réparé : les fichiers d'origine n'ont jamais existé, on réutilise des sons UI.
const MATCH_SOUND = 'assets/sounds/ui/successful_hit.wav'
const MISMATCH_SOUND = 'assets/sounds/ui/fail.wav'

// jsdom ne joue pas de son : faux Audio qui garde la liste des fichiers demandés.
let playedSounds = []
class FakeAudio {
  constructor(src) {
    this.src = src
    this.volume = 1
  }
  play() {
    playedSounds.push(this.src)
    return Promise.resolve()
  }
}

const skill = (id) => SKILL_DATA.find((s) => s.id === id)

const renderSkill = (id, props = {}) => {
  const onMathSubmit = vi.fn()
  const utils = render(
    <SkillCard
      config={skill(id)}
      data={{ level: 1, xp: 0, mobHealth: 60, mobMaxHealth: 60 }}
      themeData={THEME_CONFIG.minecraft}
      isCenter={false}
      isBattling
      mobName="Zombie"
      challenge={null}
      damageNumbers={[]}
      difficulty={1}
      unlockedDifficulty={1}
      onMathSubmit={onMathSubmit}
      onStartBattle={vi.fn()}
      onEndBattle={vi.fn()}
      onMicClick={vi.fn()}
      setDifficulty={vi.fn()}
      {...props}
    />,
  )
  return { ...utils, onMathSubmit }
}

const advance = (ms) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
  playedSounds = []
  vi.stubGlobal('Audio', FakeAudio)
  // 0,5 : les mélanges par sort(() => random - 0,5) gardent l'ordre d'origine.
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
})

afterEach(() => {
  // Pas de globals Vitest : Testing Library ne démonte pas tout seul entre deux tests.
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('mini-jeu mémoire', () => {
  // Avec random = 0,5, difficulté 1 → 3 paires dans l'ordre [A, B, C, A, B, C].
  const [A, B, C] = Object.keys(FRIENDLY_MOBS)
  const cards = (container) => [...container.querySelectorAll('.perspective-1000')]
  const flip = (container, index) => fireEvent.click(cards(container)[index])

  it('distribue 2 × le nombre de paires de la difficulté, dans l’ordre du tirage', () => {
    const { container } = renderSkill('memory')
    const faces = cards(container).map((card) =>
      card.querySelectorAll('img')[1].getAttribute('src'),
    )
    expect(faces).toEqual([A, B, C, A, B, C].map((key) => FRIENDLY_MOBS[key]))

    const { container: hard } = renderSkill('memory', { difficulty: 7 })
    expect(cards(hard)).toHaveLength(20)
  })

  it('une paire trouvée disparaît après 300 ms et joue le son "match"', () => {
    const { container } = renderSkill('memory')
    flip(container, 0)
    flip(container, 3)
    expect(cards(container)).toHaveLength(6)

    advance(300)
    expect(cards(container)).toHaveLength(4)
    expect(playedSounds).toEqual([MATCH_SOUND])
  })

  it('deux cartes différentes : son "mismatch", tremblement, puis retournées après 300 + 500 ms', () => {
    const { container } = renderSkill('memory')
    flip(container, 0)
    flip(container, 1)
    expect(cards(container)[0]).toHaveClass('rotate-y-180')

    advance(300)
    expect(playedSounds).toEqual([MISMATCH_SOUND])
    expect(cards(container)[0]).toHaveClass('animate-shake-flipped')

    advance(500)
    expect(cards(container)[0]).not.toHaveClass('rotate-y-180')
    expect(cards(container)).toHaveLength(6)
  })

  it('une 3e carte est ignorée pendant la vérification d’une paire', () => {
    const { container } = renderSkill('memory')
    flip(container, 0)
    flip(container, 1)
    flip(container, 2)
    expect(cards(container)[2]).not.toHaveClass('rotate-y-180')
  })

  it('toutes les paires trouvées → onMathSubmit("WIN") 500 ms après la dernière', () => {
    const { container, onMathSubmit } = renderSkill('memory')
    for (const _pair of [0, 1, 2]) {
      // Les cartes trouvées sortent de la liste : la paire suivante est toujours en 0 et len/2.
      const half = cards(container).length / 2
      flip(container, 0)
      flip(container, half)
      advance(300)
    }
    expect(onMathSubmit).not.toHaveBeenCalled()
    advance(500)
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('WIN')
  })

  it('DEBT-G-10 : la victoire est encore envoyée après le démontage du composant', () => {
    const { container, onMathSubmit, unmount } = renderSkill('memory')
    for (const _pair of [0, 1, 2]) {
      const half = cards(container).length / 2
      flip(container, 0)
      flip(container, half)
      advance(300)
    }
    unmount()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    advance(500)
    expect(onMathSubmit).toHaveBeenCalledWith('WIN')
  })
})

describe('mini-jeu Simon (patterns)', () => {
  // Difficulté 1 : 2 axolotls (Pink, Cyan). random = 0,5 → index 1 → toujours Cyan.
  // Tempo manche 1 : 500 ms d'attente, 800 ms allumé, 280 ms éteint.
  const SEQUENCE_1 = 500 + 800 + 280
  const axolotl = (color) => screen.getByText(color, { selector: 'span' }).parentElement

  it('affiche autant d’axolotls que la difficulté le prévoit', () => {
    renderSkill('patterns', { difficulty: 3 })
    expect(screen.getAllByRole('img')).toHaveLength(1 + 4) // mob + 4 axolotls
  })

  it('joue la séquence : "Watch!", axolotl allumé avec sa note, puis "Your turn!"', () => {
    renderSkill('patterns')
    expect(screen.getByText('Watch!')).toBeInTheDocument()

    advance(500)
    expect(axolotl('Cyan')).toHaveClass('ring-4')
    expect(playedSounds).toEqual(['assets/sounds/axolotl/d4.wav'])

    advance(800)
    expect(axolotl('Cyan')).not.toHaveClass('ring-4')

    advance(280)
    expect(screen.getByText('Your turn!')).toBeInTheDocument()
  })

  it('un clic pendant la séquence est ignoré', () => {
    renderSkill('patterns')
    fireEvent.click(axolotl('Pink'))
    advance(SEQUENCE_1)
    expect(screen.getByText('Your turn!')).toBeInTheDocument()
  })

  it('bonne réponse : manche gagnée, onMathSubmit("WIN", 2) après 300 ms, séquence allongée', () => {
    const { onMathSubmit } = renderSkill('patterns')
    advance(SEQUENCE_1)
    fireEvent.click(axolotl('Cyan'))

    expect(screen.getByText(/Round: 1/)).toBeInTheDocument()
    advance(300)
    // dégâts = round(manches × 1,5)
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('WIN', 2)

    // La nouvelle séquence (2 × Cyan) démarre 800 ms après le clic.
    advance(500 + 500)
    expect(screen.getByText('Watch!')).toBeInTheDocument()
  })

  it('mauvaise réponse à la 1re manche : partie finie, sans écran "Game Over"', () => {
    const { onMathSubmit } = renderSkill('patterns')
    advance(SEQUENCE_1)
    fireEvent.click(axolotl('Pink'))

    expect(screen.queryByText('Your turn!')).not.toBeInTheDocument()
    expect(screen.queryByText(/Game Over/)).not.toBeInTheDocument()
    expect(playedSounds).toContain(MISMATCH_SOUND)
    expect(onMathSubmit).not.toHaveBeenCalled()
  })

  it('mauvaise réponse après une manche gagnée : "Game Over" et bouton Retry', () => {
    renderSkill('patterns')
    advance(SEQUENCE_1)
    fireEvent.click(axolotl('Cyan'))
    advance(800 + 500 + 2 * (800 + 280))
    fireEvent.click(axolotl('Pink'))

    expect(screen.getByText('Game Over! Rounds: 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(screen.getByText('Watch!')).toBeInTheDocument()
  })

  it('DEBT-G-10 : la séquence continue de jouer des sons après le démontage', () => {
    const { unmount } = renderSkill('patterns')
    unmount()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    advance(500)
    expect(playedSounds).toEqual(['assets/sounds/axolotl/d4.wav'])
  })
})

describe('mini-jeu écriture', () => {
  const challenge = {
    question: 'Write: CAT',
    answer: 'CAT',
    images: ['assets/mobs/friendly/cat.gif'],
  }
  const input = (container) => container.querySelector('input')

  it('affiche une case par lettre et l’image de l’objet', () => {
    const { container } = renderSkill('writing', { challenge })
    expect(container.querySelectorAll('.font-mono')).toHaveLength(3)
    expect(screen.getByRole('img', { name: '' })).toHaveAttribute('src', challenge.images[0])
  })

  it('mot juste (minuscules acceptées) → onMathSubmit("CAT")', () => {
    const { container, onMathSubmit } = renderSkill('writing', { challenge })
    fireEvent.change(input(container), { target: { value: 'cat' } })
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('CAT')
  })

  it('les espaces sont ignorés dans la réponse', () => {
    const twoWords = { question: 'Write: IRON GOLEM', answer: 'IRON GOLEM', images: [] }
    const { container, onMathSubmit } = renderSkill('writing', { challenge: twoWords })
    fireEvent.change(input(container), { target: { value: 'irongolem' } })
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('IRONGOLEM')
  })

  it('mot faux : son "mismatch", champ bloqué 500 ms puis vidé, SANS appel à onMathSubmit', () => {
    const { container, onMathSubmit } = renderSkill('writing', { challenge })
    fireEvent.change(input(container), { target: { value: 'dog' } })

    expect(playedSounds).toEqual([MISMATCH_SOUND])
    expect(input(container)).toBeDisabled()
    expect(onMathSubmit).not.toHaveBeenCalled()

    advance(500)
    expect(input(container)).not.toBeDisabled()
    expect(input(container)).toHaveValue('')
  })
})

describe('mini-jeu maths', () => {
  const challenge = { type: 'math', question: '5 + 7 = ?', answer: '12' }
  const input = (container) => container.querySelector('input')

  it('réponse juste → onMathSubmit("12")', () => {
    const { container, onMathSubmit } = renderSkill('math', { challenge })
    fireEvent.change(input(container), { target: { value: '12' } })
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('12')
  })

  it('réponse fausse de la bonne longueur → onMathSubmit("WRONG"), contrairement à l’écriture', () => {
    const { container, onMathSubmit } = renderSkill('math', { challenge })
    fireEvent.change(input(container), { target: { value: '13' } })
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('WRONG')
  })

  it('les caractères non numériques sont filtrés', () => {
    const { container, onMathSubmit } = renderSkill('math', { challenge })
    fireEvent.change(input(container), { target: { value: '1a' } })
    expect(input(container)).toHaveValue('1')
    expect(onMathSubmit).not.toHaveBeenCalled()
  })
})

describe('mini-jeu lecture', () => {
  const challenge = { type: 'reading', question: 'SEE', answer: 'SEE' }
  const wordBox = (container) => container.querySelector('.border-2.rounded.flex.items-center')

  it('affiche le mot, le texte entendu et le bouton micro', () => {
    renderSkill('reading', { challenge, spokenText: 'Listening...' })
    expect(screen.getByText('SEE')).toBeInTheDocument()
    expect(screen.getByText('Listening...')).toBeInTheDocument()
    expect(screen.getByText('Tap to Speak')).toBeInTheDocument()
  })

  it('mauvais mot entendu : cadre rouge pendant 500 ms', () => {
    const { container, rerender } = renderSkill('reading', { challenge, spokenText: '' })
    const props = (spokenText) => (
      <SkillCard
        config={skill('reading')}
        data={{ level: 1, xp: 0 }}
        themeData={THEME_CONFIG.minecraft}
        isBattling
        mobName="Zombie"
        challenge={challenge}
        damageNumbers={[]}
        difficulty={1}
        unlockedDifficulty={1}
        onMathSubmit={vi.fn()}
        spokenText={spokenText}
      />
    )
    rerender(props('DOG'))
    expect(wordBox(container)).toHaveClass('border-red-500')
    advance(500)
    expect(wordBox(container)).not.toHaveClass('border-red-500')
  })

  it.each([
    ['le bon mot', 'SEE'],
    ['un homophone', 'SEA'],
    ['un seul caractère', 'C'],
  ])('%s : pas de cadre rouge', (_label, spoken) => {
    const { container, rerender } = renderSkill('reading', { challenge, spokenText: '' })
    rerender(
      <SkillCard
        config={skill('reading')}
        data={{ level: 1, xp: 0 }}
        themeData={THEME_CONFIG.minecraft}
        isBattling
        mobName="Zombie"
        challenge={challenge}
        damageNumbers={[]}
        difficulty={1}
        unlockedDifficulty={1}
        onMathSubmit={vi.fn()}
        spokenText={spoken}
      />,
    )
    expect(wordBox(container)).not.toHaveClass('border-red-500')
  })

  it('"Skip / Manual Success" valide avec la bonne réponse', () => {
    const { onMathSubmit } = renderSkill('reading', { challenge })
    fireEvent.click(screen.getByText('Skip / Manual Success'))
    expect(onMathSubmit).toHaveBeenCalledExactlyOnceWith('SEE')
  })
})

describe('costumes de monstres selon le thème', () => {
  const challenge = { type: 'math', question: '5 + 7 = ?', answer: '12' }

  it('thème K-pop : le Zombie apparaît en Shadow Imp', () => {
    renderSkill('math', { challenge, themeData: THEME_CONFIG.kpop })
    expect(screen.getByAltText('Shadow Imp')).toHaveAttribute(
      'src',
      'assets/themes/kpop/mobs/grunt.svg',
    )
    expect(screen.queryByAltText('Zombie')).not.toBeInTheDocument()
  })

  it('thème Minecraft : le Zombie reste un Zombie', () => {
    renderSkill('math', { challenge })
    expect(screen.getByAltText('Zombie')).toHaveAttribute('src', 'assets/mobs/hostile/zombie.png')
  })
})

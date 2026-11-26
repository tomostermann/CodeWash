// Textes de données de la zone Plateforme (ADR-0006) : noms et descriptions des achievements,
// rangs, effets de bordure, badges. Deux garanties :
// 1. chaque achievement, palier et badge a un texte anglais (jamais la clé brute à l'écran) ;
// 2. pseudo-langue : on rend le jeu dans une langue « xx » où chaque texte anglais est
//    entouré de ⟪ ⟫. Un texte qui sort sans ⟪ ⟫ ne passe pas par t().
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import MenuDrawer from '../../../src/components/drawers/MenuDrawer.jsx'
import AchievementToast from '../../../src/components/ui/AchievementToast.jsx'
import { ACHIEVEMENTS } from '../../../src/constants/achievements.js'
import { BADGE_TIERS, SKILL_DATA } from '../../../src/constants/gameData.jsx'
import I18nProvider from '../../../src/i18n/I18nProvider.jsx'
import { MESSAGES, translateEnglish } from '../../../src/i18n/locales.js'
import {
  getAchievementDescription,
  getAchievementDisplayName,
  getAchievementName,
  getTierName,
  getTierRank,
} from '../../../src/utils/achievementUtils.js'
import { calculateXPToLevel } from '../../../src/utils/gameUtils.js'

// Garde la structure, entoure chaque texte : { a: 'Play' } → { a: '⟪Play⟫' }.
const pseudo = (tree) =>
  Object.fromEntries(
    Object.entries(tree).map(([key, value]) => [
      key,
      typeof value === 'string' ? `⟪${value}⟫` : pseudo(value),
    ]),
  )

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'xx', name: 'Pseudo' },
]
const PSEUDO_MESSAGES = { en: MESSAGES.en, xx: pseudo(MESSAGES.en) }

const renderInPseudo = (ui) =>
  render(
    <I18nProvider messages={PSEUDO_MESSAGES} languages={LANGUAGES} getBrowserLanguage={() => 'xx'}>
      {ui}
    </I18nProvider>,
  )

// Le coffre de butin (toast en bas de l'écran) : on y lit le nom de la matière.
const lootToast = () => document.querySelector('.animate-toast')

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('textes anglais des données', () => {
  const isKey = (text) => /^(achievements|cosmetics)\./.test(text)

  it('chaque achievement a un nom et une description', () => {
    for (const id of Object.keys(ACHIEVEMENTS)) {
      expect(getAchievementName(id), id).not.toSatisfy(isKey)
      expect(getAchievementDescription(id), id).not.toSatisfy(isKey)
    }
  })

  it('chaque palier a un nom, et les 8 rangs vont de Bronze à Mythic', () => {
    for (const [id, achievement] of Object.entries(ACHIEVEMENTS)) {
      if (!achievement.isTiered) continue
      achievement.tiers.forEach((tier, index) => {
        expect(getTierName(id, index), `${id} ${tier.level}`).not.toSatisfy(isKey)
      })
    }
    // Le texte d'un palier est rangé sous son niveau : deux paliers au même niveau
    // partageraient un texte sans que rien ne casse.
    for (const [id, achievement] of Object.entries(ACHIEVEMENTS)) {
      if (!achievement.isTiered) continue
      const levels = achievement.tiers.map((tier) => tier.level)
      expect(new Set(levels).size, `${id} : niveaux de paliers uniques`).toBe(levels.length)
    }
    const ranks = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => getTierRank(index))
    expect(ranks[0]).toBe('Bronze')
    expect(ranks[7]).toBe('Mythic')
    for (const rank of ranks) expect(rank).not.toSatisfy(isKey)
  })

  it('chaque badge a un nom, y compris « Star » (bordure arc-en-ciel)', () => {
    for (const title of [...BADGE_TIERS.map((tier) => tier.title), 'Star']) {
      expect(translateEnglish(`cosmetics.badges.${title}`), title).not.toSatisfy(isKey)
    }
  })

  it('le nom affiché passe par le traducteur reçu', () => {
    const t = (key) => `<${key}>`
    expect(getAchievementDisplayName('first_steps', {}, {}, t)).toBe(
      '<achievements.first_steps.name>',
    )
    expect(getAchievementDisplayName('phantom_hunter', { phantomsCaught: 10 }, {}, t)).toBe(
      '<achievements.phantom_hunter.tiers.10>',
    )
  })
})

describe('pseudo-langue : les textes de données passent par t()', () => {
  it('drawers Menu et Cosmétiques : noms, descriptions, badges, rang suivant', () => {
    const { container } = renderInPseudo(<App />)
    const text = container.textContent

    expect(text).toContain('⟪Ghost Buster⟫')
    expect(text).toContain('⟪Catch Phantoms⟫')
    expect(text).toContain('⟪Next: ⟪Bronze⟫⟫')
    expect(text).toContain('⟪Frost⟫')
    expect(text).toContain('⟪Glacial crystal majesty⟫')
    expect(text).toContain('⟪Live Wire⟫')
    expect(text).toContain('⟪Speed Demon⟫')
    expect(text).toContain('⟪⟪Wood⟫ Badge Required⟫')
    expect(text).toContain('⟪⟪Wood⟫ (Lvl 20)⟫')
    expect(container.querySelector('[title="⟪⟪Wood⟫ - Level 20⟫"]')).not.toBeNull()
    // États « verrouillé » écrits avant dans un ternaire, que la règle ESLint ne voyait pas.
    expect(text).toContain('⟪🔒 Locked⟫')
    expect(text).toContain('⟪✗ Locked⟫')
    expect(text).not.toMatch(/(?<!⟪)(✗|🔒|✓) (Locked|Unlocked)/)

    // Aucune clé brute, et aucune description anglaise hors ⟪ ⟫.
    expect(text).not.toMatch(/\b(achievements|cosmetics)\.[\w-]+\./)
    const descriptions = [
      ...Object.values(MESSAGES.en.cosmetics.effects).map((effect) => effect.description),
      ...Object.keys(ACHIEVEMENTS).map((id) => MESSAGES.en.achievements[id].description),
    ]
    for (const description of descriptions) {
      expect(text.replaceAll(`⟪${description}⟫`, ''), description).not.toContain(description)
    }
  })

  it('menu : un palier atteint affiche son nom et le rang suivant (« Next: Silver »)', () => {
    const skills = Object.fromEntries(
      SKILL_DATA.map((skill) => [skill.id, { level: 1, xp: 0, difficulty: 1 }]),
    )
    const { container } = renderInPseudo(
      <MenuDrawer isOpen skills={skills} stats={{ phantomsCaught: 5 }} />,
    )
    expect(container.textContent).toContain('⟪Bronze Ghost Buster⟫')
    expect(container.textContent).toContain('⟪Next: ⟪Silver⟫⟫')
  })

  it('toast : nom du palier et rang', () => {
    const { container } = renderInPseudo(
      <AchievementToast achievementId="phantom_hunter" tierIndex={1} />,
    )
    expect(container.textContent).toContain('⟪Silver Ghost Buster⟫')
    expect(container.textContent).toContain('⟪⟪Silver⟫ Tier⟫')
  })

  it('toast sans palier : nom de l’achievement', () => {
    const { container } = renderInPseudo(<AchievementToast achievementId="first_steps" />)
    expect(container.textContent).toContain('⟪First Steps⟫')
  })
})

describe('pseudo-langue : derniers textes de App.jsx', () => {
  it('bouton plein écran : title et aria-label', () => {
    renderInPseudo(<App />)
    const button = screen.getByTitle('⟪Enter fullscreen⟫')
    expect(button.getAttribute('aria-label')).toBe('⟪Enter fullscreen⟫')
  })

  it('coffre après un boss vaincu : « New Rank! » passe par t()', () => {
    // Même mise en place que progression.test.jsx : Reading juste sous le niveau 21.
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({
        skills: {
          reading: {
            level: 20,
            xp: calculateXPToLevel(1, 20) - 1,
            difficulty: 1,
            mobHealth: 12,
            mobMaxHealth: 60,
          },
        },
        theme: 'minecraft',
        stats: {},
      }),
    )
    renderInPseudo(<App />)
    fireEvent.click(screen.getByText('⟪Enchant!⟫'))
    fireEvent.click(screen.getByText('⟪Skip / Manual Success⟫'))
    expect(screen.getByText('⟪New Rank!⟫')).toBeInTheDocument()
    expect(lootToast().textContent).toContain('⟪Enchanting Table⟫')
  })

  it('Phantom attrapé en combat : image, « +1 Level! » et coffre « Phantom Bonus! »', () => {
    // Math.random vaut 0 et aucun passage n'est enregistré : le Phantom part tout de suite.
    vi.useFakeTimers()
    try {
      renderInPseudo(<App />)
      // « Enchant! » vient de SkillCard (zone Jeu), traduite elle aussi.
      fireEvent.click(screen.getByText('⟪Enchant!⟫'))
      act(() => vi.advanceTimersByTime(1))
      fireEvent.click(screen.getByAltText('⟪Phantom⟫'))
      expect(screen.getByText('⟪+1 Level!⟫')).toBeInTheDocument()
      expect(screen.getByText('⟪Phantom Bonus!⟫')).toBeInTheDocument()
      expect(lootToast().textContent).toContain('⟪Enchanting Table⟫')
    } finally {
      vi.useRealTimers()
    }
  })
})

// Tests de caractérisation de la persistance et des profils, à travers <App /> :
// toute la logique de sauvegarde vit dans le composant (loadSkills, loadTheme, loadStats,
// useEffect d'écriture), elle n'est pas importable. On prépare donc localStorage, on rend
// l'application, et on lit ce qu'elle a réécrit. Ces tests protègent la donnée la plus
// précieuse du joueur (sa progression) avant de découper App.jsx en hooks.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../../src/App.jsx'
import { getDefaultStats } from '../../../src/utils/achievementUtils.js'

const SKILL_IDS = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns', 'trivia']
const TODAY = '2026-11-16'

const readJson = (key) => JSON.parse(localStorage.getItem(key))
const save = (profileId) => readJson(`heroSkills_v23_p${profileId}`)

beforeEach(() => {
  localStorage.clear()
  // Hasard figé : l'app tire des mobs et des auras au chargement (DEBT-G-12).
  vi.spyOn(Math, 'random').mockReturnValue(0)
  // Seule Date est simulée : l'app enregistre la date de connexion du jour au montage.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('smoke', () => {
  it('<App /> se rend sans planter et affiche les 7 compétences', () => {
    render(<App />)
    for (const name of [
      'Enchanting Table',
      'Redstone',
      'Crafting Table',
      'Chest Management',
      "Match n' Hatch",
      'Logic Building',
      'Library',
    ]) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0)
    }
  })
})

describe('premier lancement (aucune sauvegarde)', () => {
  it('écrit exactement ces 6 clés', () => {
    render(<App />)
    expect(Object.keys(localStorage).sort()).toEqual([
      'borderColor_p1',
      'borderEffect_p1',
      'currentProfile_v1',
      'heroParentStatus_v1',
      'heroProfileNames_v1',
      'heroSkills_v23_p1',
    ])
  })

  it('profil 1, noms et contrôle parental par défaut, cosmétiques par défaut', () => {
    render(<App />)
    expect(localStorage.getItem('currentProfile_v1')).toBe('1')
    expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' })
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: false, 2: false, 3: false })
    expect(localStorage.getItem('borderEffect_p1')).toBe('solid')
    expect(localStorage.getItem('borderColor_p1')).toBe('#FFD700')
  })

  // 20/11 (DEBT-P-12) : seul changement voulu du format, le champ `version` s'ajoute.
  // Les anciennes sauvegardes, sans ce champ, se lisent toujours (tests/unit/platform).
  it('format de la sauvegarde : { version: 1, skills, theme, stats }, 7 compétences au niveau 1 (Trivia ajouté le 23/11)', () => {
    render(<App />)
    const data = save(1)
    expect(Object.keys(data).sort()).toEqual(['skills', 'stats', 'theme', 'version'])
    expect(data.version).toBe(1)
    expect(data.theme).toBe('minecraft')
    expect(Object.keys(data.skills)).toEqual(SKILL_IDS)
    for (const id of SKILL_IDS) {
      expect(data.skills[id]).toMatchObject({
        level: 1,
        xp: 0,
        difficulty: 1,
        earnedBadges: [],
        mobHealth: 60,
        mobMaxHealth: 60,
        lostLevel: false,
        recoveryDifficulty: null,
      })
    }
  })

  it('stats par défaut, avec la date de connexion du jour', () => {
    render(<App />)
    expect(save(1).stats).toEqual({ ...getDefaultStats(), loginDates: [TODAY] })
  })
})

describe('rechargement d’une sauvegarde', () => {
  const seeded = {
    skills: {
      reading: {
        level: 7,
        xp: 30,
        difficulty: 2,
        earnedBadges: [],
        mobHealth: 100,
        mobMaxHealth: 180,
      },
    },
    theme: 'spy',
    stats: { totalMobsDefeated: 12, loginDates: ['2026-11-15'] },
  }

  it('garde la progression, le thème et les stats, complète ce qui manque', () => {
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify(seeded))
    render(<App />)
    const data = save(1)
    expect(data.skills.reading).toMatchObject(seeded.skills.reading)
    expect(data.skills.math).toMatchObject({ level: 1, xp: 0 }) // compétence absente : valeurs neutres
    expect(data.theme).toBe('spy')
    expect(data.stats.totalMobsDefeated).toBe(12)
    expect(data.stats.totalDeaths).toBe(0) // champ absent : complété par getDefaultStats
    expect(data.stats.loginDates).toEqual(['2026-11-15', TODAY])
  })

  it('n’ajoute pas deux fois la date du jour', () => {
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({ ...seeded, stats: { loginDates: [TODAY] } }),
    )
    render(<App />)
    expect(save(1).stats.loginDates).toEqual([TODAY])
  })

  it('rétro-compatibilité : une vieille sauvegarde sans difficulté, badges ni PV est complétée', () => {
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({
        skills: { math: { level: 4, xp: 10, difficulty: 'x', earnedBadges: null } },
      }),
    )
    render(<App />)
    expect(save(1).skills.math).toMatchObject({
      level: 4,
      xp: 10,
      difficulty: 1,
      earnedBadges: [],
      mobHealth: 60,
      mobMaxHealth: 60,
      lostLevel: false,
      recoveryDifficulty: null,
    })
  })

  it('format très ancien : les compétences à la racine, sans enveloppe { skills }', () => {
    localStorage.setItem('heroSkills_v23_p1', JSON.stringify({ writing: { level: 9 } }))
    render(<App />)
    expect(save(1).skills.writing.level).toBe(9)
    expect(save(1).theme).toBe('minecraft')
  })
})

describe('migration de l’ancienne clé sans profil (heroSkills_v23)', () => {
  it('le profil 1 la relit et la recopie sous heroSkills_v23_p1, sans la supprimer', () => {
    localStorage.setItem(
      'heroSkills_v23',
      JSON.stringify({ skills: { patterns: { level: 5 } }, theme: 'kpop' }),
    )
    render(<App />)
    expect(save(1).skills.patterns.level).toBe(5)
    expect(save(1).theme).toBe('kpop')
    expect(localStorage.getItem('heroSkills_v23')).not.toBeNull()
  })

  it('un autre profil l’ignore', () => {
    localStorage.setItem('heroSkills_v23', JSON.stringify({ skills: { patterns: { level: 5 } } }))
    localStorage.setItem('currentProfile_v1', '2')
    render(<App />)
    expect(save(2).skills.patterns.level).toBe(1)
  })
})

describe('sauvegarde corrompue', () => {
  it('ne plante pas, repart des valeurs par défaut et l’écrase (erreur seulement en console)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem('heroSkills_v23_p1', '{pas du json')
    render(<App />)
    expect(save(1).skills.reading.level).toBe(1)
    expect(save(1).theme).toBe('minecraft')
    // DEBT-P-01 : l'erreur est avalée, le joueur perd sa progression sans message.
    expect(warn).toHaveBeenCalledWith('Failed to parse saved skills:', expect.any(SyntaxError))
  })
})

describe('profils', () => {
  it('ouvre le profil enregistré comme courant et n’écrit que sa sauvegarde', () => {
    const profile1 = JSON.stringify({
      skills: { reading: { level: 3 } },
      theme: 'minecraft',
      stats: {},
    })
    localStorage.setItem('heroSkills_v23_p1', profile1)
    localStorage.setItem('heroSkills_v23_p2', JSON.stringify({ skills: { reading: { level: 8 } } }))
    localStorage.setItem('currentProfile_v1', '2')
    render(<App />)
    expect(save(2).skills.reading.level).toBe(8)
    expect(localStorage.getItem('heroSkills_v23_p1')).toBe(profile1) // profil 1 intact
    expect(localStorage.getItem('borderEffect_p2')).toBe('solid')
    expect(localStorage.getItem('borderEffect_p1')).toBeNull()
  })

  it('garde les noms et le contrôle parental enregistrés', () => {
    localStorage.setItem(
      'heroProfileNames_v1',
      JSON.stringify({ 1: 'Lina', 2: 'Player 2', 3: 'Noé' }),
    )
    localStorage.setItem('heroParentStatus_v1', JSON.stringify({ 1: true, 2: false, 3: false }))
    render(<App />)
    expect(readJson('heroProfileNames_v1')).toEqual({ 1: 'Lina', 2: 'Player 2', 3: 'Noé' })
    expect(readJson('heroParentStatus_v1')).toEqual({ 1: true, 2: false, 3: false })
  })

  it('garde les cosmétiques du profil', () => {
    localStorage.setItem('borderEffect_p1', 'rainbow')
    localStorage.setItem('borderColor_p1', '#00FF00')
    render(<App />)
    expect(localStorage.getItem('borderEffect_p1')).toBe('rainbow')
    expect(localStorage.getItem('borderColor_p1')).toBe('#00FF00')
  })
})

describe('changement de profil depuis les réglages', () => {
  const seedTwoProfiles = () => {
    localStorage.setItem(
      'heroSkills_v23_p1',
      JSON.stringify({
        skills: { reading: { level: 3 } },
        theme: 'minecraft',
        stats: { totalMobsDefeated: 5, loginDates: [TODAY] },
      }),
    )
    localStorage.setItem(
      'heroSkills_v23_p2',
      JSON.stringify({
        skills: { reading: { level: 8 } },
        theme: 'spy',
        stats: { totalMobsDefeated: 99, loginDates: [TODAY] },
      }),
    )
    localStorage.setItem('borderEffect_p1', 'solid')
    localStorage.setItem('borderEffect_p2', 'rainbow')
    localStorage.setItem('borderColor_p1', '#FF0000')
    localStorage.setItem('borderColor_p2', '#00FF00')
  }

  const switchToProfile2 = () => {
    render(<App />)
    // Le tiroir des réglages est toujours rendu (caché hors écran). Le numéro et le nom du
    // profil y sont affichés sans virgule derrière (DEBT-P-21).
    expect(screen.getByText('P2')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Player 2'))
  }

  it('charge les compétences et le thème du profil choisi, et le mémorise comme courant', () => {
    seedTwoProfiles()
    switchToProfile2()
    expect(localStorage.getItem('currentProfile_v1')).toBe('2')
    expect(save(2).skills.reading.level).toBe(8)
    expect(save(2).theme).toBe('spy')
    expect(save(1).skills.reading.level).toBe(3) // profil 1 intact
  })

  // DEBT-P-10, corrigé le 20/11. Avant, handleSwitchProfile rechargeait skills et theme
  // mais pas stats ni les cosmétiques : l'effet de sauvegarde écrivait les stats et la bordure
  // du profil 1 dans le profil 2. Ce test figeait le bug (toBe(5), toBe('solid')) ; il est
  // inversé dans la PR de correction et attend maintenant le bon comportement.
  it('P-10 corrigé : garde les stats et la bordure du profil choisi', () => {
    seedTwoProfiles()
    switchToProfile2()
    expect(save(2).stats.totalMobsDefeated).toBe(99)
    expect(localStorage.getItem('borderEffect_p2')).toBe('rainbow')
    expect(localStorage.getItem('borderColor_p2')).toBe('#00FF00')
    expect(save(1).stats.totalMobsDefeated).toBe(5) // profil 1 intact
    expect(localStorage.getItem('borderEffect_p1')).toBe('solid')
    expect(localStorage.getItem('borderColor_p1')).toBe('#FF0000')
  })

  // Relu le 20/11 : l'effet « date de connexion » ne tourne qu'au montage. Sans ce cas, un
  // profil toujours ouvert par changement de profil n'aurait jamais sa connexion du jour.
  it('enregistre la connexion du jour pour le profil ouvert par changement', () => {
    seedTwoProfiles()
    const p2 = JSON.parse(localStorage.getItem('heroSkills_v23_p2'))
    p2.stats.loginDates = ['2026-11-10']
    localStorage.setItem('heroSkills_v23_p2', JSON.stringify(p2))
    switchToProfile2()
    expect(save(2).stats.loginDates).toEqual(['2026-11-10', TODAY])
  })
})

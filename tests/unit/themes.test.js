// Contrat 6 : un manifeste par thème, vérifié au chargement. Un thème cassé est écarté
// avec un avertissement au lieu de casser le jeu ; seul le thème par défaut est obligatoire.
import { describe, it, expect, vi } from 'vitest'
import { SKILL_DATA, THEME_CONFIG, THEMES_LIST } from '../../src/constants/gameData.jsx'
import {
  THEME_MANIFESTS,
  DEFAULT_THEME_ID,
  loadThemes,
  toThemeConfig,
} from '../../src/themes/index.js'
import { validateTheme, THEME_SKILL_IDS } from '../../src/themes/validateTheme.js'
import kpop from '../../src/themes/kpop.js'
import minecraft from '../../src/themes/minecraft.js'
import { COSTUME_SLOTS } from '../../src/themes/costumes.js'
import englishThemes from '../../src/i18n/locales/en/themes.json'

// Copie modifiable d'un manifeste valide, pour fabriquer des thèmes cassés.
const brokenKpop = (change) => {
  const copy = structuredClone(kpop)
  change(copy)
  return copy
}

describe('manifestes des thèmes', () => {
  it('chaque manifeste respecte le contrat', () => {
    for (const manifest of THEME_MANIFESTS) expect(validateTheme(manifest)).toEqual([])
  })

  it('la liste des mini-jeux du contrat est celle de SKILL_DATA', () => {
    expect(THEME_SKILL_IDS).toEqual(SKILL_DATA.map((skill) => skill.id))
  })

  it('THEME_CONFIG et THEMES_LIST sont construits à partir des manifestes, dans l’ordre', () => {
    const ids = THEME_MANIFESTS.map((manifest) => manifest.id)
    expect(Object.keys(THEME_CONFIG)).toEqual(ids)
    expect(THEMES_LIST.map((theme) => theme.id)).toEqual(ids)
    expect(THEMES_LIST[1]).toEqual({
      id: 'kpop',
      name: 'K-Pop Demon Hunters',
      img: 'assets/themes/kpop.jpg',
    })
  })

  it('le fond du manifeste devient le style CSS lu par le jeu', () => {
    expect(THEME_CONFIG.spy.style).toEqual({
      backgroundImage: "url('assets/themes/spy.png')",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    })
  })

  it('un thème sans costumes n’a pas de clé costumes (Minecraft garde ses mobs)', () => {
    expect(toThemeConfig(minecraft).assets).not.toHaveProperty('costumes')
    expect(toThemeConfig(kpop).assets.costumes.grunt.name).toBe('Shadow Imp')
  })
})

describe('validateTheme : ce qui est refusé', () => {
  it.each([
    ['un nom vide', (t) => (t.name = '  '), 'name is missing'],
    ['un id avec majuscule', (t) => (t.id = 'KPop'), 'id must be lowercase'],
    ['une image hors de assets/', (t) => (t.images.logo = 'logo.png'), 'images.logo'],
    ['un mini-jeu sans nom', (t) => delete t.skills.math, 'skills.math.name'],
    ['un costume incomplet', (t) => delete t.costumes.boss.img, 'costumes.boss'],
  ])('%s', (_label, change, message) => {
    expect(validateTheme(brokenKpop(change)).join('\n')).toContain(message)
  })

  it('un manifeste qui n’est pas un objet', () => {
    expect(validateTheme(null)).toEqual(['manifest is not an object'])
  })
})

describe('loadThemes : chargement', () => {
  it('écarte un thème cassé, prévient, et garde les autres', () => {
    const warn = vi.fn()
    const broken = brokenKpop((t) => (t.name = ''))
    const loaded = loadThemes([minecraft, broken], warn)
    expect(loaded.map((t) => t.id)).toEqual(['minecraft'])
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"kpop" left out'))
  })

  it('écarte un deuxième thème avec le même id', () => {
    const warn = vi.fn()
    expect(loadThemes([minecraft, kpop, kpop], warn).map((t) => t.id)).toEqual([
      'minecraft',
      'kpop',
    ])
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('used twice'))
  })

  it(`refuse de charger sans thème par défaut valide (${DEFAULT_THEME_ID})`, () => {
    expect(() => loadThemes([kpop], vi.fn())).toThrow('default theme')
  })
})

describe('traductions des thèmes', () => {
  // Sans traduction, la carte garde le nom du manifeste (themeText.js) : rien ne casse, mais
  // un joueur francophone verrait de l'anglais. Les autres langues sont comparées à l'anglais
  // par tests/unit/i18n/locales.test.js.
  it.each(THEME_MANIFESTS.map((manifest) => [manifest.id, manifest]))(
    'le thème %s a ses noms de cartes et de costumes dans themes.json',
    (id, manifest) => {
      const texts = englishThemes[id]
      expect(Object.keys(texts.skills)).toEqual(THEME_SKILL_IDS)
      if (manifest.costumes) expect(Object.keys(texts.costumes)).toEqual(COSTUME_SLOTS)
    },
  )
})

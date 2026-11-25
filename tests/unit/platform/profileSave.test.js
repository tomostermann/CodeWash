// Lecture et écriture de la sauvegarde d'un profil (DEBT-P-12). Le format ne change pas :
// ces tests vérifient surtout que les anciennes sauvegardes se lisent toujours.
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SAVE_VERSION,
  readProfileSave,
  removeProfileSave,
  writeProfileSave,
} from '../../../src/platform/profileSave.js'
import { createMemoryStorage } from '../../../src/services/storage.js'

afterEach(() => vi.restoreAllMocks())

const storageWith = (entries) =>
  createMemoryStorage(
    Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, JSON.stringify(v)])),
  )

describe('readProfileSave', () => {
  it('renvoie null quand le profil n’a pas de sauvegarde', () => {
    expect(readProfileSave(createMemoryStorage(), 2)).toBeNull()
  })

  it('lit une sauvegarde actuelle', () => {
    const storage = storageWith({
      heroSkills_v23_p2: {
        version: 1,
        skills: { math: { level: 3 } },
        theme: 'ocean',
        stats: { a: 1 },
      },
    })
    expect(readProfileSave(storage, 2)).toEqual({
      version: 1,
      skills: { math: { level: 3 } },
      theme: 'ocean',
      stats: { a: 1 },
    })
  })

  it('lit une sauvegarde sans numéro de version comme la version 1', () => {
    const storage = storageWith({ heroSkills_v23_p1: { skills: {}, theme: 'minecraft' } })
    expect(readProfileSave(storage, 1).version).toBe(1)
  })

  it('lit le format le plus ancien, compétences à la racine', () => {
    const storage = storageWith({ heroSkills_v23_p1: { reading: { level: 4 } } })
    expect(readProfileSave(storage, 1)).toMatchObject({ skills: { reading: { level: 4 } } })
  })

  it('profil 1 seulement : se replie sur la clé d’avant les profils', () => {
    const storage = storageWith({ heroSkills_v23: { skills: { reading: { level: 7 } } } })
    expect(readProfileSave(storage, 1).skills.reading.level).toBe(7)
    expect(readProfileSave(storage, 2)).toBeNull()
  })

  it.each(['{oups', '42', 'null'])('sauvegarde abîmée (%s) : mise de côté telle quelle', (raw) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = createMemoryStorage({ heroSkills_v23_p2: raw })
    expect(readProfileSave(storage, 2)).toBeNull()
    // Le jeu écrit les valeurs par défaut sur la clé normale : la copie doit survivre.
    writeProfileSave(storage, 2, { skills: {}, theme: 'minecraft', stats: {} })
    expect(storage.get('heroSkills_v23_p2_broken')).toBe(raw)
    expect(warn).toHaveBeenCalledWith(expect.any(String), expect.anything())
  })

  it('met de côté sous le nom de la clé d’origine (sauvegarde d’avant les profils)', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = createMemoryStorage({ heroSkills_v23: '{oups' })
    readProfileSave(storage, 1)
    expect(storage.get('heroSkills_v23_broken')).toBe('{oups')
  })

  it('une sauvegarde saine n’est jamais mise de côté', () => {
    const storage = storageWith({ heroSkills_v23_p1: { skills: {} } })
    readProfileSave(storage, 1)
    expect(Object.keys(storage.dump())).toEqual(['heroSkills_v23_p1'])
  })

  it('deux sauvegardes abîmées : la première copie reste, elle n’est pas réécrite', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const storage = createMemoryStorage({ heroSkills_v23_p2: '{un' })
    readProfileSave(storage, 2)
    const set = vi.spyOn(storage, 'set')
    readProfileSave(storage, 2)
    expect(set).not.toHaveBeenCalled()
    storage.set('heroSkills_v23_p2', '{deux')
    readProfileSave(storage, 2)
    expect(storage.get('heroSkills_v23_p2_broken')).toBe('{un')
  })

  it('remise à zéro : efface la sauvegarde et sa copie, pas celles des autres', () => {
    const storage = createMemoryStorage({
      heroSkills_v23: 'a',
      heroSkills_v23_broken: 'b',
      heroSkills_v23_p1: 'c',
      heroSkills_v23_p1_broken: 'd',
      heroSkills_v23_p2: 'e',
      heroSkills_v23_p2_broken: 'f',
    })
    removeProfileSave(storage, 2)
    expect(Object.keys(storage.dump())).toEqual([
      'heroSkills_v23',
      'heroSkills_v23_broken',
      'heroSkills_v23_p1',
      'heroSkills_v23_p1_broken',
    ])
    removeProfileSave(storage, 1)
    expect(storage.dump()).toEqual({})
  })

  it('stockage plein : prévient et continue', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const full = {
      get: (key) => (key.endsWith('_broken') ? null : '{oups'),
      set: () => {
        throw new Error('quota')
      },
    }
    expect(readProfileSave(full, 2)).toBeNull()
    expect(warn).toHaveBeenCalledWith('Failed to keep the broken save:', expect.any(Error))
  })

  it('JSON cassé ou valeur non objet : renvoie null sans planter', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(readProfileSave(createMemoryStorage({ heroSkills_v23_p1: '{oups' }), 1)).toBeNull()
    expect(readProfileSave(createMemoryStorage({ heroSkills_v23_p1: '42' }), 1)).toBeNull()
  })
})

describe('writeProfileSave', () => {
  it('écrit la version courante sous la même clé, relisible telle quelle', () => {
    const storage = createMemoryStorage()
    writeProfileSave(storage, 3, { skills: { math: { level: 2 } }, theme: 'ocean', stats: {} })
    expect(JSON.parse(storage.get('heroSkills_v23_p3')).version).toBe(SAVE_VERSION)
    expect(readProfileSave(storage, 3)).toEqual({
      version: SAVE_VERSION,
      skills: { math: { level: 2 } },
      theme: 'ocean',
      stats: {},
    })
  })
})

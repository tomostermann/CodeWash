// Lecture et écriture de la sauvegarde d'un profil (DEBT-P-12). Le format ne change pas :
// ces tests vérifient surtout que les anciennes sauvegardes se lisent toujours.
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SAVE_VERSION,
  readProfileSave,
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

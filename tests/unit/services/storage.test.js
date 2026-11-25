// Tests unitaires de l'adapter stockage (src/services/storage.js) et des noms de clés
// (src/services/config.js).
import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS, isDev } from '../../../src/services/config.js'
import { createMemoryStorage, createStorage } from '../../../src/services/storage.js'

describe('createStorage (localStorage par défaut)', () => {
  beforeEach(() => localStorage.clear())

  it('get / set / remove passent par localStorage', () => {
    const storage = createStorage()
    expect(storage.get('k')).toBeNull()
    storage.set('k', 'v')
    expect(localStorage.getItem('k')).toBe('v')
    expect(storage.get('k')).toBe('v')
    storage.remove('k')
    expect(localStorage.getItem('k')).toBeNull()
  })

  it('cherche localStorage à chaque appel : un remplacement après création est vu', () => {
    const storage = createStorage()
    const fake = { getItem: () => 'remplacé', setItem: () => {}, removeItem: () => {} }
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true })
    try {
      expect(storage.get('k')).toBe('remplacé')
    } finally {
      Object.defineProperty(globalThis, 'localStorage', original)
    }
  })

  it('convertit les valeurs en chaîne, comme localStorage (le profil courant est un nombre)', () => {
    const storage = createStorage()
    storage.set('currentProfile_v1', 2)
    expect(storage.get('currentProfile_v1')).toBe('2')
  })
})

describe('createMemoryStorage', () => {
  it('part des clés données, n’écrit jamais dans localStorage', () => {
    localStorage.clear()
    const storage = createMemoryStorage({ a: '1' })
    storage.set('b', true)
    expect(storage.dump()).toEqual({ a: '1', b: 'true' })
    expect(localStorage).toHaveLength(0)
  })

  it('remove efface la clé ; effacer une clé absente ne fait rien', () => {
    const storage = createMemoryStorage({ a: '1' })
    storage.remove('a')
    storage.remove('absente')
    expect(storage.get('a')).toBeNull()
    expect(storage.dump()).toEqual({})
  })

  it('vide par défaut', () => {
    expect(createMemoryStorage().dump()).toEqual({})
  })
})

describe('STORAGE_KEYS', () => {
  // Changer un nom de clé efface toutes les sauvegardes existantes : ces valeurs sont figées.
  it('garde les noms de clés des sauvegardes existantes', () => {
    expect(STORAGE_KEYS.skills(2)).toBe('heroSkills_v23_p2')
    expect(STORAGE_KEYS.LEGACY_SKILLS).toBe('heroSkills_v23')
    expect(STORAGE_KEYS.CURRENT_PROFILE).toBe('currentProfile_v1')
    expect(STORAGE_KEYS.PROFILE_NAMES).toBe('heroProfileNames_v1')
    expect(STORAGE_KEYS.PARENT_STATUS).toBe('heroParentStatus_v1')
    expect(STORAGE_KEYS.borderEffect(3)).toBe('borderEffect_p3')
    expect(STORAGE_KEYS.borderColor(1)).toBe('borderColor_p1')
    expect(STORAGE_KEYS.LANGUAGE).toBe('language_v1')
    expect(STORAGE_KEYS.PHANTOM_LAST_SPAWN).toBe('phantomEvent_lastSpawn_v1')
  })

  it('est gelé', () => {
    expect(Object.isFrozen(STORAGE_KEYS)).toBe(true)
  })
})

describe('isDev', () => {
  it('suit le mode de Vite (true sous Vitest)', () => {
    expect(isDev).toBe(Boolean(import.meta.env.DEV))
  })
})

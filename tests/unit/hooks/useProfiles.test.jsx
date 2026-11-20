// Le hook des profils (DEBT-P-11), testé seul avec un stockage en mémoire injecté par
// ServicesProvider : pas de localStorage, pas de <App /> à rendre.
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PARENT_STATUS,
  DEFAULT_PROFILE_NAMES,
  useProfiles,
} from '../../../src/hooks/useProfiles.js'
import ServicesProvider from '../../../src/services/ServicesProvider.jsx'
import { createMemoryStorage } from '../../../src/services/storage.js'

const setup = (entries = {}) => {
  const storage = createMemoryStorage(entries)
  const wrapper = ({ children }) => (
    <ServicesProvider services={{ storage }}>{children}</ServicesProvider>
  )
  const { result } = renderHook(() => useProfiles(), { wrapper })
  return { storage, result }
}

describe('useProfiles : premier lancement', () => {
  it('ouvre le profil 1 avec les noms et statuts par défaut, et les écrit', () => {
    const { storage, result } = setup()
    expect(result.current.currentProfile).toBe(1)
    expect(result.current.profileNames).toEqual(DEFAULT_PROFILE_NAMES)
    expect(result.current.parentStatus).toEqual(DEFAULT_PARENT_STATUS)
    expect(storage.get('currentProfile_v1')).toBe('1')
    expect(JSON.parse(storage.get('heroProfileNames_v1'))).toEqual(DEFAULT_PROFILE_NAMES)
  })
})

describe('useProfiles : sauvegarde existante', () => {
  it('relit le profil courant, les noms et le contrôle parental', () => {
    const { result } = setup({
      currentProfile_v1: '3',
      heroProfileNames_v1: JSON.stringify({ 1: 'Lina', 2: 'Player 2', 3: 'Noé' }),
      heroParentStatus_v1: JSON.stringify({ 1: true, 2: false, 3: false }),
    })
    expect(result.current.currentProfile).toBe(3)
    expect(result.current.profileNames[3]).toBe('Noé')
    expect(result.current.parentStatus[1]).toBe(true)
  })
})

describe('useProfiles : actions', () => {
  it('renommer ne touche que le profil visé, et c’est sauvegardé', () => {
    const { storage, result } = setup()
    act(() => result.current.renameProfile(2, 'Sam'))
    expect(JSON.parse(storage.get('heroProfileNames_v1'))).toEqual({
      1: 'Player 1',
      2: 'Sam',
      3: 'Player 3',
    })
  })

  it('valider le contrôle parental ne touche que le profil visé', () => {
    const { storage, result } = setup()
    act(() => result.current.setParentVerified(3, true))
    expect(JSON.parse(storage.get('heroParentStatus_v1'))).toEqual({ 1: false, 2: false, 3: true })
  })

  it('changer de profil met à jour le profil courant sauvegardé', () => {
    const { storage, result } = setup()
    act(() => result.current.setCurrentProfile(2))
    expect(storage.get('currentProfile_v1')).toBe('2')
  })
})

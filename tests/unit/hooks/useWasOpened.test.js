import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useWasOpened } from '../../../src/hooks/useWasOpened.js'

const follow = (isOpen) =>
  renderHook(({ open }) => useWasOpened(open), { initialProps: { open: isOpen } })

describe('useWasOpened', () => {
  it('is false until the first opening, then true forever', () => {
    const { result, rerender } = follow(false)
    expect(result.current).toBe(false)
    rerender({ open: false })
    expect(result.current).toBe(false)
    rerender({ open: true })
    expect(result.current).toBe(true)
    rerender({ open: false })
    expect(result.current).toBe(true)
  })

  it('is true at once for a drawer that starts open', () => {
    expect(follow(true).result.current).toBe(true)
  })
})

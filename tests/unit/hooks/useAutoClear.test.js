import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAutoClear } from '../../../src/hooks/useAutoClear.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const show = (value) => {
  const clear = vi.fn()
  const hook = renderHook((props) => useAutoClear(props.value, clear, 4000), {
    initialProps: { value },
  })
  return { ...hook, clear }
}

describe('useAutoClear', () => {
  it('clears the value after the delay, not before', () => {
    const { clear } = show('loot')
    vi.advanceTimersByTime(3999)
    expect(clear).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(clear).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('a new value gets the whole delay', () => {
    const { clear, rerender } = show('first')
    vi.advanceTimersByTime(3000)
    rerender({ value: 'second' })
    vi.advanceTimersByTime(3999)
    expect(clear).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(clear).toHaveBeenCalledOnce()
  })

  it('a render with the same value does not start again', () => {
    const { clear, rerender } = show('loot')
    vi.advanceTimersByTime(3000)
    rerender({ value: 'loot' })
    vi.advanceTimersByTime(1000)
    expect(clear).toHaveBeenCalledOnce()
  })

  it('does nothing without a value', () => {
    show(null)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves no timer behind when the component goes away', () => {
    const { unmount, clear } = show('loot')
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(10000)
    expect(clear).not.toHaveBeenCalled()
  })
})

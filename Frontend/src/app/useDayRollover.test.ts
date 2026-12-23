import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDayRollover } from './useDayRollover'

describe('useDayRollover', () => {
  afterEach(() => { vi.useRealTimers() })

  it('callsBackWhenTheLocalDayChanges', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 23, 59, 30))
    const onChange = vi.fn()
    renderHook(() => useDayRollover(onChange))

    vi.advanceTimersByTime(20_000)
    expect(onChange).not.toHaveBeenCalled()
    vi.advanceTimersByTime(30_000)
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

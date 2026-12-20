import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calendarDate, useToday } from './today'

describe('calendarDate', () => {
  it('is the day on the device calendar, not the UTC day', () => {
    // 02:00 in Ashgabat (UTC+5) is still the day before in UTC.
    const lateNight = new Date(2026, 11, 21, 2, 0)
    expect(calendarDate(lateNight)).toBe('2026-12-21')
  })

  it('pads the month and the day', () => {
    expect(calendarDate(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
  })
})

describe('useToday', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 11, 20, 23, 59, 30) }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('moves to the new day when the app stays open past midnight', () => {
    const { result } = renderHook(() => useToday())
    expect(result.current).toBe('2026-12-20')
    act(() => {
      vi.advanceTimersByTime(2 * 60_000)
    })
    expect(result.current).toBe('2026-12-21')
  })

  it('moves to the new day at once when the app is shown again after sleeping', () => {
    const { result } = renderHook(() => useToday())
    // A sleeping page runs no timers: only the clock moves.
    vi.setSystemTime(new Date(2026, 11, 22, 8, 0))
    expect(result.current).toBe('2026-12-20')
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(result.current).toBe('2026-12-22')
  })

  it('stops watching the clock when the component goes away', () => {
    const { unmount } = renderHook(() => useToday())
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

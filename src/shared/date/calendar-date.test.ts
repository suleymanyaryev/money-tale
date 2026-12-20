import { describe, expect, it } from 'vitest'
import { calendarDate } from './calendar-date'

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

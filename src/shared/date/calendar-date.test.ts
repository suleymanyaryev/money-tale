import { describe, expect, it } from 'vitest'
import { calendarDate, dayText, readCalendarDate, whyNotDate } from './calendar-date'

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

describe('writing a day', () => {
  it('names the month and keeps the day whatever the time zone', () => {
    expect(dayText('2026-12-05')).toBe('5 Dec 2026')
    expect(dayText('2026-01-31')).toBe('31 Jan 2026')
  })
})

describe('reading a typed day', () => {
  it('is that day on the device calendar', () => {
    expect(readCalendarDate('2026-12-18')).toEqual(new Date(2026, 11, 18))
    expect(readCalendarDate('2028-02-29')).toEqual(new Date(2028, 1, 29))
  })

  it.each([
    '',
    '18',
    '18.12.2026',
    '2026-12-32',
    '2026-02-29',
    '2026-13-01',
    '2026-12-1',
    '26-12-18',
    '0026-12-18',
    '202-12-18',
    '20260-12-18',
    '202612-12-18',
    '2026-12-18 ',
  ])('refuses %j', (text) => {
    expect(readCalendarDate(text)).toBeUndefined()
    expect(whyNotDate(text)).toBe('Type a date, such as 2026-12-18.')
  })

  it('has nothing against a real day', () => {
    expect(whyNotDate('2026-12-18')).toBeUndefined()
  })
})

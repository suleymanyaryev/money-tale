import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  calendarDate,
  dayHeading,
  dayMonthText,
  dayText,
  fullDayText,
  monthName,
  monthYearText,
  readCalendarDate,
  shortDayText,
  shiftMonth,
  shortMonthName,
  shortMonthYearText,
  today,
  weekdayName,
  weekdayText,
  whyNotDate,
} from './calendar-date'

// The tests run in Ashgabat, where 02:00 is still the day before in UTC.
const lateNight = new Date('2026-12-21T02:00:00+05:00')

afterEach(() => {
  vi.useRealTimers()
})

describe('calendarDate', () => {
  it('is the day on the device calendar, not the UTC day', () => {
    expect(calendarDate(lateNight)).toBe('2026-12-21')
  })

  it('pads the month and the day', () => {
    expect(calendarDate(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
  })
})

describe('today', () => {
  it('is the day on the device calendar late at night, not the UTC day', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: lateNight })
    expect(today()).toBe('2026-12-21')
  })
})

describe('writing a day', () => {
  it('names the month and keeps the day whatever the time zone', () => {
    expect(dayText('2026-12-05')).toBe('5 Dec 2026')
    expect(dayText('2026-01-31')).toBe('31 Jan 2026')
  })

  it('has the weekday and the year in full details', () => {
    // Engines differ in the comma.
    expect(fullDayText('2026-12-20')).toMatch(/^Sun,? 20 Dec 2026$/)
  })

  it('has the weekday without the year on a button', () => {
    expect(weekdayText('2026-12-20')).toMatch(/^Sun,? 20 Dec$/)
  })

  it('is written out as a heading', () => {
    expect(dayHeading('2026-12-20')).toBe('Sunday 20 December')
  })

  it('leaves out the year', () => {
    expect(dayMonthText('2026-12-20')).toBe('20 Dec')
  })

  it('is only its weekday', () => {
    expect(weekdayName('2026-12-20')).toBe('Sunday')
  })
})

describe('writing the month of a day', () => {
  it('is in full, with and without the year', () => {
    expect(monthYearText('2026-12-20')).toBe('December 2026')
    expect(monthName('2026-10-01')).toBe('October')
  })

  it('is short, with and without the year', () => {
    expect(shortMonthYearText('2026-10-01')).toBe('Oct 2026')
    expect(shortMonthName('2026-10-01')).toBe('Oct')
  })
})

it.each([
  ['2026-12', -1, '2026-11'],
  ['2026-12', 1, '2027-01'],
  ['2027-01', -1, '2026-12'],
  ['2026-03', -4, '2025-11'],
])('steps %s by %i months to %s', (month, by, expected) => {
  expect(shiftMonth(month, by)).toBe(expected)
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
    expect(whyNotDate(text)).toBe('not a date, such as 2026-12-18')
  })

  it('has nothing against a real day', () => {
    expect(whyNotDate('2026-12-18')).toBeUndefined()
  })
})

it('writes a day with its year only when that is another year', () => {
  expect(shortDayText('2026-01-02', '2026-12-18')).toBe('2 Jan')
  expect(shortDayText('2025-12-31', '2026-01-01')).toBe('31 Dec 2025')
})

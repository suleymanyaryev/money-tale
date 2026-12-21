import { describe, expect, it } from 'vitest'
import { dayHeading, shiftDay } from './days'

describe('days', () => {
  it.each([
    ['2026-12-18', 1, '2026-12-19'],
    ['2026-12-18', -1, '2026-12-17'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2028-03-01', -1, '2028-02-29'],
  ])('moves %s by %i days to %s', (date, by, expected) => {
    expect(shiftDay(date, by)).toBe(expected)
  })

  it('writes a day as a heading', () => {
    expect(dayHeading('2026-12-18')).toBe('Friday 18 December')
  })
})

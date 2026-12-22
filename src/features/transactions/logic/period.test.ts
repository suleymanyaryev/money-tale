import { describe, expect, it } from 'vitest'
import { periodForReading } from './period'

describe('a period for reading', () => {
  it.each([
    ['2026-10', '2026-10', 'Oct 2026'],
    ['2026-06', '2026-11', 'Jun – Nov 2026'],
    ['2026-11', '2027-02', 'Nov 2026 – Feb 2027'],
  ])('writes %s to %s as %s', (periodStart, periodEnd, words) => {
    expect(periodForReading({ periodStart, periodEnd })).toBe(words)
  })

  it('is empty with no period', () => {
    expect(periodForReading({ periodStart: null, periodEnd: null })).toBe('')
  })
})

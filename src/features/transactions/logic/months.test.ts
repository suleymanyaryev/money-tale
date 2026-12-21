import { describe, expect, it } from 'vitest'
import { monthTabs, shiftMonth } from './months'

describe('months', () => {
  it('offers the month before last, last month and this month', () => {
    expect(monthTabs('2026-12-18')).toEqual([
      { month: '2026-10', title: 'October' },
      { month: '2026-11', title: 'Last month' },
      { month: '2026-12', title: 'This month' },
    ])
  })

  it('counts the tabs back across a year end', () => {
    expect(monthTabs('2027-01-05').map((tab) => tab.month)).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ])
  })

  it.each([
    ['2026-12', -1, '2026-11'],
    ['2026-12', 1, '2027-01'],
    ['2027-01', -1, '2026-12'],
    ['2026-03', -4, '2025-11'],
  ])('steps %s by %i months to %s', (month, by, expected) => {
    expect(shiftMonth(month, by)).toBe(expected)
  })
})

import { describe, expect, it } from 'vitest'
import { monthTabs } from './months'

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
})

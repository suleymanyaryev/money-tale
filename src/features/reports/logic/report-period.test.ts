import { describe, expect, it } from 'vitest'
import { chartedMonths, type ReportPeriod } from './report-period'

const today = '2026-12-18'

describe('the charted months', () => {
  const dates = { today, firstDate: '2024-11-20' }
  const monthsOf = (period: ReportPeriod, extra: Partial<typeof dates> = {}) =>
    chartedMonths(period, { ...dates, ...extra })

  it('are the twelve up to the shown one', () => {
    const months = monthsOf({ span: 'month', month: '2026-11' })
    expect(months).toHaveLength(12)
    expect([months[0], months[11]]).toEqual(['2025-12', '2026-11'])
  })

  it('stop at the current month where the shown one has not begun', () => {
    expect(monthsOf({ span: 'month', month: '2027-02' }).at(-1)).toBe('2026-12')
  })

  it('are those of the shown year, up to today in the current one', () => {
    const months = monthsOf({ span: 'year', year: 2025 })
    expect(months).toHaveLength(12)
    expect([months[0], months[11]]).toEqual(['2025-01', '2025-12'])
    const soFar = monthsOf({ span: 'year', year: 2026 }, { today: '2026-02-03' })
    expect(soFar).toEqual(['2026-01', '2026-02'])
    expect(monthsOf({ span: 'year', year: 2027 }, { today: '2026-02-03' })).toEqual(soFar)
  })

  it('of all time are every month since the first transaction', () => {
    const months = monthsOf({ span: 'all' })
    expect(months).toHaveLength(26)
    expect([months[0], months[25]]).toEqual(['2024-11', '2026-12'])
  })

  it.each([undefined, '2027-03-01'])(
    'of all time are today alone with the first transaction on %s',
    (firstDate) => {
      expect(chartedMonths({ span: 'all' }, { today, firstDate })).toEqual(['2026-12'])
    },
  )
})

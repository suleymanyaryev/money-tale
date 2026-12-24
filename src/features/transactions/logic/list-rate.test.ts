import { describe, expect, it } from 'vitest'
import { listRate, type RateList } from './list-rate'

const rates: RateList = {
  main: 'TMT',
  entries: [
    { currency: 'EUR', rate: 22, startDate: '2026-12-01' },
    { currency: 'USD', rate: 19.2, startDate: '2026-12-01' },
    { currency: 'USD', rate: 20, startDate: '2026-12-20' },
  ],
}

describe('the rate of the list', () => {
  it.each([
    ['USD', '2026-12-19', 19.2],
    ['USD', '2026-12-20', 20],
    ['EUR', '2026-12-31', 22],
    ['TMT', '2026-01-01', 1],
    ['USD', '2026-11-30', undefined],
  ] as const)('of %s on %s is %s', (currency, date, rate) => {
    expect(listRate(rates, currency, date)).toBe(rate)
  })
})

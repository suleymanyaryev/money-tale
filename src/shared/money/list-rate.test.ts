import { describe, expect, it } from 'vitest'
import { listRate, type RateList } from './list-rate'

const rates: RateList = {
  main: 'TMT',
  entries: [
    { currency: 'EUR', rate: 22, startDate: '2026-12-01' },
    { currency: 'GBP', rate: 25, startDate: '2027-03-01' },
    { currency: 'USD', rate: 19.2, startDate: '2026-06-01' },
    { currency: 'USD', rate: 19.5, startDate: '2026-12-01' },
    { currency: 'USD', rate: 20, startDate: '2026-12-20' },
  ],
}

describe('the rate of the list', () => {
  it.each([
    ['of the main currency', 'TMT', '2026-01-01', 1],
    ['the day before the first rate starts', 'USD', '2026-05-31', undefined],
    ['the day the first rate starts', 'USD', '2026-06-01', 19.2],
    ['the day before the next of several starts', 'USD', '2026-11-30', 19.2],
    ['the day the next starts', 'USD', '2026-12-01', 19.5],
    ['between two starts', 'USD', '2026-12-19', 19.5],
    ['after the last of them', 'USD', '2030-01-01', 20],
    ['beside the rates of another currency', 'EUR', '2026-12-31', 22],
    ['when the only rate starts later', 'GBP', '2027-02-28', undefined],
    ['of a currency the list does not have', 'RUB', '2026-12-31', undefined],
  ] as const)('%s: %s on %s is %s', (_, currency, date, rate) => {
    expect(listRate(rates, currency, date)).toBe(rate)
  })
})

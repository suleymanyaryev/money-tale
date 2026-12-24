import { describe, expect, it } from 'vitest'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { RateList } from '@/shared/money/list-rate'
import { walletsTotal } from './wallet-total'

const wallet = (currency: CurrencyCode, balance: number, archived = 0) => ({
  currency,
  balance,
  archived,
})
const today = '2026-12-18'
const listOf = (...rates: [CurrencyCode, number][]): RateList => ({
  main: 'TMT',
  entries: rates.map(([currency, rate]) => ({ currency, rate, startDate: '2026-01-01' })),
})
const rates = listOf(['USD', 19.5], ['EUR', 21.2])

describe('walletsTotal', () => {
  it('is zero with no wallets', () => {
    expect(walletsTotal([], listOf(), today)).toEqual({ total: 0, values: [], missing: [] })
  })

  it('adds the wallets in the main currency, negative ones too', () => {
    const result = walletsTotal([wallet('TMT', 1000), wallet('TMT', -2500)], listOf(), today)
    expect(result.total).toBe(-1500)
    expect(result.values).toEqual([{ value: 1000 }, { value: -2500 }])
    expect(result.missing).toEqual([])
  })

  it('converts another currency at its rate and counts the converted value', () => {
    const result = walletsTotal([wallet('TMT', 1000), wallet('USD', 312_400)], rates, today)
    expect(result.values).toEqual([{ value: 1000 }, { value: 6_091_800, rate: 19.5 }])
    expect(result.total).toBe(6_092_800)
  })

  it('sums several currencies, and the total is the sum of the values shown', () => {
    const wallets = [wallet('USD', 101), wallet('EUR', 101), wallet('USD', 101), wallet('TMT', 5)]
    const result = walletsTotal(wallets, rates, today)
    expect(result.values.map(({ value }) => value)).toEqual([1970, 2141, 1970, 5])
    expect(result.total).toBe(1970 + 2141 + 1970 + 5)
  })

  it('rounds each wallet before adding, not the sum', () => {
    // Each 1.5 shows as 2, so the total is 4. Rounding the sum of 3 would give 3.
    const result = walletsTotal([wallet('USD', 3), wallet('USD', 3)], listOf(['USD', 0.5]), today)
    expect(result.values).toEqual([
      { value: 2, rate: 0.5 },
      { value: 2, rate: 0.5 },
    ])
    expect(result.total).toBe(4)
  })

  it('converts negative balances with the same rounding as positive ones', () => {
    const result = walletsTotal([wallet('USD', -100)], listOf(['USD', 1.005]), today)
    expect(result.values).toEqual([{ value: -101, rate: 1.005 }])
    expect(result.total).toBe(-101)
  })

  it('leaves out a currency with no rate, naming each once in order of appearance', () => {
    const wallets = [wallet('GBP', 500), wallet('TMT', 1000), wallet('RUB', 1), wallet('GBP', 9)]
    const result = walletsTotal(wallets, rates, today)
    expect(result.total).toBe(1000)
    expect(result.missing).toEqual(['GBP', 'RUB'])
    expect(result.values).toEqual([{}, { value: 1000 }, {}, {}])
  })

  it('does not count archived wallets, nor name their currency as missing', () => {
    const wallets = [wallet('TMT', 1000), wallet('TMT', 400, 1), wallet('GBP', 7, 1)]
    const result = walletsTotal(wallets, rates, today)
    expect(result.total).toBe(1000)
    expect(result.missing).toEqual([])
  })
})

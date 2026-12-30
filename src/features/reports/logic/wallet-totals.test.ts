import { describe, expect, it } from 'vitest'
import type { RateList } from '@/shared/money/list-rate'
import { walletTotalsOf, type WalletBalance } from './wallet-totals'

const today = '2026-12-18'
const threeMonths = { months: ['2026-10', '2026-11', '2026-12'], today }
const balance = (
  walletId: string,
  month: string | null,
  amount: number,
  extra: Partial<WalletBalance> = {},
): WalletBalance => ({
  walletId,
  currency: 'TMT',
  openingBalance: 0,
  month,
  balance: amount,
  ...extra,
})
const noRates: RateList = { main: 'TMT', entries: [] }
const dollarsFrom = (...rates: [startDate: string, rate: number][]): RateList => ({
  main: 'TMT',
  entries: rates.map(([startDate, rate]) => ({ currency: 'USD', rate, startDate })),
})
const usd = { currency: 'USD' } as const
const amounts = (...args: Parameters<typeof walletTotalsOf>) =>
  walletTotalsOf(...args).points.map(({ amount }) => amount)

describe('the total at a month end', () => {
  it('adds the wallets, and one with nothing in a month keeps what it had', () => {
    const rows = [
      balance('cash', '2026-10', 1000),
      balance('cash', '2026-12', 1500),
      balance('card', '2026-11', -200),
    ]
    expect(amounts(rows, noRates, threeMonths)).toEqual([1000, 800, 1300])
  })

  it('is the opening balances before the first transaction', () => {
    const rows = [
      balance('cash', '2026-12', 700, { openingBalance: 500 }),
      balance('untouched', null, 40, { openingBalance: 40 }),
    ]
    expect(amounts(rows, noRates, threeMonths)).toEqual([540, 540, 740])
  })

  it('has what an older month left, also when that month is not charted', () => {
    expect(amounts([balance('cash', '2024-03', 900)], noRates, threeMonths)).toEqual([
      900, 900, 900,
    ])
  })

  it('has everything today, as the Wallets page does, also what is dated later', () => {
    const rows = [balance('cash', '2026-11', 100), balance('cash', '2027-02', 60)]
    expect(amounts(rows, noRates, threeMonths)).toEqual([0, 100, 60])
  })

  it('is converted with the rate valid on that day', () => {
    // The rate of 20 starts on the last day of November, and the one of 21 only after today.
    const rates = dollarsFrom(['2026-01-01', 19.5], ['2026-11-30', 20], ['2026-12-19', 21])
    const rows = [balance('cash', '2026-10', 5), balance('dollars', '2026-10', 100, usd)]
    expect(amounts(rows, rates, threeMonths)).toEqual([1955, 2005, 2005])
  })

  it('rounds each wallet before adding, as the Wallets page does', () => {
    const rows = [balance('a', '2026-10', 3, usd), balance('b', '2026-10', 3, usd)]
    expect(amounts(rows, dollarsFrom(['2026-01-01', 0.5]), threeMonths)).toEqual([4, 4, 4])
  })
})

describe('a currency with no rate', () => {
  it('is left out, and named with the last month that misses it', () => {
    const rows = [
      balance('cash', '2026-10', 5),
      balance('dollars', '2026-10', 100, usd),
      balance('pounds', '2026-11', 100, { currency: 'GBP' }),
    ]
    const totals = walletTotalsOf(rows, dollarsFrom(['2026-12-01', 20]), threeMonths)
    expect(totals.points.map(({ amount }) => amount)).toEqual([5, 5, 2005])
    expect(totals.missing).toEqual([
      { currency: 'USD', month: '2026-11' },
      { currency: 'GBP', month: '2026-12' },
    ])
  })

  it('is not named for a month in which its wallets held nothing', () => {
    const rows = [balance('dollars', '2026-10', 0, usd), balance('dollars', '2026-12', 100, usd)]
    expect(walletTotalsOf(rows, dollarsFrom(['2026-12-01', 20]), threeMonths).missing).toEqual([])
  })
})

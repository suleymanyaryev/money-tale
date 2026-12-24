import { describe, expect, it } from 'vitest'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { RateList } from '@/shared/money/list-rate'
import { debtTotals } from './debt-totals'

const balance = (debt: number, currency: CurrencyCode = 'TMT') => ({ currency, debt })
const today = '2026-12-18'
const usdAt = (rate: number): RateList => ({
  main: 'TMT',
  entries: [{ currency: 'USD', rate, startDate: '2026-01-01' }],
})
const usd = usdAt(19.5)
const none: RateList = { main: 'TMT', entries: [] }

describe('debtTotals', () => {
  it('is zero both ways with no balance', () => {
    expect(debtTotals([], none, today)).toEqual({ owedToYou: 0, owedByYou: 0, missing: [] })
  })

  it('adds each direction on its own, both without a sign', () => {
    const balances = [balance(30_000), balance(-4000), balance(500), balance(-1000)]
    expect(debtTotals(balances, none, today)).toEqual({
      owedToYou: 30_500,
      owedByYou: 5000,
      missing: [],
    })
  })

  it('converts the other currencies with their rates', () => {
    const balances = [balance(5000), balance(-2000, 'USD'), balance(-10_000, 'USD')]
    expect(debtTotals(balances, usd, today)).toEqual({
      owedToYou: 5000,
      owedByYou: 234_000,
      missing: [],
    })
  })

  it('rounds each balance before adding, not the sum', () => {
    // Each 1.5 rounds to 2, so two of them make 4. Rounding the sum would give 3.
    const balances = [balance(3, 'USD'), balance(3, 'USD'), balance(-3, 'USD'), balance(-3, 'USD')]
    expect(debtTotals(balances, usdAt(0.5), today)).toMatchObject({
      owedToYou: 4,
      owedByYou: 4,
    })
  })

  it('leaves out a currency with no rate and names it once', () => {
    const balances = [balance(100, 'EUR'), balance(700), balance(-100, 'EUR')]
    expect(debtTotals(balances, usd, today)).toEqual({
      owedToYou: 700,
      owedByYou: 0,
      missing: ['EUR'],
    })
  })
})

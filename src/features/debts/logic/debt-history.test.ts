import { describe, expect, it } from 'vitest'
import type { CurrencyCode } from '@/shared/money/currencies'
import { balanceWords } from './balance-words'
import { debtHistory } from './debt-history'

const read = (...lines: [amount: number, currency?: CurrencyCode][]) =>
  debtHistory(
    lines.map(([amount, currency = 'TMT'], index) => ({
      id: String(index),
      date: '2026-12-01',
      amount,
      currency,
      note: '',
    })),
  ).map(({ words, after, currency }) => [words, balanceWords({ currency, debt: after })])

// Every line has the same date, so the order is the one they were entered in.
describe('the words and the running balance of the debt transactions', () => {
  it('has nothing for a person with none', () => {
    expect(debtHistory([])).toEqual([])
  })

  it('says lent and got back while the person owes, newest first', () => {
    expect(read([-50_000], [-10_000], [20_000], [40_000])).toEqual([
      ['got back 400.00 TMT', 'nothing owed'],
      ['got back 200.00 TMT', 'owes you 400.00 TMT'],
      ['lent 100.00 TMT', 'owes you 600.00 TMT'],
      ['lent 500.00 TMT', 'owes you 500.00 TMT'],
    ])
  })

  it('says borrowed and paid back while the user owes', () => {
    expect(read([50_000], [10_000], [-20_000], [-40_000])).toEqual([
      ['paid back 400.00 TMT', 'nothing owed'],
      ['paid back 200.00 TMT', 'you owe 400.00 TMT'],
      ['borrowed 100.00 TMT', 'you owe 600.00 TMT'],
      ['borrowed 500.00 TMT', 'you owe 500.00 TMT'],
    ])
  })

  it('says both parts of a line that crosses zero', () => {
    expect(read([-30_000], [50_000], [-25_000])).toEqual([
      ['paid back 200.00 TMT, lent 50.00 TMT', 'owes you 50.00 TMT'],
      ['got back 300.00 TMT, borrowed 200.00 TMT', 'you owe 200.00 TMT'],
      ['lent 300.00 TMT', 'owes you 300.00 TMT'],
    ])
  })

  it('keeps a balance for each currency', () => {
    expect(read([-50_000], [2000, 'USD'], [20_000])).toEqual([
      ['got back 200.00 TMT', 'owes you 300.00 TMT'],
      ['borrowed 20.00 USD', 'you owe 20.00 USD'],
      ['lent 500.00 TMT', 'owes you 500.00 TMT'],
    ])
  })
})

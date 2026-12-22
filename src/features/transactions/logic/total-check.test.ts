import { describe, expect, it } from 'vitest'
import { totalCheck } from './total-check'

const wallets = [
  { id: 'cash', currency: 'TMT' as const },
  { id: 'card', currency: 'TMT' as const },
  { id: 'dollars', currency: 'USD' as const },
  { id: 'euros', currency: 'EUR' as const },
]
const line = (amount: number, walletId = 'cash') => ({ amount, walletId })
const check = (lines: ReturnType<typeof line>[], printedTotal: number | null) =>
  totalCheck(lines, { walletId: 'cash', printedTotal }, wallets)

describe('the total check', () => {
  it('counts the lines and adds up what was paid, a money-in line with its sign', () => {
    expect(check([line(-3000), line(-2500, 'card'), line(500)], null)).toMatchObject({
      count: 3,
      paid: 5000,
      leftOut: [],
    })
  })

  it('takes a refund off the sum', () => {
    expect(check([line(-3000), line(1200)], 1800).verdict).toEqual({ kind: 'matches' })
  })

  it('has no verdict without a printed total', () => {
    expect(check([line(-3000)], null).verdict).toEqual({ kind: 'no printed total' })
    expect(check([], null)).toMatchObject({ count: 0, paid: 0 })
  })

  it('says whether the sums match, or how much is missing or too much', () => {
    expect(check([line(-3000), line(-2500)], 5500).verdict).toEqual({ kind: 'matches' })
    expect(check([line(-3000)], 5500).verdict).toEqual({ kind: 'missing', amount: 2500 })
    expect(check([line(-3000), line(-3000)], 5500).verdict).toEqual({
      kind: 'too much',
      amount: 500,
    })
    expect(check([], 5500).verdict).toEqual({ kind: 'missing', amount: 5500 })
  })

  it('leaves lines in another currency out of the sum and names them', () => {
    const lines = [line(-3000), line(-100, 'dollars'), line(-900, 'euros'), line(-200, 'dollars')]
    expect(check(lines, 3000)).toEqual({
      count: 4,
      paid: 3000,
      leftOut: [
        { currency: 'USD', count: 2 },
        { currency: 'EUR', count: 1 },
      ],
      verdict: { kind: 'matches' },
    })
  })
})

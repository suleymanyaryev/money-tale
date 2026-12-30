import { describe, expect, it } from 'vitest'
import type { Reading } from '@/shared/receipt-reading/reading'
import { doubtsLeft, linesOfProposal, proposalWarnings } from './proposal-warnings'

const reading = (extra: Partial<Reading> = {}): Reading => ({
  shop: null,
  date: null,
  total: null,
  lines: [],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
  ...extra,
})

describe('the foot of a proposal', () => {
  it('has the discount and the unplaced lines word for word', () => {
    expect(
      proposalWarnings(
        reading({ receipt_discount: '-5,00', unplaced: ['KDV 15%   23,33', 'Bonus: 12 bal'] }),
      ),
    ).toMatchObject({ discount: '-5,00', unplaced: ['KDV 15%   23,33', 'Bonus: 12 bal'] })
  })

  it('has a discount in percent', () => {
    expect(proposalWarnings(reading({ receipt_discount: '10%' })).discount).toBe('10%')
  })

  it.each([null, '', ' ', '0,00'])('has no discount when %j was read', (receipt_discount) => {
    expect(proposalWarnings(reading({ receipt_discount })).discount).toBeUndefined()
  })

  it('leaves out an empty line', () => {
    expect(proposalWarnings(reading({ unplaced: ['', ' ', 'Bonus'] })).unplaced).toEqual(['Bonus'])
  })
})

describe('the doubts of the reader about the header', () => {
  const { doubts } = proposalWarnings(reading({ unsure: ['total', 'shop', 'date', 'cashier'] }))

  it('are those of a field that the header has', () => {
    expect(doubts).toEqual(['shop name', 'date', 'printed total'])
  })

  it('go with an edit of their field, also when it was emptied', () => {
    expect(doubtsLeft(doubts, { shopId: null })).toEqual(['date', 'printed total'])
    expect(doubtsLeft(doubts, { date: '2026-12-15' })).toEqual(['shop name', 'printed total'])
    expect(doubtsLeft(doubts, { printedTotal: null })).toEqual(['shop name', 'date'])
    expect(doubtsLeft(doubts, { note: 'guests' })).toEqual(doubts)
  })
})

describe('the lines of a proposal for the total check', () => {
  const categories = [
    { id: 'food', kind: 'expense' as const },
    { id: 'pay', kind: 'income' as const },
  ]
  const lineOf = (row: Partial<Parameters<typeof linesOfProposal>[1][number]>) =>
    linesOfProposal(
      { walletId: 'cash' },
      [{ amount: 1200, categoryId: 'food', ...row }],
      categories,
    )

  it.each([
    ['money out', {}, -1200],
    ['money out with no category', { categoryId: null }, -1200],
    ['money in with an income category', { categoryId: 'pay' }, 1200],
    ['money in as a refund', { refund: true }, 1200],
    ['nothing with no amount', { amount: null }, 0],
  ])('count a row as %s', (_, row, amount) => {
    expect(lineOf(row)).toEqual([{ walletId: 'cash', amount }])
  })

  it('have the wallet of their row when it has its own', () => {
    expect(lineOf({ walletId: 'usd' })).toEqual([{ walletId: 'usd', amount: -1200 }])
  })
})

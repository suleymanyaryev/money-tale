import { describe, expect, it } from 'vitest'
import type { ListedTransaction } from './day-cards'
import { dayEntries, listStops } from './day-entries'

const row = (id: string, extra: Partial<ListedTransaction> = {}): ListedTransaction => ({
  id,
  date: '2026-12-18',
  walletId: 'cash',
  amount: -100,
  rate: 1,
  categoryId: null,
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
  toFinish: 0,
  priceBeforeDiscount: null,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  createdAt: id,
  receiptId: null,
  position: null,
  ...extra,
})
const line = (id: string, receiptId: string, position: number, extra = {}) =>
  row(id, { receiptId, position, shopId: 'ak-gaya', ...extra })

const rows = [
  row('taxi'),
  line('milk', 'r1', 2),
  row('bread'),
  line('tea', 'r1', 1),
  line('soap', 'r2', 1),
]
const all = { inMain: true, openId: undefined, unfolded: {} }

const states = (folding: object) =>
  dayEntries(rows, { ...all, ...folding }).flatMap((entry) =>
    entry.kind === 'receipt' ? [[entry.open, entry.unfolded]] : [],
  )

describe('the rows of a day card', () => {
  it('has a receipt once, at its earliest line, with its lines by position', () => {
    const entries = dayEntries(rows, all)
    expect(
      entries.map((entry) =>
        entry.kind === 'receipt' ? [entry.id, entry.lines.map(({ id }) => id)] : entry.row.id,
      ),
    ).toEqual(['taxi', ['r1', ['tea', 'milk']], 'bread', ['r2', ['soap']]])
    expect(entries[1]).toMatchObject({ shopId: 'ak-gaya' })
  })

  it('adds a receipt up in the currency of the day’s total', () => {
    const dollars = [line('a', 'r1', 1, { amount: -200, rate: 19.5 }), line('b', 'r1', 2)]
    expect(dayEntries(dollars, all)).toMatchObject([{ total: -4000 }])
    expect(dayEntries(dollars, { ...all, inMain: false })).toMatchObject([{ total: -300 }])
  })

  it('unfolds the open receipt and folds the others, unless the user chose', () => {
    expect(states({})).toEqual([
      [false, false],
      [false, false],
    ])
    expect(states({ openId: 'r1' })).toEqual([
      [true, true],
      [false, false],
    ])
    expect(states({ openId: 'r1', unfolded: { r1: false, r2: true } })).toEqual([
      [true, false],
      [false, true],
    ])
  })

  it('stops the keyboard on a receipt and on the lines that show', () => {
    expect(listStops(dayEntries(rows, { ...all, openId: 'r1' }))).toEqual([
      'transaction-taxi',
      'receipt-row-r1',
      'transaction-tea',
      'transaction-milk',
      'transaction-bread',
      'receipt-row-r2',
    ])
  })
})

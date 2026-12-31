import { describe, expect, it } from 'vitest'
import type { MonthTransaction } from './day-cards'
import { dayEntries, listedId, listStops } from './day-entries'

const row = (id: string, extra: Partial<MonthTransaction> = {}): MonthTransaction => ({
  id,
  date: '2026-12-18',
  walletId: 'cash',
  amount: -100,
  rate: 1,
  rateTyped: 0,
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
  transferId: null,
  otherId: null,
  otherWalletId: null,
  otherAmount: null,
  ...extra,
})
const line = (id: string, receiptId: string, position: number, extra = {}) =>
  row(id, { receiptId, position, shopId: 'ak-gaya', ...extra })

// As the list has them: the row entered last is first.
const rows = [
  row('taxi'),
  line('milk', 'r1', 2),
  row('bread'),
  line('tea', 'r1', 1),
  line('soap', 'r2', 1),
]
const all = { inMain: true, openId: undefined, unfolded: {}, startUnfolded: false }

const states = (folding: object) =>
  dayEntries(rows, { ...all, ...folding }).flatMap((entry) =>
    entry.kind === 'receipt' ? [[entry.open, entry.unfolded]] : [],
  )

describe('the rows of a day card', () => {
  it('has a receipt once, at the line entered last, with its lines by position', () => {
    const entries = dayEntries(rows, all)
    expect(
      entries.map((entry) =>
        entry.kind === 'receipt'
          ? [entry.id, entry.lines.map(({ id }) => id)]
          : entry.kind === 'transaction' && entry.row.id,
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

  it('starts every receipt unfolded in a search, unless the user folded it', () => {
    expect(states({ startUnfolded: true, unfolded: { r2: false } })).toEqual([
      [false, true],
      [false, false],
    ])
  })

  it('has a transfer once, where its later half is, shown as the half entered first', () => {
    const half = (id: string, extra: Partial<MonthTransaction>) =>
      row(id, { transferId: 't1', categoryId: 'transfer', ...extra })
    const out = half('out', { otherWalletId: 'home', amount: -520, otherAmount: 520 })
    const into = half('into', {
      walletId: 'home',
      otherWalletId: 'cash',
      amount: 520,
      otherAmount: -520,
    })

    const entries = dayEntries([into, row('bread'), out, row('taxi')], all)
    expect(entries).toEqual([
      { kind: 'transfer', half: out },
      { kind: 'transaction', row: row('bread') },
      { kind: 'transaction', row: row('taxi') },
    ])
    expect(listStops(entries)).toEqual(['transaction-out', 'transaction-bread', 'transaction-taxi'])
    expect(dayEntries([into], { ...all, inMain: false })).toEqual([
      { kind: 'transfer', half: into },
    ])
  })

  it('has the fee of a transfer on its entry, beside the half that is listed', () => {
    const transfer = { transferId: 't1' }
    const out = row('out', { ...transfer, categoryId: 'transfer', otherWalletId: 'home' })
    const into = row('into', { ...transfer, categoryId: 'transfer', walletId: 'home', amount: 100 })
    const fee = row('fee', { ...transfer, categoryId: 'commission', amount: -5 })

    const entries = dayEntries([row('taxi'), fee, into, out], all)
    expect(entries).toEqual([
      { kind: 'transaction', row: row('taxi') },
      { kind: 'transfer', half: out, fee },
    ])
    expect(listStops(entries)).toEqual(['transaction-taxi', 'transaction-out'])
    expect(dayEntries([fee, out], { ...all, inMain: false })).toEqual([
      { kind: 'transfer', half: out, fee },
    ])
  })

  it('has a transfer where its fee is, when the fee was entered later', () => {
    const transfer = { transferId: 't1' }
    const out = row('out', { ...transfer, categoryId: 'transfer' })
    const into = row('into', { ...transfer, categoryId: 'transfer', walletId: 'home' })
    const fee = row('fee', { ...transfer, categoryId: 'commission' })
    expect(dayEntries([fee, row('coffee'), into, out], all)).toEqual([
      { kind: 'transfer', half: out, fee },
      { kind: 'transaction', row: row('coffee') },
    ])
  })

  it('lists a transfer’s other half and its fee under the id of its row', () => {
    const transfer = { transferId: 't1' }
    const out = row('out', { ...transfer, categoryId: 'transfer', otherId: 'into' })
    const fee = row('fee', { ...transfer, categoryId: 'commission' })
    const together = dayEntries([row('taxi'), fee, out], all)
    expect(['taxi', 'out', 'into', 'fee', 'gone'].map((id) => listedId(together, id))).toEqual([
      'taxi',
      'out',
      'out',
      'out',
      'gone',
    ])
    expect(listedId(dayEntries([fee], all), 'fee')).toBe('fee')
  })

  it('has a fee without its transfer, as a search finds it, as a row of its own', () => {
    const fee = row('fee', { transferId: 'x', categoryId: 'commission', amount: -5 })
    expect(dayEntries([fee], all)).toEqual([{ kind: 'transaction', row: fee }])
  })

  it('has an exchange with a fee as one entry', () => {
    const half = { transferId: 't1', categoryId: 'transfer' }
    const out = row('out', {
      ...half,
      walletId: 'dollars',
      amount: -10_000,
      otherWalletId: 'cash',
      otherAmount: 195_000,
    })
    const into = row('into', {
      ...half,
      amount: 195_000,
      otherWalletId: 'dollars',
      otherAmount: -10_000,
    })
    const fee = row('fee', {
      transferId: 't1',
      categoryId: 'commission',
      walletId: 'dollars',
      amount: -500,
    })

    const entries = dayEntries([fee, into, out], all)
    expect(entries).toEqual([{ kind: 'transfer', half: out, fee }])
    expect(listStops(entries)).toEqual(['transaction-out'])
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

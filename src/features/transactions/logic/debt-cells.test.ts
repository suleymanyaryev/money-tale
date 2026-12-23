import { describe, expect, it } from 'vitest'
import { cellText, readCell, shownColumns, type CellField } from './cell-value'
import { editableColumns } from './editable-columns'
import { savedRow, transferRow } from './grid-rows'
import { transferOf } from './transfer-details'
import { outHalf } from './transfer-fixture'

const lent = savedRow({
  ...outHalf,
  id: 'lent',
  transferId: null,
  categoryId: 'debt',
  amount: -50_000,
  personIds: ['ali'],
  tagIds: [],
  note: 'for the car',
})
const lists = {
  currency: 'TMT' as const,
  rates: { main: 'TMT' as const, entries: [] },
  today: '2026-12-21',
  batchDate: '2026-12-18',
  wallets: [{ id: 'cash', name: 'Cash', currency: 'TMT' as const }],
  tags: [{ id: 'gift', name: 'gift' }],
  items: [],
  products: [],
  categories: [{ id: 'debt', name: 'Debt' }],
  people: [
    { id: 'ali', name: 'Ali' },
    { id: 'my-wife', name: 'My wife' },
  ],
  events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
  shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
  units: [],
}
const folded = { ...lists, folded: true }
const read = (field: CellField, text: string, from = lists) => readCell(field, text, from, lent)

describe('the cells of a debt row', () => {
  it('are those a debt transaction has, and the keys pass over the others', () => {
    const walked = (isFolded: boolean) =>
      editableColumns(lent, shownColumns(isFolded)).map(({ field }) => field)
    expect(walked(false)).toEqual(['amount', 'wallet', 'people', 'tags', 'note', 'more'])
    expect(walked(true)).toEqual(['amount', 'wallet', 'people', 'tags', 'more'])
  })

  it('are all there on an ordinary row, and fewer on a transfer', () => {
    const columns = shownColumns(false)
    expect(editableColumns({ ...lent, categoryId: 'taxi' }, columns)).toEqual(columns)
    const transfer = transferRow(transferOf([outHalf, { ...outHalf, id: 'into', amount: 52_000 }]))
    expect(editableColumns(transfer, columns).map(({ field }) => field)).toEqual([
      'amount',
      'wallet',
      'tags',
      'note',
      'more',
    ])
  })
})

describe('the amount of a debt row', () => {
  it('shows its sign', () => {
    expect(cellText(lent, 'amount', lists)).toBe('-500.00')
    expect(cellText({ ...lent, amount: 20_050 }, 'amount', lists)).toBe('+200.50')
  })

  it.each([
    ['-500', 50_000, 'out'],
    ['+200.5', 20_050, 'in'],
    [' +200,50 ', 20_050, 'in'],
  ])('is read from %s with its direction', (text, amount, direction) => {
    expect(read('amount', text)).toEqual({ ok: true, change: { amount, direction } })
  })

  it.each([
    ['500', 'Add a sign: -500 is money out, +500 is money in.'],
    ['100+200', 'Add a sign: -500 is money out, +500 is money in.'],
    ['', 'A saved amount cannot be cleared.'],
    ['-0', 'Type an amount above zero.'],
    ['-', 'Type an amount above zero.'],
    ['-5.555', 'Use at most 2 decimals.'],
    ['+5+5', 'A debt transaction takes one amount after its sign, not a sum.'],
  ])('is refused as “%s”', (text, reason) => {
    expect(read('amount', text)).toEqual({ ok: false, reason })
  })
})

describe('the person of a debt row', () => {
  it('is another one, and only one', () => {
    expect(read('people', '@my_wife')).toEqual({ ok: true, change: { personIds: ['my-wife'] } })
    expect(read('people', '')).toEqual({
      ok: false,
      reason: 'A debt transaction has exactly one person.',
    })
    expect(read('people', '@ali @my_wife')).toEqual({
      ok: false,
      reason: 'A debt transaction has exactly one person.',
    })
  })

  it('is refused as anything else, as on any row', () => {
    expect(read('people', '#gift')).toEqual({ ok: false, reason: 'Only @ people go here.' })
  })
})

describe('what More of a debt row holds', () => {
  const inDollars = { ...lent, originalAmount: -10_000, originalCurrency: 'USD' as const }

  it('is the original amount, and the day when it is not the one at the top', () => {
    expect(cellText(lent, 'more', lists)).toBe('')
    expect(cellText(inDollars, 'more', { ...lists, batchDate: '2026-12-19' })).toBe(
      'orig:100.00usd date:2026-12-18',
    )
  })

  it('has the note in a folded grid', () => {
    expect(cellText(inDollars, 'more', folded)).toBe('orig:100.00usd ; for the car')
  })

  it('reads back to what is stored', () => {
    const text = cellText(inDollars, 'more', { ...folded, batchDate: '2026-12-19' })
    expect(read('more', text, folded)).toEqual({
      ok: true,
      change: {
        originalAmount: 10_000,
        originalCurrency: 'USD',
        date: '2026-12-18',
        note: 'for the car',
      },
    })
  })

  it('takes the original amount away when it is missing, and keeps the day', () => {
    expect(read('more', '')).toEqual({
      ok: true,
      change: { originalAmount: null, originalCurrency: null },
    })
  })

  const only = 'Only orig: and date: go in More.'
  it.each([
    ['shop:Ak_gaya', only],
    ['?', only],
    ['rate:19', only],
    ['!refund', only],
    ['; a note', only],
    ['orig:5usd orig:6usd', only],
    ['date:12-17 date:12-16', only],
    ['date:13-40', 'Type a real day, such as date:12-18 or date:2026-12-18.'],
    ['orig:5tmt', 'The original amount cannot be in TMT, the currency of the wallet.'],
  ])('refuses %s', (text, reason) => {
    expect(read('more', text)).toEqual({ ok: false, reason })
  })

  it('refuses an event in a folded grid', () => {
    expect(read('more', '^Ramadan_2026', folded)).toEqual({
      ok: false,
      reason: 'Only orig:, date: and ; go in More.',
    })
  })
})

it('has the other cells read as on any row', () => {
  expect(read('tags', '#gift')).toEqual({ ok: true, change: { tagIds: ['gift'] } })
  expect(read('wallet', 'cash')).toEqual({ ok: true, change: { walletId: 'cash' } })
  expect(read('note', 'x')).toEqual({ ok: true, change: { note: 'x' } })
})

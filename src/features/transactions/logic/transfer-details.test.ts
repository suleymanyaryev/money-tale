import { describe, expect, it } from 'vitest'
import type { ListedTransaction } from './day-cards'
import { readQuickLine } from './quick-line'
import {
  readTransferField,
  shownTransferValue,
  transferAsQuickLine,
  transferOf,
  transferStoredAs,
  transferText,
  type TransferField,
  type TypedTransferField,
} from './transfer-details'

const row: ListedTransaction = {
  id: 'out',
  date: '2026-12-18',
  walletId: 'cash',
  amount: -52_000,
  rate: 1,
  categoryId: 'transfer',
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: ['gift', 'my-tag'],
  eventId: null,
  shopId: null,
  note: 'savings',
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
  createdAt: 'a',
  receiptId: null,
  position: null,
  transferId: 'transfer-1',
}
const into = { ...row, id: 'into', walletId: 'home', amount: 52_000 }
const feeRow = { ...row, id: 'fee', categoryId: 'commission', tagIds: [], note: '' }
const transfer = transferOf([row, into])
const exchange = transferOf([
  { ...feeRow, walletId: 'dollars', amount: -500 },
  { ...into, walletId: 'cash', amount: 195_000 },
  { ...row, walletId: 'dollars', amount: -10_000 },
])

const lists = {
  wallets: [
    { id: 'cash', name: 'Cash', currency: 'TMT' as const },
    { id: 'home', name: 'Home balance', currency: 'TMT' as const },
    { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
    { id: 'old', name: 'Old card', currency: 'TMT' as const, archived: 1 },
  ],
  tags: [
    { id: 'gift', name: 'gift' },
    { id: 'my-tag', name: 'My tag' },
  ],
  items: [],
  products: [],
  categories: [],
  people: [],
  events: [],
  shops: [],
  units: [],
}

describe('what a field starts from', () => {
  it.each<[TypedTransferField, string, string]>([
    ['from', 'Cash', 'Dollars'],
    ['to', 'Home balance', 'Cash'],
    ['amount out', '520.00', '100.00'],
    ['amount in', '520.00', '1950.00'],
    ['fee', '', '5.00'],
    ['tags', '#gift #My_tag', '#gift #My_tag'],
    ['date', '2026-12-18', '2026-12-18'],
    ['note', 'savings', 'savings'],
  ])('is unsigned text for %s', (field, ofTransfer, ofExchange) => {
    expect(transferText(transfer, field, lists)).toBe(ofTransfer)
    expect(transferText(exchange, field, lists)).toBe(ofExchange)
  })
})

describe('what a field shows', () => {
  it.each<[TransferField, string]>([
    ['amount out', '100.00 USD'],
    ['amount in', '1,950.00 TMT'],
    ['transfer rate', '1 USD = 19.5 TMT'],
    ['fee', '5.00 USD'],
  ])('of an exchange names the currency of %s', (field, shown) => {
    expect(shownTransferValue(exchange, field, { ...lists, mainCurrency: 'TMT' })).toBe(shown)
  })

  it('is empty for a fee there is none of', () => {
    expect(shownTransferValue(transfer, 'fee', { ...lists, mainCurrency: 'TMT' })).toBe('')
  })
})

describe('what is stored', () => {
  it.each<[TransferField, string, string]>([
    ['from', 'lost 520.00 TMT', 'lost 100.00 USD'],
    ['to', 'gained 520.00 TMT', 'gained 1,950.00 TMT'],
    ['amount out', '−520.00 and +520.00 TMT', '−100.00 USD'],
    ['amount in', '+520.00 TMT', '+1,950.00 TMT'],
    ['transfer rate', 'worked out, not kept', 'worked out, not kept'],
    ['fee', 'none', '−5.00 USD, Commission'],
    ['tags', '2 linked', '2 linked'],
    ['date', '2026-12-18', '2026-12-18'],
    ['note', 'kept as typed, 7 characters', 'kept as typed, 7 characters'],
  ])('is said in words for %s', (field, ofTransfer, ofExchange) => {
    expect(transferStoredAs(transfer, field, lists.wallets)).toBe(ofTransfer)
    expect(transferStoredAs(exchange, field, lists.wallets)).toBe(ofExchange)
  })
})

describe('reading a field', () => {
  const read = (field: TypedTransferField, text: string) =>
    readTransferField(
      field,
      text,
      {
        ...lists,
        currency: 'TMT',
        rates: { main: 'TMT', entries: [] },
        today: '2026-12-21',
      },
      'USD',
    )

  it.each<[TypedTransferField, string, object]>([
    ['from', 'home balance', { fromWalletId: 'home' }],
    ['to', 'Cash', { toWalletId: 'cash' }],
    ['amount out', '200+320.5', { amountOut: 52_050 }],
    ['amount in', '1950', { amountIn: 195_000 }],
    ['fee', '5', { fee: 500 }],
    ['fee', ' ', { fee: null }],
    ['tags', '#gift', { tagIds: ['gift'] }],
    ['tags', '', { tagIds: [] }],
    ['date', '12-17', { date: '2026-12-17' }],
    ['note', ' safe ', { note: 'safe' }],
  ])('takes %s “%s”', (field, text, change) => {
    expect(read(field, text)).toEqual({ ok: true, change })
  })

  it.each<[TypedTransferField, string, string]>([
    ['from', 'nowhere', 'No wallet “nowhere”.'],
    ['to', 'Old card', 'No wallet “Old card”.'],
    ['amount out', '', 'A saved amount cannot be cleared.'],
    ['amount in', '0', 'Type an amount above zero.'],
    ['fee', '0', 'Type an amount above zero.'],
  ])('refuses %s “%s”', (field, text, reason) => {
    expect(read(field, text)).toEqual({ ok: false, reason })
  })
})

const readBack = (text: string) =>
  readQuickLine({
    text,
    ...lists,
    lastCategories: {},
    lastProductCategories: {},
    lastUnits: {},
    // Deliberately not the transfer's own day and wallet, so the line has to say them.
    date: '2026-01-01',
    walletId: 'home',
    mainCurrency: 'TMT',
    today: '2026-12-21',
  }).transferDraft

describe('a transfer as a quick line', () => {
  it('has the wallets, the amount, the tags, the date and the note, and reads to the same', () => {
    const text = transferAsQuickLine(transfer, lists)

    expect(text).toBe('$Cash > $Home_balance 520.00 #gift #My_tag date:2026-12-18 ; savings')
    expect(readBack(text)).toEqual({
      kind: 'transfer',
      date: '2026-12-18',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
      amountIn: null,
      fee: undefined,
      tagIds: ['gift', 'my-tag'],
      note: 'savings',
    })
  })

  it('has both amounts of an exchange and the fee, and reads to the same', () => {
    const text = transferAsQuickLine(exchange, lists)

    expect(text).toBe(
      '$Dollars > $Cash 100.00 = 1950.00 fee:5.00 #gift #My_tag date:2026-12-18 ; savings',
    )
    expect(readBack(text)).toMatchObject({
      fromWalletId: 'dollars',
      toWalletId: 'cash',
      amountOut: 10_000,
      amountIn: 195_000,
      fee: 500,
    })
  })
})

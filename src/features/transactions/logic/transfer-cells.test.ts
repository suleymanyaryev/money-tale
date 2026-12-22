import { describe, expect, it } from 'vitest'
import type { ListedTransaction } from './day-cards'
import { readTransferCell, transferCellText } from './transfer-cells'
import { transferOf } from './transfer-details'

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
  tagIds: ['gift'],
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
const transfer = transferOf([row, into])
const exchange = transferOf([
  { ...row, walletId: 'dollars', amount: -10_000 },
  { ...into, walletId: 'cash', amount: 195_000 },
  { ...row, id: 'fee', walletId: 'dollars', categoryId: 'commission', amount: -500, note: '' },
])
const intoArchived = transferOf([row, { ...into, walletId: 'old' }])

const lists = {
  currency: 'TMT' as const,
  rates: { main: 'TMT' as const, entries: [] },
  today: '2026-12-21',
  batchDate: '2026-12-18',
  wallets: [
    { id: 'cash', name: 'Cash', currency: 'TMT' as const },
    { id: 'home', name: 'Home balance', currency: 'TMT' as const },
    { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
    { id: 'old', name: 'Old card', currency: 'TMT' as const, archived: 1 },
  ],
  tags: [{ id: 'gift', name: 'gift' }],
  items: [{ id: 'potato', name: 'Potato' }],
  products: [],
  categories: [],
  people: [],
  events: [],
  shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
  units: [],
}
const folded = { ...lists, folded: true }

describe('what More holds', () => {
  it('is the to wallet, and the amount in and the fee when there are any', () => {
    expect(transferCellText(transfer, 'more', lists)).toBe('> $Home_balance')
    expect(transferCellText(exchange, 'more', lists)).toBe('> $Cash = 1950.00 fee:5.00')
  })

  it('has the day when it is not the one at the top', () => {
    expect(transferCellText(transfer, 'more', { ...lists, batchDate: '2026-12-19' })).toBe(
      '> $Home_balance date:2026-12-18',
    )
  })

  it('has the note in a folded grid', () => {
    expect(transferCellText(exchange, 'more', folded)).toBe('> $Cash = 1950.00 fee:5.00 ; savings')
  })

  it('reads back to what is stored', () => {
    const text = transferCellText(exchange, 'more', { ...folded, batchDate: '2026-12-19' })
    expect(readTransferCell(exchange, 'more', text, folded)).toEqual({
      ok: true,
      change: {
        toWalletId: 'cash',
        amountIn: 195_000,
        fee: 500,
        date: '2026-12-18',
        note: 'savings',
      },
    })
  })
})

describe('typing in More', () => {
  it.each([
    ['> $home_balance fee:2+3', { toWalletId: 'home', fee: 500 }],
    ['date:12-17 fee:5 > $dollars', { toWalletId: 'dollars', fee: 500, date: '2026-12-17' }],
  ])('takes “%s”', (text, change) => {
    expect(readTransferCell(transfer, 'more', text, lists)).toEqual({ ok: true, change })
  })

  it('removes the fee with no fee:, and keeps the day with no date:', () => {
    expect(readTransferCell(exchange, 'more', '> $Cash = 1900+50', lists)).toEqual({
      ok: true,
      change: { toWalletId: 'cash', amountIn: 195_000, fee: null },
    })
  })

  it('clears the note only in a folded grid', () => {
    expect(readTransferCell(transfer, 'more', '> $home_balance', folded)).toEqual({
      ok: true,
      change: { toWalletId: 'home', fee: null, note: '' },
    })
  })

  it('keeps an archived wallet the transfer has, and takes no other', () => {
    expect(readTransferCell(intoArchived, 'more', '> $old_card fee:5', lists)).toMatchObject({
      change: { toWalletId: 'old', fee: 500 },
    })
    expect(readTransferCell(transfer, 'more', '> $old_card', lists)).toEqual({
      ok: false,
      reason: 'No wallet “old card”.',
    })
  })

  const only = 'Only > and a wallet, =, fee: and date: go in More.'
  it.each([
    ['', 'Type > and the wallet it goes to, such as > $home.'],
    ['fee:5', 'Type > and the wallet it goes to, such as > $home.'],
    ['> fee:5', 'Type > and the wallet it goes to, such as > $home.'],
    ['>$cash', 'Put a space on each side of >.'],
    ['> $nowhere', 'No wallet “nowhere”.'],
    ['> $home_balance = 520', 'Both wallets are in TMT, so what leaves is what arrives.'],
    ['> $home_balance fee:0', 'A fee must be above zero.'],
    ['> $home_balance date:13-40', 'Type a real day, such as date:12-18 or date:2026-12-18.'],
    ['$cash > $home_balance', only],
    ['> $home_balance fee:5 fee:6', only],
    ['> $home_balance 520', only],
    ['> $home_balance potato', only],
    ['> $home_balance shop:Ak_gaya', only],
    ['> $home_balance rate:19.5', only],
    ['> $home_balance #gift', only],
    ['> $home_balance ?', only],
    ['> $home_balance ; note', only],
  ])('refuses “%s”', (text, reason) => {
    expect(readTransferCell(transfer, 'more', text, lists)).toEqual({ ok: false, reason })
  })

  it.each([
    ['> $cash', 'Add what arrived, such as = 1950.'],
    ['> $cash = 0', 'Add what arrived, such as = 1950.'],
    ['> $cash =1950', 'Put a space on each side of =.'],
  ])('refuses “%s” of an exchange', (text, reason) => {
    expect(readTransferCell(exchange, 'more', text, lists)).toEqual({ ok: false, reason })
  })
})

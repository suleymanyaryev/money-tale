import { describe, expect, it } from 'vitest'
import { readTransferCell, transferCellText } from './transfer-cells'
import { transferOf } from './transfer-details'
import { outHalf as row } from './transfer-fixture'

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
  enteredDate: '2026-12-18',
  walletInUseId: 'cash',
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
const folded = { ...lists, folded: ['event', 'note'] as const }

const fromArchived = transferOf([{ ...row, walletId: 'old' }, into])

describe('what More holds', () => {
  it('is the to wallet, and the amount in and the fee when there are any', () => {
    expect(transferCellText(transfer, 'more', lists)).toBe('> $Home_balance')
    expect(transferCellText(exchange, 'more', lists)).toBe('$Dollars > $Cash = 1950.00 fee:5.00')
  })

  it('has the from wallet when it is not the one in use', () => {
    expect(transferCellText(transfer, 'more', { ...lists, walletInUseId: 'home' })).toBe(
      '$Cash > $Home_balance',
    )
  })

  it('has the day when it is not the one at the top', () => {
    expect(transferCellText(transfer, 'more', { ...lists, enteredDate: '2026-12-19' })).toBe(
      '> $Home_balance date:2026-12-18',
    )
  })

  it('has the note in a folded grid', () => {
    expect(transferCellText(exchange, 'more', folded)).toBe(
      '$Dollars > $Cash = 1950.00 fee:5.00 ; savings',
    )
  })

  it('reads back to what is stored', () => {
    const text = transferCellText(exchange, 'more', { ...folded, enteredDate: '2026-12-19' })
    expect(readTransferCell(exchange, 'more', text, folded)).toEqual({
      ok: true,
      change: {
        fromWalletId: 'dollars',
        toWalletId: 'cash',
        amountIn: 195_000,
        fee: 500,
        date: '2026-12-18',
        note: 'savings',
      },
    })
  })
})

describe('More with the tags folded into it', () => {
  const tagsToo = {
    ...lists,
    tags: [
      { id: 'gift', name: 'gift' },
      { id: 'home-ag', name: 'home-ag' },
    ],
    folded: ['event', 'note', 'tags'] as const,
  }
  const tagged = { ...transfer, out: { ...transfer.out, tagIds: ['gift', 'home-ag'], note: 'x' } }

  it('has them before the note, and reads them back', () => {
    const text = transferCellText(tagged, 'more', tagsToo)
    expect(text).toBe('> $Home_balance #gift #home-ag ; x')
    expect(readTransferCell(tagged, 'more', text, tagsToo)).toMatchObject({
      change: { toWalletId: 'home', tagIds: ['gift', 'home-ag'], note: 'x' },
    })
  })

  it('takes a new one, and clears them when they are missing', () => {
    expect(readTransferCell(tagged, 'more', '#gift > $home_balance #Trip', tagsToo)).toMatchObject({
      change: {
        tagIds: ['gift', 'new:tag:trip'],
        newNames: [{ list: 'tag', name: 'Trip', id: 'new:tag:trip' }],
      },
    })
    expect(readTransferCell(tagged, 'more', '> $home_balance', tagsToo)).toMatchObject({
      change: { tagIds: [], note: '' },
    })
  })

  it('refuses them while they have a column', () => {
    expect(readTransferCell(tagged, 'more', '> $home_balance #gift', lists)).toEqual({
      ok: false,
      reason: 'Only the two wallets, =, fee: and date: go in More.',
    })
    expect(readTransferCell(tagged, 'more', '> $home_balance @ali', tagsToo)).toEqual({
      ok: false,
      reason: 'Only the two wallets, #, =, fee:, date: and ; go in More.',
    })
  })
})

describe('typing in More', () => {
  it.each([
    ['> $home_balance fee:2+3', { toWalletId: 'home', fee: 500 }],
    ['date:12-17 fee:5 > $dollars', { toWalletId: 'dollars', fee: 500, date: '2026-12-17' }],
    ['>$dollars fee:5', { toWalletId: 'dollars', fee: 500 }],
  ])('takes “%s”', (text, change) => {
    expect(readTransferCell(transfer, 'more', text, lists)).toEqual({ ok: true, change })
  })

  it('takes the from wallet before >, and with none the one in use', () => {
    expect(readTransferCell(transfer, 'more', '$dol > $home_balance', lists)).toMatchObject({
      change: { fromWalletId: 'dollars', toWalletId: 'home' },
    })
    const inUse = { ...lists, walletInUseId: 'dollars' }
    expect(readTransferCell(transfer, 'more', '> $home_balance', inUse)).toMatchObject({
      change: { fromWalletId: 'dollars', toWalletId: 'home' },
    })
  })

  it('removes the fee with no fee:, and keeps the day with no date:', () => {
    expect(readTransferCell(exchange, 'more', '$dollars > $Cash = 1900+50', lists)).toEqual({
      ok: true,
      change: { fromWalletId: 'dollars', toWalletId: 'cash', amountIn: 195_000, fee: null },
    })
  })

  it('needs no space around > and =', () => {
    expect(readTransferCell(exchange, 'more', '$dollars>$Cash =1,950', lists)).toEqual({
      ok: true,
      change: { fromWalletId: 'dollars', toWalletId: 'cash', amountIn: 195_000, fee: null },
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

  it('keeps an archived from wallet the transfer has', () => {
    const text = transferCellText(fromArchived, 'more', lists)
    expect(readTransferCell(fromArchived, 'more', `${text} fee:5`, lists)).toMatchObject({
      change: { fromWalletId: 'old', fee: 500 },
    })
  })

  it('reads back the same wallets when a name has _, also beside one with a space there', () => {
    const spaced = { id: 'spaced', name: 'my safe', currency: 'TMT' as const }
    const joined = { id: 'joined', name: 'my_safe', currency: 'TMT' as const }
    const both = { ...lists, wallets: [...lists.wallets, spaced, joined] }
    const between = transferOf([
      { ...row, walletId: 'spaced' },
      { ...into, walletId: 'joined' },
    ])
    const text = transferCellText(between, 'more', both)
    expect(text).toBe('$my_safe > $my_safe')
    expect(readTransferCell(between, 'more', text, both)).toMatchObject({
      change: { fromWalletId: 'spaced', toWalletId: 'joined' },
    })
    expect(readTransferCell(transfer, 'more', '> $my_safe', both)).toEqual({
      ok: false,
      reason: '$my_safe is my safe or my_safe.',
    })
  })

  const only = 'Only the two wallets, =, fee: and date: go in More.'
  it.each([
    ['', 'Type > and the wallet it goes to, such as > $home.'],
    ['fee:5', 'Type > and the wallet it goes to, such as > $home.'],
    ['> fee:5', 'Type > and the wallet it goes to, such as > $home.'],
    ['> $nowhere', 'No wallet “nowhere”.'],
    ['> $home_balance = 520', 'Both wallets are in TMT, so what leaves is what arrives.'],
    ['> $home_balance fee:0', 'A fee must be above zero.'],
    ['> $home_balance date:13-40', 'Type a real day, such as date:12-18 or date:2026-12-18.'],
    ['> $home_balance $dollars', only],
    ['$cash $cash > $home_balance', only],
    ['$nowhere > $home_balance', 'No wallet “nowhere”.'],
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
    ['$dollars > $cash', 'Add what arrived, such as = 1950.'],
    ['$dollars > $cash = 0', 'Add what arrived, such as = 1950.'],
  ])('refuses “%s” of an exchange', (text, reason) => {
    expect(readTransferCell(exchange, 'more', text, lists)).toEqual({ ok: false, reason })
  })
})

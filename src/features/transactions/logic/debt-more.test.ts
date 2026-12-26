import { describe, expect, it } from 'vitest'
import { cellText, readCell } from './cell-value'
import { savedRow } from './grid-rows'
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
  enteredDate: '2026-12-18',
  wallets: [
    { id: 'cash', name: 'Cash', currency: 'TMT' as const },
    { id: 'card', name: 'Card', currency: 'TMT' as const },
  ],
  walletInUseId: 'cash',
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
const folded = { ...lists, folded: ['event', 'note'] as const }
const read = (text: string, from = lists) => readCell('more', text, from, lent)

describe('what More of a debt row holds', () => {
  const inDollars = { ...lent, originalAmount: -10_000, originalCurrency: 'USD' as const }

  it('is the original amount, and the day when it is not the one at the top', () => {
    expect(cellText(lent, 'more', lists)).toBe('')
    expect(cellText(inDollars, 'more', { ...lists, enteredDate: '2026-12-19' })).toBe(
      'orig:100.00usd date:2026-12-18',
    )
  })

  it('has the wallet when it is not the one in use, and reads it back', () => {
    const inUse = { ...lists, walletInUseId: 'card' }
    expect(cellText(inDollars, 'more', inUse)).toBe('$Cash orig:100.00usd')
    expect(read('$card')).toMatchObject({ change: { walletId: 'card' } })
    expect(read('', inUse)).toMatchObject({ change: { walletId: 'card' } })
  })

  it('has the note in a folded grid', () => {
    expect(cellText(inDollars, 'more', folded)).toBe('orig:100.00usd ; for the car')
  })

  it('reads back to what is stored', () => {
    const text = cellText(inDollars, 'more', { ...folded, enteredDate: '2026-12-19' })
    expect(read(text, folded)).toEqual({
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
    expect(read('')).toEqual({
      ok: true,
      change: { originalAmount: null, originalCurrency: null },
    })
  })

  const only = 'Only $, orig: and date: go in More.'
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
    expect(read(text)).toEqual({ ok: false, reason })
  })

  it('has the tags too once their column folds, and reads them back', () => {
    const tagsToo = { ...lists, folded: ['event', 'note', 'tags'] as const }
    const tagged = { ...inDollars, tagIds: ['gift'] }
    const text = cellText(tagged, 'more', tagsToo)
    expect(text).toBe('#gift orig:100.00usd ; for the car')
    expect(readCell('more', text, tagsToo, tagged)).toMatchObject({
      change: { tagIds: ['gift'], originalAmount: 10_000, note: 'for the car' },
    })
    expect(readCell('more', '', tagsToo, tagged)).toMatchObject({ change: { tagIds: [] } })
    expect(readCell('more', '^Ramadan_2026', tagsToo, tagged)).toEqual({
      ok: false,
      reason: 'Only $, #, orig:, date: and ; go in More.',
    })
  })

  it('refuses an event in a folded grid', () => {
    expect(read('^Ramadan_2026', folded)).toEqual({
      ok: false,
      reason: 'Only $, orig:, date: and ; go in More.',
    })
  })
})

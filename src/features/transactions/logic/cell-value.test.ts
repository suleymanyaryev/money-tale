import { describe, expect, it } from 'vitest'
import { cellText, readCell, type GridRow } from './cell-value'

const lists = {
  currency: 'TMT' as const,
  today: '2026-12-21',
  items: [
    { id: 'potato', name: 'Potato' },
    { id: 'bread', name: 'Bread' },
  ],
  categories: [
    { id: 'taxi', name: 'Taxi' },
    { id: 'salary', name: 'Salary' },
  ],
  wallets: [
    { id: 'cash', name: 'Cash' },
    { id: 'card', name: 'Card' },
  ],
  people: [
    { id: 'wife', name: 'Wife' },
    { id: 'my-wife', name: 'My wife' },
  ],
  tags: [
    { id: 'home-ag', name: 'home-ag' },
    { id: 'my-tag', name: 'My tag' },
  ],
  events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
  shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
}

const baseRow: GridRow = {
  id: 't1',
  saved: true,
  date: '2026-12-18',
  itemId: null,
  amount: -100,
  categoryId: null,
  walletId: 'cash',
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
  toFinish: false,
}

describe('reading a cell', () => {
  it('reads an item, a category and a wallet by name, in any letter case', () => {
    expect(readCell('item', ' potato ', lists)).toEqual({ ok: true, change: { itemId: 'potato' } })
    expect(readCell('category', 'TAXI', lists)).toEqual({
      ok: true,
      change: { categoryId: 'taxi' },
    })
    expect(readCell('wallet', 'card', lists)).toEqual({ ok: true, change: { walletId: 'card' } })
  })

  it('does not choose an archived category or wallet, though a row may keep one', () => {
    const archived = {
      ...lists,
      categories: [{ id: 'old', name: 'Old', archived: 1 }],
      wallets: [{ id: 'gone', name: 'Gone', archived: 1 }],
    }
    expect(readCell('category', 'Old', archived).ok).toBe(false)
    expect(readCell('wallet', 'Gone', archived).ok).toBe(false)
    const row = { ...baseRow, categoryId: 'old', walletId: 'gone' }
    expect(cellText(row, 'category', archived)).toBe('Old')
    expect(cellText(row, 'wallet', archived)).toBe('Gone')
  })

  it('clears the item and the category when the cell is empty', () => {
    expect(readCell('item', '  ', lists)).toEqual({ ok: true, change: { itemId: null } })
    expect(readCell('category', '', lists)).toEqual({ ok: true, change: { categoryId: null } })
  })

  it('names the reason when the name is not known', () => {
    expect(readCell('item', 'mango', lists)).toEqual({
      ok: false,
      reason: 'No item “mango”. Pick one, or choose Create “mango”.',
    })
    expect(readCell('category', 'fun', lists)).toEqual({
      ok: false,
      reason: 'No category “fun”. Categories are added on the Categories page.',
    })
    expect(readCell('wallet', 'bank', lists)).toEqual({ ok: false, reason: 'No wallet “bank”.' })
  })

  it('does not accept an empty wallet', () => {
    expect(readCell('wallet', '', lists)).toEqual({
      ok: false,
      reason: 'A transaction needs a wallet.',
    })
  })

  it('reads an amount as unsigned minor units, with sums and either decimal mark', () => {
    expect(readCell('amount', '20+15,5', lists)).toEqual({ ok: true, change: { amount: 3550 } })
  })

  it.each([
    ['', 'A saved amount cannot be cleared.'],
    ['0', 'Type an amount above zero.'],
    ['-5', 'Type an amount above zero.'],
    ['abc', 'Type a number, such as 1840.50.'],
    ['1.234', 'Use at most 2 decimals.'],
  ])('refuses the amount "%s"', (text, reason) => {
    expect(readCell('amount', text, lists)).toEqual({ ok: false, reason })
  })

  it('reads a date as a whole date or as the latest such day not after today', () => {
    expect(readCell('date', '2025-02-03', lists)).toEqual({
      ok: true,
      change: { date: '2025-02-03' },
    })
    expect(readCell('date', ' 12-18 ', lists)).toEqual({ ok: true, change: { date: '2026-12-18' } })
    expect(readCell('date', '12-25', lists)).toEqual({ ok: true, change: { date: '2025-12-25' } })
  })

  it.each([
    ['', 'A transaction needs a date.'],
    ['13-40', 'Type a real day, such as 12-18 or 2026-12-18.'],
    ['yesterday', 'Type a real day, such as 12-18 or 2026-12-18.'],
  ])('refuses the date "%s"', (text, reason) => {
    expect(readCell('date', text, lists)).toEqual({ ok: false, reason })
  })

  it('reads the More cell as the quick line writes it: ? and date:', () => {
    expect(readCell('more', '?', lists)).toEqual({ ok: true, change: { toFinish: true } })
    expect(readCell('more', 'date:12-17', lists)).toEqual({
      ok: true,
      change: { date: '2026-12-17', toFinish: false },
    })
    expect(readCell('more', '? date:2026-12-17', lists)).toEqual({
      ok: true,
      change: { date: '2026-12-17', toFinish: true },
    })
    expect(readCell('more', '', lists)).toEqual({ ok: true, change: { toFinish: false } })
  })

  it('refuses what the More cell cannot read', () => {
    expect(readCell('more', 'soon', lists)).toMatchObject({ ok: false })
    expect(readCell('more', 'date:13-45', lists)).toMatchObject({ ok: false })
    expect(readCell('more', '? ?', lists)).toMatchObject({ ok: false })
  })

  it('does not change people from a cell yet', () => {
    expect(readCell('people', '@wife', lists)).toEqual({
      ok: false,
      reason: 'People cannot be changed here yet.',
    })
  })

  it('does not change tags from a cell yet', () => {
    expect(readCell('tags', '#home-ag', lists)).toEqual({
      ok: false,
      reason: 'Tags cannot be changed here yet.',
    })
  })

  it('does not change the event or the shop from a cell yet', () => {
    expect(readCell('event', '^ramadan_2026', lists)).toEqual({
      ok: false,
      reason: 'The event cannot be changed here yet.',
    })
    expect(readCell('shop', 'shop:ak_gaya', lists)).toEqual({
      ok: false,
      reason: 'The shop cannot be changed here yet.',
    })
    expect(readCell('more', 'shop:ak_gaya', lists)).toEqual({
      ok: false,
      reason: 'The shop cannot be changed here yet.',
    })
  })

  it('keeps a note trimmed', () => {
    expect(readCell('note', '  for school ', lists)).toEqual({
      ok: true,
      change: { note: 'for school' },
    })
  })
})

describe('the text of a cell', () => {
  const row: GridRow = {
    id: 't1',
    saved: true,
    date: '2026-12-18',
    itemId: 'potato',
    amount: -1164,
    categoryId: 'taxi',
    walletId: 'cash',
    personIds: ['wife', 'my-wife'],
    tagIds: ['home-ag', 'my-tag'],
    eventId: 'ramadan',
    shopId: 'ak-gaya',
    note: 'x',
    toFinish: false,
  }

  it('writes each field the way it is read back', () => {
    expect(cellText(row, 'item', lists)).toBe('Potato')
    expect(cellText(row, 'amount', lists)).toBe('11.64')
    expect(cellText(row, 'category', lists)).toBe('Taxi')
    expect(cellText(row, 'wallet', lists)).toBe('Cash')
    expect(cellText(row, 'people', lists)).toBe('@Wife @My_wife')
    expect(cellText(row, 'tags', lists)).toBe('#home-ag #My_tag')
    expect(cellText(row, 'note', lists)).toBe('x')
    expect(cellText(row, 'date', lists)).toBe('2026-12-18')
    expect(cellText(row, 'event', lists)).toBe('^Ramadan_2026')
    expect(cellText(row, 'shop', lists)).toBe('shop:Ak_gaya')
    expect(cellText(row, 'more', lists)).toBe('date:2026-12-18 shop:Ak_gaya')
    expect(cellText({ ...row, toFinish: true }, 'more', lists)).toBe(
      'date:2026-12-18 shop:Ak_gaya ?',
    )
  })

  it('shows the date in More only when the row is on another day than the add pane', () => {
    const same = { ...lists, batchDate: '2026-12-18' }
    const plain = { ...row, shopId: null }
    expect(cellText(plain, 'more', same)).toBe('')
    expect(cellText({ ...plain, toFinish: true }, 'more', same)).toBe('?')
    expect(cellText({ ...plain, date: '2026-12-17' }, 'more', same)).toBe('date:2026-12-17')
    expect(cellText({ ...plain, date: '2026-12-17', toFinish: true }, 'more', same)).toBe(
      'date:2026-12-17 ?',
    )
  })

  it('is empty for a field that has no value', () => {
    const empty = {
      ...row,
      itemId: null,
      categoryId: null,
      amount: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
    }
    expect(cellText(empty, 'item', lists)).toBe('')
    expect(cellText(empty, 'category', lists)).toBe('')
    expect(cellText(empty, 'amount', lists)).toBe('')
    expect(cellText(empty, 'people', lists)).toBe('')
    expect(cellText(empty, 'tags', lists)).toBe('')
    expect(cellText(empty, 'event', lists)).toBe('')
    expect(cellText(empty, 'more', lists)).toBe('date:2026-12-18')
  })
})

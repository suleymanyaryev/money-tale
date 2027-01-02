import { describe, expect, it } from 'vitest'
import {
  cellText,
  readCell,
  shownColumns,
  typedInMore,
  typedName,
  type GridRow,
} from './cell-value'
import type { Folded } from './folded'
import type { RateList } from '@/shared/money/list-rate'

const rates: RateList = {
  main: 'TMT',
  entries: [
    { currency: 'USD', rate: 19.2, startDate: '2026-12-01' },
    { currency: 'USD', rate: 20, startDate: '2026-12-20' },
  ],
}

const lists = {
  currency: 'TMT' as const,
  rates,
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
    { id: 'cash', name: 'Cash', currency: 'TMT' as const },
    { id: 'card', name: 'Card', currency: 'TMT' as const },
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
  units: [],
  products: [],
}

/** What the More cell clears with a missing `orig:`. */
const noOriginal = { originalAmount: null, originalCurrency: null }

const baseRow: GridRow = {
  id: 't1',
  saved: true,
  date: '2026-12-18',
  itemId: null,
  productId: null,
  amount: -100,
  categoryId: null,
  walletId: 'cash',
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
  toFinish: false,
  priceBeforeDiscount: null,
  refund: false,
  rate: null,
  rateTyped: false,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
}

const made = (list: string, name: string) => ({
  list,
  name,
  id: `new:${list}:${name.toLowerCase()}`,
})

/** A saved row with a category, so a missing `?` in More clears "to finish". */
const filed = {
  saved: true,
  itemId: null,
  productId: null,
  categoryId: 'taxi',
  quantity: null,
  unitId: null,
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

  it('reads the built-in Commission before one of the user, and never another built-in one', () => {
    const builtIn = {
      ...lists,
      categories: [
        { id: 'mine', name: 'Commission' },
        { id: 'commission', name: 'Commission' },
        { id: 'transfer', name: 'Transfer' },
        { id: 'debt', name: 'Debt' },
        { id: 'correction', name: 'Correction' },
      ],
    }
    expect(readCell('category', 'commission', builtIn)).toEqual({
      ok: true,
      change: { categoryId: 'commission' },
    })
    expect(readCell('category', 'transfer', builtIn)).toEqual({
      ok: false,
      reason: 'for a transfer, type $from > $to amount',
    })
    expect(readCell('category', 'debt', builtIn)).toEqual({
      ok: false,
      reason: 'for a debt, type /debt @ali -500',
    })
    expect(readCell('category', 'correction', builtIn)).toEqual({
      ok: false,
      reason: 'made only by counting a wallet',
    })
  })

  it('reads and writes a category whose name others share by its path', () => {
    const shared = {
      ...lists,
      categories: [
        { id: 'out', name: 'Other', path: 'expense/Other' },
        { id: 'in', name: 'Other', path: 'income/Other' },
      ],
    }
    expect(readCell('category', 'income/other', shared)).toEqual({
      ok: true,
      change: { categoryId: 'in' },
    })
    expect(readCell('category', 'Other', shared)).toEqual({
      ok: false,
      reason: 'several categories: expense/Other, income/Other',
    })
    expect(cellText({ ...baseRow, categoryId: 'in' }, 'category', shared)).toBe('income/Other')
  })

  it('does not choose an archived category or wallet, though a row may keep one', () => {
    const archived = {
      ...lists,
      categories: [{ id: 'old', name: 'Old', archived: 1 }],
      wallets: [{ id: 'gone', name: 'Gone', currency: 'TMT' as const, archived: 1 }],
    }
    expect(readCell('category', 'Old', archived).ok).toBe(false)
    expect(readCell('wallet', 'Gone', archived).ok).toBe(false)
    const row = { ...baseRow, categoryId: 'old', walletId: 'gone' }
    expect(cellText(row, 'category', archived)).toBe('Old')
    expect(cellText(row, 'wallet', archived)).toBe('Gone')
  })

  it('clears the item and the category when the cell is empty', () => {
    expect(readCell('item', '  ', lists)).toEqual({
      ok: true,
      change: { itemId: null, productId: null },
    })
    expect(readCell('category', '', lists)).toEqual({ ok: true, change: { categoryId: null } })
  })

  it('reads an unknown item as new, in the case it is typed', () => {
    const mango = { list: 'item', name: 'Mango', id: 'new:item:mango' }
    expect(readCell('item', ' Mango ', lists)).toEqual({
      ok: true,
      change: { itemId: mango.id, newNames: [mango] },
    })
    expect(readCell('item', 'pota', lists)).toMatchObject({
      change: { itemId: 'new:item:pota' },
    })
  })

  it.each([
    ['-', 'needs a letter'],
    ['5', 'needs a letter'],
    ['olive_oil', 'use a space, not _'],
  ])('makes no item of “%s”', (text, reason) => {
    expect(readCell('item', text, lists)).toEqual({ ok: false, reason })
  })

  it('takes a new item with a number beside its letters, and a known one whatever is in it', () => {
    expect(readCell('item', 'Omega 3', lists)).toMatchObject({
      change: { itemId: 'new:item:omega 3' },
    })
    const old = { ...lists, items: [...lists.items, { id: 'old', name: 'old_one' }] }
    expect(readCell('item', 'old_one', old)).toMatchObject({ change: { itemId: 'old' } })
  })

  it('finds a category and a wallet by a start that fits only one', () => {
    expect(readCell('category', 'tax', lists)).toEqual({
      ok: true,
      change: { categoryId: 'taxi' },
    })
    expect(readCell('wallet', 'cas', lists)).toEqual({ ok: true, change: { walletId: 'cash' } })
  })

  it('refuses a start that fits two, and names both', () => {
    expect(readCell('wallet', 'ca', lists)).toEqual({ ok: false, reason: 'Cash or Card' })
    const two = { ...lists, categories: [...lists.categories, { id: 'tax', name: 'Taxes' }] }
    expect(readCell('category', 'tax', two)).toEqual({
      ok: false,
      reason: 'Taxi or Taxes',
    })
  })

  it('finds no built-in category by a start, and no archived one', () => {
    const others = {
      ...lists,
      categories: [
        { id: 'debt', name: 'Debt' },
        { id: 'old', name: 'Old', archived: 1 },
      ],
    }
    expect(readCell('category', 'deb', others)).toMatchObject({ ok: false })
    expect(readCell('category', 'ol', others)).toMatchObject({ ok: false })
  })

  it('never makes a category or a wallet', () => {
    expect(readCell('category', 'fun', lists)).toEqual({
      ok: false,
      reason: 'no category',
    })
    expect(readCell('wallet', 'bank', lists)).toEqual({ ok: false, reason: 'no wallet' })
  })

  it('does not accept an empty wallet', () => {
    expect(readCell('wallet', '', lists)).toEqual({
      ok: false,
      reason: 'a transaction needs a wallet',
    })
  })

  it('reads an amount as unsigned minor units, with sums and either decimal mark', () => {
    expect(readCell('amount', '20+15,5', lists)).toEqual({ ok: true, change: { amount: 3550 } })
  })

  it.each(['1,840.50', '1,000+840.50'])('reads the grouped amount "%s"', (text) => {
    expect(readCell('amount', text, lists)).toEqual({ ok: true, change: { amount: 184_050 } })
  })

  const oddSum = 'not a number or a sum, such as 1840.50 or 300+80+20'
  it.each([
    ['', 'a saved amount cannot be cleared'],
    ['0', 'must be above zero'],
    ['-5', 'must be above zero'],
    ['abc', 'not a number, such as 1840.50'],
    ['1.234', 'at most 2 decimals'],
    ['+12.50', oddSum],
    ['20+', oddSum],
    ['-20+30', oddSum],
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
    ['', 'a transaction needs a date'],
    ['13-40', 'not a day, such as 12-18'],
    ['yesterday', 'not a day, such as 12-18'],
  ])('refuses the date "%s"', (text, reason) => {
    expect(readCell('date', text, lists)).toEqual({ ok: false, reason })
  })

  it('reads the More cell as the quick line writes it: ? and date:', () => {
    expect(readCell('more', '?', lists)).toEqual({
      ok: true,
      change: {
        toFinish: true,
        shopId: null,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', 'date:12-17', lists, filed)).toEqual({
      ok: true,
      change: {
        date: '2026-12-17',
        toFinish: false,
        shopId: null,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '? date:2026-12-17', lists)).toEqual({
      ok: true,
      change: {
        date: '2026-12-17',
        toFinish: true,
        shopId: null,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '', lists, filed)).toEqual({
      ok: true,
      change: {
        toFinish: false,
        shopId: null,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
  })

  it('refuses what the More cell cannot read', () => {
    expect(readCell('more', 'soon', lists)).toMatchObject({ ok: false })
    expect(readCell('more', 'date:13-45', lists)).toMatchObject({ ok: false })
    expect(readCell('more', '? ?', lists)).toMatchObject({ ok: false })
  })

  it('reads the People cell as the quick line reads @, as the whole new set', () => {
    expect(readCell('people', '@wife @my_wife', lists)).toEqual({
      ok: true,
      change: { personIds: ['wife', 'my-wife'] },
    })
    expect(readCell('people', '@wife', lists)).toEqual({
      ok: true,
      change: { personIds: ['wife'] },
    })
    expect(readCell('people', ' @WIFE ', lists)).toEqual({
      ok: true,
      change: { personIds: ['wife'] },
    })
  })

  it('reads the Tags cell and the Event cell the same way', () => {
    expect(readCell('tags', '#home-ag #my_tag', lists)).toEqual({
      ok: true,
      change: { tagIds: ['home-ag', 'my-tag'] },
    })
    expect(readCell('event', '^ramadan_2026', lists)).toEqual({
      ok: true,
      change: { eventId: 'ramadan' },
    })
  })

  it('reads the Shop row of the details pane as shop:Name', () => {
    expect(readCell('shop', 'shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: { shopId: 'ak-gaya' },
    })
  })

  it('clears people, tags, the event and the shop when the cell is empty', () => {
    expect(readCell('people', '  ', lists)).toEqual({ ok: true, change: { personIds: [] } })
    expect(readCell('tags', '', lists)).toEqual({ ok: true, change: { tagIds: [] } })
    expect(readCell('event', '', lists)).toEqual({ ok: true, change: { eventId: null } })
    expect(readCell('shop', '', lists)).toEqual({ ok: true, change: { shopId: null } })
  })

  it('keeps a repeated person or tag once, and the same event once', () => {
    expect(readCell('people', '@wife @wife', lists)).toEqual({
      ok: true,
      change: { personIds: ['wife'] },
    })
    expect(readCell('tags', '#home-ag #home-ag', lists)).toEqual({
      ok: true,
      change: { tagIds: ['home-ag'] },
    })
    expect(readCell('event', '^ramadan_2026 ^ramadan_2026', lists)).toEqual({
      ok: true,
      change: { eventId: 'ramadan' },
    })
  })

  it('reads an unknown person, tag, event and shop as new', () => {
    expect(readCell('people', '@wife @Ali_B @ali_b', lists)).toEqual({
      ok: true,
      change: { personIds: ['wife', 'new:person:ali b'], newNames: [made('person', 'Ali B')] },
    })
    expect(readCell('tags', '#work', lists)).toEqual({
      ok: true,
      change: { tagIds: ['new:tag:work'], newNames: [made('tag', 'work')] },
    })
    expect(readCell('event', '^Eid', lists)).toEqual({
      ok: true,
      change: { eventId: 'new:event:eid', newNames: [made('event', 'Eid')] },
    })
    expect(readCell('shop', 'shop:bereket', lists)).toEqual({
      ok: true,
      change: { shopId: 'new:shop:bereket', newNames: [made('shop', 'bereket')] },
    })
  })

  it.each([
    ['tags', '#-', 'only a receipt line can drop a tag'],
    ['people', '@.', 'needs a letter or a digit'],
    ['event', '^-eid', 'no event, and a new one cannot start with -'],
    ['shop', 'shop:!', 'needs a letter or a digit'],
    ['shop name', '-', 'no shop, and a new one cannot start with -'],
    ['shop name', '...', 'needs a letter or a digit'],
  ] as const)('makes no name in the %s cell of “%s”', (field, text, reason) => {
    expect(readCell(field, text, lists)).toEqual({ ok: false, reason })
  })

  it('makes a name of digits', () => {
    expect(readCell('tags', '#2026', lists)).toMatchObject({
      change: { tagIds: ['new:tag:2026'] },
    })
  })

  it("refuses with the reader's own reason", () => {
    expect(readCell('tags', '#-home-ag', lists)).toEqual({
      ok: false,
      reason: 'only a receipt line can drop a tag',
    })
    expect(typedName('tags', '#-ho', lists)).toBeUndefined()
    expect(readCell('people', '@', lists)).toMatchObject({ ok: false })
  })

  it("takes only the cell's own marker, and says which one goes there", () => {
    expect(readCell('people', '#home-ag', lists)).toEqual({
      ok: false,
      reason: 'only @ people go here',
    })
    expect(readCell('people', '@wife #home-ag', lists)).toEqual({
      ok: false,
      reason: 'only @ people go here',
    })
    expect(readCell('tags', '@wife', lists)).toEqual({
      ok: false,
      reason: 'only # tags go here',
    })
    expect(readCell('event', 'shop:ak_gaya', lists)).toEqual({
      ok: false,
      reason: 'only ^ events go here',
    })
    expect(readCell('shop', '^ramadan_2026', lists)).toEqual({
      ok: false,
      reason: 'only shop: goes here',
    })
  })

  it.each([
    ['people', '@wife potato'],
    ['people', 'wife'],
    ['people', '@wife 20'],
    ['people', '@wife ?'],
    ['people', '@wife date:12-18'],
    ['people', '@wife ; note'],
    ['people', '/taxi'],
  ] as const)('refuses anything else in the %s cell: "%s"', (field, text) => {
    expect(readCell(field, text, lists)).toEqual({
      ok: false,
      reason: 'only @ people go here',
    })
  })

  it('refuses two different events or shops', () => {
    expect(
      readCell('event', '^ramadan_2026 ^eid', {
        ...lists,
        events: [...lists.events, { id: 'eid', name: 'Eid' }],
      }),
    ).toEqual({
      ok: false,
      reason: 'only one event goes here',
    })
  })

  it('reads shop:Name in the More cell beside ? and date:, and clears the shop when it is missing', () => {
    expect(readCell('more', 'shop:ak_gaya', lists, filed)).toEqual({
      ok: true,
      change: {
        toFinish: false,
        shopId: 'ak-gaya',
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '? date:12-17 shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: {
        date: '2026-12-17',
        toFinish: true,
        shopId: 'ak-gaya',
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '?', lists)).toEqual({
      ok: true,
      change: {
        toFinish: true,
        shopId: null,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
  })

  it('reads was: in the More cell beside the others, and clears the price when it is missing', () => {
    expect(readCell('more', 'was:210', lists, filed)).toEqual({
      ok: true,
      change: {
        toFinish: false,
        shopId: null,
        priceBeforeDiscount: 21_000,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', 'was:210,5 ? date:12-17 shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: {
        date: '2026-12-17',
        toFinish: true,
        shopId: 'ak-gaya',
        priceBeforeDiscount: 21_050,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '?', lists)).toMatchObject({
      change: { priceBeforeDiscount: null, rate: null },
    })
  })

  it.each([
    ['was:', 'needs the price before discount'],
    ['was:cheap', 'not a number, such as 1840.50'],
    ['was:210.123', 'at most 2 decimals'],
    [
      'was:210 was:220',
      'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More',
    ],
    ['-10%', 'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More'],
  ])('refuses %s in the More cell', (text, reason) => {
    expect(readCell('more', text, lists)).toEqual({ ok: false, reason })
  })

  it('reads orig: in the More cell beside the others', () => {
    expect(readCell('more', 'was:210 orig:50.5USD period:2026-10 ?', lists)).toEqual({
      ok: true,
      change: {
        toFinish: true,
        shopId: null,
        priceBeforeDiscount: 21_000,
        periodStart: '2026-10',
        periodEnd: '2026-10',
        originalAmount: 5050,
        originalCurrency: 'USD',
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', 'orig:50usd', { ...lists, onReceipt: true })).toMatchObject({
      change: { originalAmount: 5000, originalCurrency: 'USD' },
    })
  })

  it.each([
    ['orig:50', 'needs a number and its currency, such as 50usd'],
    ['orig:50 usd', 'needs a number and its currency, such as 50usd'],
    ['orig:50tmt', 'the currency of the wallet'],
    [
      'orig:50usd orig:40eur',
      'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More',
    ],
  ])('refuses %s in the More cell', (text, reason) => {
    expect(readCell('more', text, lists)).toEqual({ ok: false, reason })
  })

  it('reads the original amount on its own, with or without a space, and clears both its values', () => {
    const fifty = { ok: true, change: { originalAmount: 5000, originalCurrency: 'USD' } }
    expect(readCell('original amount', ' 50 usd ', lists)).toEqual(fifty)
    expect(readCell('original amount', '50USD', lists)).toEqual(fifty)
    expect(readCell('original amount', '', lists)).toEqual({ ok: true, change: noOriginal })
    expect(readCell('original amount', '50', lists)).toEqual({
      ok: false,
      reason: 'needs a number and its currency, such as 50usd',
    })
  })

  it('reads the price before discount on its own as one number, and an empty text clears it', () => {
    expect(readCell('before discount', ' 210.50 ', lists)).toEqual({
      ok: true,
      change: { priceBeforeDiscount: 21_050 },
    })
    expect(readCell('before discount', '', lists)).toEqual({
      ok: true,
      change: { priceBeforeDiscount: null },
    })
    expect(readCell('before discount', 'cheap', lists)).toEqual({
      ok: false,
      reason: 'not a number, such as 1840.50',
    })
  })

  it('refuses two different shops in the More cell', () => {
    const two = { ...lists, shops: [...lists.shops, { id: 'bereket', name: 'Bereket' }] }
    expect(readCell('more', 'shop:ak_gaya shop:bereket', two)).toEqual({
      ok: false,
      reason: 'only one shop goes here',
    })
    expect(readCell('more', 'shop:ak_gaya shop:ak_gaya', lists)).toMatchObject({ ok: true })
  })

  it('keeps a note trimmed', () => {
    expect(readCell('note', '  for school ', lists)).toEqual({
      ok: true,
      change: { note: 'for school' },
    })
  })
})

describe('the name typed at the end of a cell', () => {
  it('is the whole text for an item, a category and a wallet', () => {
    expect(typedName('item', 'pot', lists)).toMatchObject({ list: 'item', text: 'pot' })
    expect(typedName('item', 'pot', lists)?.completed('Potato')).toBe('Potato')
  })

  it('is the piece after the last marker of the cell, and a taken name completes it', () => {
    const typed = typedName('people', '@wife @my_s', lists)
    expect(typed).toMatchObject({ list: 'person', text: 'my s' })
    expect(typed?.completed('My son')).toBe('@wife @My_son')
    expect(typedName('tags', '#ho', lists)).toMatchObject({ list: 'tag', text: 'ho' })
    expect(typedName('event', '^ram', lists)).toMatchObject({ list: 'event', text: 'ram' })
    expect(typedName('shop', 'shop:ak', lists)).toMatchObject({ list: 'shop', text: 'ak' })
  })

  it('suggests shops in the More cell, after ? and date: too, and nothing else', () => {
    const typed = typedName('more', '? date:12-17 shop:ak_g', lists)
    expect(typed).toMatchObject({ list: 'shop', text: 'ak g' })
    expect(typed?.completed('Ak gaya')).toBe('? date:12-17 shop:Ak_gaya')
    expect(typedName('more', 'shop:ak_gaya ?', lists)).toBeUndefined()
    expect(typedName('more', '?', lists)).toBeUndefined()
  })

  it('is nothing for another marker in the cell, for a finished piece or for other fields', () => {
    expect(typedName('people', '@wife #ho', lists)).toBeUndefined()
    expect(typedName('people', '@wife ', lists)).toBeUndefined()
    expect(typedName('people', '', lists)).toBeUndefined()
    expect(typedName('note', 'hello', lists)).toBeUndefined()
    expect(typedName('amount', '20', lists)).toBeUndefined()
  })
})

describe('the period of a row', () => {
  it.each([
    ['2026-10', '2026-10', '2026-10'],
    ['2026-06..2026-11', '2026-06', '2026-11'],
  ])('reads and writes %s in its field and in More', (text, periodStart, periodEnd) => {
    const period = { periodStart, periodEnd }
    const onReceipt = { ...lists, onReceipt: true }
    expect(readCell('period', ` ${text} `, lists)).toEqual({ ok: true, change: period })
    for (const each of [lists, onReceipt, { ...lists, folded: ['event', 'note'] as const }]) {
      expect(readCell('more', `? period:${text}`, each)).toMatchObject({ change: period })
    }
    expect(cellText({ ...baseRow, ...period }, 'period', lists)).toBe(text)
    expect(
      cellText(
        { ...baseRow, ...period, priceBeforeDiscount: -500, toFinish: true },
        'more',
        onReceipt,
      ),
    ).toBe(`was:5.00 period:${text} ?`)
  })

  it('is cleared by an empty field, and is empty when there is none', () => {
    expect(readCell('period', '', lists)).toEqual({
      ok: true,
      change: { periodStart: null, periodEnd: null },
    })
    expect(cellText(baseRow, 'period', lists)).toBe('')
  })

  it('refuses what is no period, and a second one in More', () => {
    const backwards = '2026-11..2026-06'
    const reason = expect.stringContaining('the first month goes first') as string
    expect(readCell('period', backwards, lists)).toEqual({ ok: false, reason })
    expect(readCell('more', `period:${backwards}`, lists)).toEqual({ ok: false, reason })
    expect(readCell('more', 'period:2026-10 period:2026-11', lists)).toEqual({
      ok: false,
      reason: 'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More',
    })
  })
})

describe('the text of a cell', () => {
  const row: GridRow = {
    id: 't1',
    saved: true,
    date: '2026-12-18',
    itemId: 'potato',
    productId: null,
    amount: -1164,
    categoryId: 'taxi',
    walletId: 'cash',
    personIds: ['wife', 'my-wife'],
    tagIds: ['home-ag', 'my-tag'],
    eventId: 'ramadan',
    shopId: 'ak-gaya',
    note: 'x',
    toFinish: false,
    priceBeforeDiscount: null,
    refund: false,
    rate: null,
    rateTyped: false,
    quantity: null,
    unitId: null,
    sizeQuantity: null,
    sizeUnitId: null,
    periodStart: null,
    periodEnd: null,
    originalAmount: null,
    originalCurrency: null,
  }

  it('writes each field the way it is read back', () => {
    expect(cellText(row, 'item', lists)).toBe('Potato')
    expect(cellText(row, 'amount', lists)).toBe('11.64')
    expect(cellText(row, 'category', lists)).toBe('Taxi')
    expect(cellText(row, 'wallet', lists)).toBe('Cash')
    expect(cellText(row, 'people', lists)).toBe('@My_wife @Wife')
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
    const same = { ...lists, enteredDate: '2026-12-18' }
    const plain = { ...row, shopId: null }
    expect(cellText(plain, 'more', same)).toBe('')
    expect(cellText({ ...plain, toFinish: true }, 'more', same)).toBe('?')
    expect(cellText({ ...plain, date: '2026-12-17' }, 'more', same)).toBe('date:2026-12-17')
    expect(cellText({ ...plain, date: '2026-12-17', toFinish: true }, 'more', same)).toBe(
      'date:2026-12-17 ?',
    )
  })

  it('writes the price before discount unsigned, with was: in More', () => {
    const discounted = { ...row, priceBeforeDiscount: -21_000 }
    expect(cellText(discounted, 'before discount', lists)).toBe('210.00')
    expect(cellText(row, 'before discount', lists)).toBe('')
    expect(cellText({ ...discounted, toFinish: true }, 'more', lists)).toBe(
      'date:2026-12-18 shop:Ak_gaya was:210.00 ?',
    )
  })

  it('writes the original amount unsigned, after was: in More', () => {
    const gift = {
      ...row,
      priceBeforeDiscount: -21_000,
      originalAmount: -5000,
      originalCurrency: 'USD' as const,
    }
    expect(cellText(gift, 'original amount', lists)).toBe('50.00 USD')
    expect(cellText(row, 'original amount', lists)).toBe('')
    expect(cellText({ ...gift, toFinish: true }, 'more', lists)).toBe(
      'date:2026-12-18 shop:Ak_gaya was:210.00 orig:50.00usd ?',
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

describe('the refund mark in the More cell', () => {
  const only = 'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More'

  it('is written after the price before discount, and read back', () => {
    const row = {
      ...baseRow,
      amount: 1200,
      priceBeforeDiscount: 1500,
      refund: true,
      toFinish: true,
    }
    const text = cellText(row, 'more', { ...lists, enteredDate: row.date })

    expect(text).toBe('was:15.00 !refund ?')
    expect(readCell('more', text, lists)).toMatchObject({
      change: { refund: true, priceBeforeDiscount: 1500, toFinish: true },
    })
  })

  it('is cleared when its word is missing', () => {
    expect(readCell('more', '?', lists)).toMatchObject({ change: { refund: false } })
  })

  it.each(['!refund !refund', '!paid'])('refuses %s', (text) => {
    expect(readCell('more', text, lists)).toEqual({ ok: false, reason: only })
  })

  it('goes on a receipt line too', () => {
    const onReceipt = { ...lists, onReceipt: true }
    expect(readCell('more', '!refund', onReceipt)).toMatchObject({ change: { refund: true } })
    expect(readCell('more', 'x', onReceipt)).toEqual({
      ok: false,
      reason: 'only $, ?, was:, period:, orig:, !refund and rate: go in More',
    })
  })
})

describe('the rate of a row', () => {
  const inDollars = { ...lists, currency: 'USD' as const, enteredDate: '2026-12-18' }
  const typed = { ...baseRow, rate: 19.5, rateTyped: true }

  it('is written in More only when it was typed, also when it equals the list', () => {
    expect(cellText({ ...typed, toFinish: true }, 'more', inDollars)).toBe('rate:19.5 ?')
    expect(cellText({ ...typed, rate: 19.2 }, 'more', inDollars)).toBe('rate:19.2')
    expect(cellText({ ...typed, rateTyped: false }, 'more', inDollars)).toBe('')
  })

  it('from the list is left as it is by a More with no rate, on a saved row', () => {
    const listed = { ...typed, rateTyped: false }
    expect(readCell('more', '?', inDollars, listed)).not.toHaveProperty('change.rate')
    expect(readCell('more', '?', { ...inDollars, onReceipt: true }, listed)).not.toHaveProperty(
      'change.rate',
    )
    expect(readCell('more', 'rate:19,5', inDollars, listed)).toMatchObject({
      change: { rate: 19.5 },
    })
    expect(readCell('more', '?', inDollars, typed)).toMatchObject({ change: { rate: null } })
  })

  it('is read from More, and a missing one asks for the one of the list', () => {
    expect(readCell('more', 'rate:19,5', inDollars)).toMatchObject({ change: { rate: 19.5 } })
    expect(readCell('more', '?', inDollars)).toMatchObject({ change: { rate: null } })
  })

  it.each([
    ['rate:0', 'a rate must be above zero'],
    ['rate:x', 'not a number, such as 19.5'],
    [
      'rate:19.5 rate:20',
      'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More',
    ],
  ])('is refused as %s in More', (text, reason) => {
    expect(readCell('more', text, inDollars)).toEqual({ ok: false, reason })
  })

  it('is refused in More of a row in the main currency', () => {
    expect(readCell('more', 'rate:19.5', lists)).toEqual({
      ok: false,
      reason: 'TMT is the main currency, so its rate is always 1',
    })
  })

  it('has a field of its own in the details, which cleared asks for the one of the list', () => {
    expect(cellText({ ...typed, rate: 19.2 }, 'rate', inDollars)).toBe('19.2')
    expect(readCell('rate', ' 19,5 ', inDollars)).toEqual({ ok: true, change: { rate: 19.5 } })
    expect(readCell('rate', '', inDollars)).toEqual({ ok: true, change: { rate: null } })
    expect(readCell('rate', '-1', inDollars)).toEqual({
      ok: false,
      reason: 'a rate must be above zero',
    })
  })
})

describe('a More cell with no `?`', () => {
  it('leaves "to finish" on a saved row with no category, and clears it on any other', () => {
    const toFinishOf = (row: typeof filed | GridRow) => {
      const reading = readCell('more', 'was:5', lists, row)
      return reading.ok && reading.change.toFinish
    }
    expect(toFinishOf(baseRow)).toBeUndefined()
    expect(toFinishOf(filed)).toBe(false)
    expect(toFinishOf({ ...baseRow, saved: false })).toBe(false)
  })
})

describe('the More cell of a receipt line', () => {
  const onReceipt = { ...lists, onReceipt: true }

  it('shows no date and no shop, which the receipt sets', () => {
    const row = {
      ...baseRow,
      date: '2026-12-01',
      shopId: 'ak-gaya',
      priceBeforeDiscount: -500,
      toFinish: true,
    }
    expect(cellText(row, 'more', { ...onReceipt, enteredDate: '2026-12-18' })).toBe('was:5.00 ?')
  })

  it('leaves the shop alone when it is changed', () => {
    expect(readCell('more', '? was:5', onReceipt)).toEqual({
      ok: true,
      change: {
        toFinish: true,
        priceBeforeDiscount: 500,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '', onReceipt, filed)).toEqual({
      ok: true,
      change: {
        toFinish: false,
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
  })

  it.each([
    ['shop:ak_gaya', 'set on the receipt'],
    ['? date:12-18', 'set on the receipt'],
  ])('refuses %s', (text, reason) => {
    expect(readCell('more', text, onReceipt)).toEqual({ ok: false, reason })
  })

  it('suggests no shops', () => {
    expect(typedName('more', 'shop:ak', onReceipt)).toBeUndefined()
    expect(typedName('more', 'shop:ak', lists)).toMatchObject({ list: 'shop', text: 'ak' })
  })
})

describe('the More cell with Event and Note folded into it', () => {
  const folded = { ...lists, folded: ['event', 'note'] as const }
  const onReceipt = { ...folded, onReceipt: true }
  const nothing = {
    eventId: null,
    note: '',
    toFinish: false,
    shopId: null,
    priceBeforeDiscount: null,
    periodStart: null,
    periodEnd: null,
    ...noOriginal,
    refund: false,
    rate: null,
  }

  it('shows them with their markers around what it holds else, the note last', () => {
    const row = {
      ...baseRow,
      eventId: 'ramadan',
      note: 'for school',
      shopId: 'ak-gaya',
      toFinish: true,
    }
    expect(cellText(row, 'more', folded)).toBe(
      '^Ramadan_2026 date:2026-12-18 shop:Ak_gaya ? ; for school',
    )
    expect(cellText(row, 'more', onReceipt)).toBe('^Ramadan_2026 ? ; for school')
    expect(cellText({ ...row, eventId: null, note: '' }, 'more', onReceipt)).toBe('?')
  })

  it('reads them beside the others, and clears each that is missing', () => {
    expect(
      readCell('more', '? ^ramadan_2026 shop:ak_gaya date:12-17 ; for shop:x; twice ', folded),
    ).toEqual({
      ok: true,
      change: {
        eventId: 'ramadan',
        note: 'for shop:x; twice',
        toFinish: true,
        shopId: 'ak-gaya',
        date: '2026-12-17',
        priceBeforeDiscount: null,
        periodStart: null,
        periodEnd: null,
        ...noOriginal,
        refund: false,
        rate: null,
      },
    })
    expect(readCell('more', '^ramadan_2026', folded, filed)).toEqual({
      ok: true,
      change: { ...nothing, eventId: 'ramadan' },
    })
    expect(readCell('more', ';airport', folded, filed)).toEqual({
      ok: true,
      change: { ...nothing, note: 'airport' },
    })
    expect(readCell('more', '', folded, filed)).toEqual({ ok: true, change: nothing })
  })

  it('takes a date and a shop on a receipt line only as words of the note', () => {
    expect(readCell('more', '^ramadan_2026 ; ask shop:bereket', onReceipt, filed)).toEqual({
      ok: true,
      change: { ...nothing, eventId: 'ramadan', note: 'ask shop:bereket', shopId: undefined },
    })
    expect(readCell('more', 'shop:ak_gaya ; x', onReceipt)).toEqual({
      ok: false,
      reason: 'set on the receipt',
    })
  })

  it('reads an unknown event and shop as new', () => {
    expect(readCell('more', '^Eid shop:Bereket', folded, filed)).toEqual({
      ok: true,
      change: {
        ...nothing,
        eventId: 'new:event:eid',
        shopId: 'new:shop:bereket',
        newNames: [
          { list: 'shop', name: 'Bereket', id: 'new:shop:bereket' },
          { list: 'event', name: 'Eid', id: 'new:event:eid' },
        ],
      },
    })
  })

  it('refuses what has no place in it', () => {
    const reason =
      'only $, ^, ?, date:, shop:, was:, period:, orig:, !refund, rate: and ; go in More'
    expect(readCell('more', '#home-ag', folded)).toEqual({ ok: false, reason })
  })

  it('refuses two events, and what does not go on a receipt line', () => {
    const two = { ...folded, events: [...lists.events, { id: 'eid', name: 'Eid' }] }
    expect(readCell('more', '^eid ^ramadan_2026', two)).toEqual({
      ok: false,
      reason: 'only one event goes here',
    })
    expect(readCell('more', 'x', onReceipt)).toEqual({
      ok: false,
      reason: 'only $, ^, ?, was:, period:, orig:, !refund, rate: and ; go in More',
    })
  })

  it('suggests events, and shops where they go, but nothing in the note', () => {
    const typed = typedName('more', '? ^ram', folded)
    expect(typed).toMatchObject({ list: 'event', text: 'ram' })
    expect(typed?.completed('Ramadan 2026')).toBe('? ^Ramadan_2026')
    expect(typedName('more', '^ramadan_2026 shop:ak', folded)).toMatchObject({ list: 'shop' })
    expect(typedName('more', '^ram', onReceipt)).toMatchObject({ list: 'event', text: 'ram' })
    expect(typedName('more', 'shop:ak', onReceipt)).toBeUndefined()
    expect(typedName('more', '; ^ram', folded)).toBeUndefined()
  })

  it('takes neither while they are columns', () => {
    const reason = 'only $, ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More'
    expect(readCell('more', '^ramadan_2026', lists)).toEqual({ ok: false, reason })
    expect(readCell('more', '; x', lists)).toEqual({ ok: false, reason })
    expect(typedName('more', '^ram', lists)).toBeUndefined()
  })
})

describe('the wallet in the More cell', () => {
  const inUse = {
    ...lists,
    wallets: [
      ...lists.wallets,
      { id: 'home', name: 'Home balance', currency: 'TMT' as const },
      { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
      { id: 'old', name: 'Old card', currency: 'TMT' as const, archived: 1 },
    ],
    enteredDate: '2026-12-18',
    walletInUseId: 'cash',
  }
  const inCash = { ...baseRow, categoryId: 'taxi' }
  const inHome = { ...inCash, walletId: 'home' }
  const read = (text: string, row = inCash) => readCell('more', text, inUse, row)

  it('shows only when it is not the one in use', () => {
    expect(cellText(inCash, 'more', inUse)).toBe('')
    expect(cellText({ ...inHome, toFinish: true }, 'more', inUse)).toBe('$Home_balance ?')
    expect(cellText(inHome, 'more', { ...inUse, walletInUseId: 'home' })).toBe('')
  })

  it('is read by its name or a start of it, in any place', () => {
    expect(read('? $home_balance')).toMatchObject({ change: { walletId: 'home', toFinish: true } })
    expect(read('$dol')).toMatchObject({ change: { walletId: 'dollars' } })
  })

  it('is the one in use when it is missing, and is no change to a row that is in it', () => {
    expect(read('?', inHome)).toMatchObject({ change: { walletId: 'cash' } })
    const reading = read('?')
    expect(reading.ok && reading.change).not.toHaveProperty('walletId')
  })

  it.each([
    ['$nowhere', 'no wallet'],
    ['$old_card', 'no wallet'],
    ['$ca', 'Cash or Card'],
    ['$', 'needs a wallet name'],
    ['$cash $home', 'only one wallet goes here'],
  ])('refuses %s', (text, reason) => {
    expect(read(text)).toEqual({ ok: false, reason })
  })

  it('stays an archived one that the row has', () => {
    const inOld = { ...inCash, walletId: 'old' }
    expect(read(`${cellText(inOld, 'more', inUse)} ?`, inOld)).toMatchObject({
      change: { walletId: 'old', toFinish: true },
    })
  })

  it('reads back as the same wallet when its name has _, also beside one with a space there', () => {
    const spaced = { id: 'spaced', name: 'my safe', currency: 'TMT' as const }
    const joined = { id: 'joined', name: 'my_safe', currency: 'TMT' as const }
    const only = { ...inUse, wallets: [...inUse.wallets, joined] }
    expect(readCell('more', '$My_safe', only, inCash)).toMatchObject({
      change: { walletId: 'joined' },
    })
    const both = { ...inUse, wallets: [...inUse.wallets, spaced, joined] }
    for (const walletId of ['spaced', 'joined']) {
      const row = { ...inCash, walletId }
      expect(readCell('more', `${cellText(row, 'more', both)} ?`, both, row)).toMatchObject({
        change: { walletId, toFinish: true },
      })
    }
    expect(readCell('more', '$my_safe', both, inCash)).toEqual({
      ok: false,
      reason: 'my safe or my_safe',
    })
  })

  it('gives the other words its currency', () => {
    expect(read('rate:19.5 $dollars')).toMatchObject({
      change: { walletId: 'dollars', rate: 19.5 },
    })
    expect(read('orig:5usd $dollars')).toEqual({
      ok: false,
      reason: 'the currency of the wallet',
    })
  })

  it('goes on a receipt line, and beside the event and the note of a folded grid', () => {
    const onReceipt = { ...inUse, onReceipt: true }
    expect(readCell('more', '$home', onReceipt, inCash)).toMatchObject({
      change: { walletId: 'home' },
    })
    const folded = { ...inUse, folded: ['event', 'note'] as const }
    const row = { ...inHome, eventId: 'ramadan', note: 'paid $5' }
    const text = cellText(row, 'more', folded)
    expect(text).toBe('$Home_balance ^Ramadan_2026 ; paid $5')
    expect(readCell('more', text, folded, row)).toMatchObject({
      change: { walletId: 'home', eventId: 'ramadan', note: 'paid $5' },
    })
  })

  it('is suggested, on a debt row too', () => {
    const typed = typedName('more', '? $home_b', inUse)!
    expect(typed).toMatchObject({ list: 'wallet', text: 'home b' })
    expect(typed.completed('Home balance')).toBe('? $Home_balance')
    expect(typedName('more', '$ca', { ...inUse, noShopOrEvent: true })?.list).toBe('wallet')
  })
})

describe('the columns of the grid', () => {
  it('leave out those that are folded, and keep the places of the others', () => {
    const fields = (folded: Folded) => shownColumns(folded).map(({ field }) => field)
    expect(fields([]).slice(-3)).toEqual(['event', 'note', 'more'])
    expect(fields(['event', 'note']).slice(-2)).toEqual(['tags', 'more'])
    expect(shownColumns(['event', 'note']).at(-1)).toEqual(shownColumns([]).at(-1))
  })
})

describe('the More cell with Tags and People folded into it', () => {
  const folded = { ...lists, folded: ['event', 'note', 'tags', 'people'] as const }
  const onReceipt = { ...folded, onReceipt: true }
  const row = {
    ...baseRow,
    personIds: ['my-wife', 'wife'],
    tagIds: ['home-ag'],
    eventId: 'ramadan',
    note: 'for @school',
    toFinish: true,
  }

  it('writes them as in the quick line, people first', () => {
    expect(cellText(row, 'more', onReceipt)).toBe(
      '@My_wife @Wife #home-ag ^Ramadan_2026 ? ; for @school',
    )
    expect(cellText(row, 'more', { ...onReceipt, folded: ['event', 'note', 'tags'] })).toBe(
      '#home-ag ^Ramadan_2026 ? ; for @school',
    )
  })

  it('reads its own text back to what is stored', () => {
    expect(readCell('more', cellText(row, 'more', onReceipt), onReceipt, row)).toMatchObject({
      ok: true,
      change: {
        personIds: ['my-wife', 'wife'],
        tagIds: ['home-ag'],
        eventId: 'ramadan',
        note: 'for @school',
        toFinish: true,
      },
    })
  })

  it('takes them in any place, and clears those that are missing', () => {
    expect(readCell('more', '#my_tag ? @wife #home-ag', onReceipt, row)).toMatchObject({
      change: { personIds: ['wife'], tagIds: ['my-tag', 'home-ag'], eventId: null, toFinish: true },
    })
    expect(readCell('more', '', onReceipt, row)).toMatchObject({
      change: { personIds: [], tagIds: [], eventId: null, note: '' },
    })
  })

  it('reads unknown ones as new', () => {
    expect(readCell('more', '@Ali #trip', onReceipt, row)).toMatchObject({
      change: {
        personIds: ['new:person:ali'],
        tagIds: ['new:tag:trip'],
        newNames: [made('person', 'Ali'), made('tag', 'trip')],
      },
    })
  })

  it('refuses people while they have a column, and says what goes in it', () => {
    const tagsOnly = { ...lists, folded: ['event', 'note', 'tags'] as const }
    expect(readCell('more', '@wife', tagsOnly)).toEqual({
      ok: false,
      reason:
        'only $, #, ^, ?, date:, shop:, was:, period:, orig:, !refund, rate: and ; go in More',
    })
    expect(readCell('more', 'x', onReceipt)).toEqual({
      ok: false,
      reason: 'only $, @, #, ^, ?, was:, period:, orig:, !refund, rate: and ; go in More',
    })
  })

  it('suggests them, but only while they are folded', () => {
    const typed = typedName('more', '? @my_w', onReceipt)
    expect(typed).toMatchObject({ list: 'person', text: 'my w' })
    expect(typed?.completed('My wife')).toBe('? @My_wife')
    expect(typedName('more', '@wife #ho', onReceipt)).toMatchObject({ list: 'tag', text: 'ho' })
    expect(
      typedName('more', '@wi', { ...lists, folded: ['event', 'note', 'tags'] }),
    ).toBeUndefined()
    const ofTransfer = { ...lists, folded: ['event', 'note', 'tags'] as const, noShopOrEvent: true }
    expect(typedName('more', '#ho', ofTransfer)).toMatchObject({ list: 'tag' })
  })

  it('does not take a tag away that the row got after its text was shown', () => {
    const shown = { ...row, tagIds: ['home-ag'] }
    const current = { ...row, tagIds: ['home-ag', 'my-tag'] }
    const reading = readCell('more', cellText(shown, 'more', onReceipt) + ' now', onReceipt, shown)
    expect(typedInMore(reading.ok ? reading.change : {}, shown, current, onReceipt)).toEqual({
      note: 'for @school now',
    })
  })
})

describe('a shop by its plain name, as on the slip', () => {
  it('reads and shows the name, with its spaces', () => {
    expect(readCell('shop name', ' ak gaya ', lists)).toEqual({
      ok: true,
      change: { shopId: 'ak-gaya' },
    })
    expect(readCell('shop name', '', lists)).toEqual({ ok: true, change: { shopId: null } })
    expect(cellText({ ...baseRow, shopId: 'ak-gaya' }, 'shop name', lists)).toBe('Ak gaya')
    expect(cellText(baseRow, 'shop name', lists)).toBe('')
  })

  it('reads an unknown one as new', () => {
    expect(readCell('shop name', 'Ak bazaar', lists)).toEqual({
      ok: true,
      change: {
        shopId: 'new:shop:ak bazaar',
        newNames: [{ list: 'shop', name: 'Ak bazaar', id: 'new:shop:ak bazaar' }],
      },
    })
  })

  it('suggests shops for the whole text', () => {
    const typed = typedName('shop name', 'ak g', lists)
    expect(typed).toMatchObject({ list: 'shop', text: 'ak g' })
    expect(typed?.completed('Ak gaya')).toBe('Ak gaya')
  })
})

describe('the printed total of a receipt', () => {
  it('is an amount above zero in the header wallet’s currency, or nothing', () => {
    expect(readCell('printed total', ' 125.50 ', lists)).toEqual({
      ok: true,
      change: { printedTotal: 12_550 },
    })
    expect(readCell('printed total', '', lists)).toEqual({
      ok: true,
      change: { printedTotal: null },
    })
    for (const text of ['0', '-5']) {
      expect(readCell('printed total', text, lists)).toEqual({
        ok: false,
        reason: 'must be above zero',
      })
    }
    expect(readCell('printed total', 'abc', lists).ok).toBe(false)
  })

  it('is written as it is read', () => {
    expect(cellText({ ...baseRow, printedTotal: 12_550 }, 'printed total', lists)).toBe('125.50')
    expect(cellText({ ...baseRow, printedTotal: null }, 'printed total', lists)).toBe('')
  })
})

describe('the discount on a receipt', () => {
  it('is a percent, with decimals too, or the paid total', () => {
    for (const [text, discount] of [
      ['10%', { percent: '10' }],
      [' 12,5 % ', { percent: '12.5' }],
      ['125.50', { paidTotal: 12_550 }],
      ['1 250', { paidTotal: 125_000 }],
      ['', null],
    ] as const) {
      expect(readCell('discount', text, lists)).toEqual({ ok: true, change: { discount } })
    }
  })

  it.each(['ten', '-10%', '%', '10%5'])('does not read %s', (text) => {
    expect(readCell('discount', text, lists)).toEqual({
      ok: false,
      reason: 'not a percent or a paid total, such as 10%',
    })
  })

  it('says when a paid total has too many decimals', () => {
    expect(readCell('discount', '12.555', lists)).toEqual({
      ok: false,
      reason: 'at most 2 decimals',
    })
  })

  it('is not stored, so its field shows nothing', () => {
    expect(cellText(baseRow, 'discount', lists)).toBe('')
  })
})

const kept = (change: object) => ({ ok: true, change })
const filled = (change: object) => ({ ...kept(change), unitFilled: true })
const refused = (reason: string) => ({ ok: false, reason })

describe('the item cell', () => {
  const usual = { unitId: 'unit-pack', sizeQuantity: 3000, sizeUnitId: 'kg' }
  const none = { unitId: null, sizeQuantity: null, sizeUnitId: null }
  const withProducts = {
    ...lists,
    items: [
      { id: 'potato', name: 'Potato' },
      { id: 'powder', name: 'Washing powder' },
    ],
    products: [
      { id: 'persil', name: 'Persil 3kg', itemId: 'powder', ...usual },
      { id: 'ariel', name: 'Ariel 4kg', itemId: 'powder', ...none },
    ],
    units: [
      { id: 'kg', name: 'kg' },
      { id: 'unit-pack', name: 'pack' },
    ],
    categories: [
      { id: 'food', name: 'Food' },
      { id: 'household', name: 'Household' },
      { id: 'laundry', name: 'Laundry' },
      { id: 'old', name: 'Old', archived: 1 },
    ],
    lastUsed: {
      lastCategories: { potato: 'food', powder: 'household' },
      lastProductCategories: { persil: 'laundry' },
      lastUnits: { potato: 'kg', powder: 'kg' },
    },
  }
  const full = { ...baseRow, categoryId: 'taxi', quantity: 1000, unitId: 'kg' }
  const change = (text: string, row: Partial<GridRow> = {}) => {
    const reading = readCell('item', text, withProducts, { ...full, ...row })
    return reading.ok ? reading.change : reading.reason
  }

  it('sets a product with its item, and leaves a category and a unit the row has', () => {
    expect(change(' persil 3KG ')).toEqual({ itemId: 'powder', productId: 'persil' })
  })

  it('sets an item, and clears a product of another item only', () => {
    expect(change('potato', { itemId: 'powder', productId: 'persil' })).toEqual({
      itemId: 'potato',
      productId: null,
    })
    expect(change('washing powder', { itemId: 'powder', productId: 'persil' })).toEqual({
      itemId: 'powder',
    })
  })

  it('clears the item and the product when it is empty, and fills nothing', () => {
    const row = { itemId: 'powder', productId: 'persil', categoryId: null, unitId: null }
    expect(change('', row)).toEqual({ itemId: null, productId: null })
  })

  it('fills a missing category of a row not saved yet from the product, else from its item', () => {
    const unsaved = { saved: false, categoryId: null }
    expect(change('persil 3kg', unsaved)).toMatchObject({ categoryId: 'laundry' })
    expect(change('ariel 4kg', unsaved)).toMatchObject({ categoryId: 'household' })
    expect(change('potato', unsaved)).toEqual({ itemId: 'potato', categoryId: 'food' })
  })

  it('leaves a missing category of a saved row, where it could turn the sign of the amount', () => {
    expect(change('potato', { categoryId: null })).toEqual({ itemId: 'potato' })
    expect(change('persil 3kg', { categoryId: null })).toEqual({
      itemId: 'powder',
      productId: 'persil',
    })
  })

  it('does not fill a category archived since', () => {
    const lastUsed = { ...withProducts.lastUsed, lastCategories: { potato: 'old', powder: 'old' } }
    const row = { ...full, saved: false, categoryId: null }
    expect(readCell('item', 'potato', { ...withProducts, lastUsed }, row)).toEqual({
      ok: true,
      change: { itemId: 'potato' },
    })
  })

  it('fills a missing unit of a row not saved yet, also before it has a quantity', () => {
    const unsaved = { saved: false, amount: null, quantity: null, unitId: null }
    expect(change('potato', unsaved)).toEqual({ itemId: 'potato', unitId: 'kg' })
    expect(change('persil 3kg', unsaved)).toEqual({
      itemId: 'powder',
      productId: 'persil',
      ...usual,
    })
    expect(change('persil 3kg', { ...unsaved, unitId: 'kg' })).not.toHaveProperty('unitId')
  })

  it('fills a missing unit of a saved row only when it has a quantity', () => {
    expect(change('potato', { unitId: null })).toEqual({ itemId: 'potato', unitId: 'kg' })
    expect(change('persil 3kg', { unitId: null })).toMatchObject(usual)
    expect(change('persil 3kg', { unitId: null, quantity: null })).not.toHaveProperty('unitId')
  })

  it('fills no unit from the item of a product that has no usual one', () => {
    expect(change('ariel 4kg', { unitId: null })).toEqual({ itemId: 'powder', productId: 'ariel' })
  })

  it('shows the product, else the item', () => {
    const row = { ...baseRow, itemId: 'powder' }
    expect(cellText({ ...row, productId: 'persil' }, 'item', withProducts)).toBe('Persil 3kg')
    expect(cellText(row, 'item', withProducts)).toBe('Washing powder')
  })
})

describe('the quantity cells', () => {
  const withUnits = {
    ...lists,
    units: [
      { id: 'kg', name: 'kg' },
      { id: 'unit-pack', name: 'pack' },
      { id: 'unit-box', name: 'box' },
      { id: 'unit-item', name: 'item' },
    ],
  }
  const nothing = { quantity: null, unitId: null, sizeQuantity: null, sizeUnitId: null }
  const packs = {
    quantity: 2000,
    unitId: 'unit-pack',
    sizeQuantity: 40_000,
    sizeUnitId: 'unit-item',
  }
  const kilos = { ...nothing, quantity: 1210, unitId: 'kg' }
  const texts = (row: object) =>
    (['qty', 'unit', 'quantity'] as const).map((field) =>
      cellText({ ...baseRow, ...row }, field, withUnits),
    )
  const size = (row: object) => cellText({ ...baseRow, ...row }, 'size', withUnits)
  const read = (field: Parameters<typeof readCell>[0], text: string, row = nothing as object) =>
    readCell(field, text, withUnits, { ...baseRow, ...row })

  it('reads a number in Qty and leaves the unit and the size', () => {
    expect(read('qty', ' 1,21 ', packs)).toEqual(kept({ quantity: 1210 }))
    expect(read('qty', 'x3', packs)).toEqual(kept({ quantity: 3000 }))
  })

  it.each(['2 pack (40 item)', 'x2 pack (40 item)', 'X2pack (40item)'])(
    'fills the unit and the size from %s in Qty',
    (text) => {
      expect(read('qty', text)).toEqual(kept(packs))
    },
  )

  it('drops the old size when the text in Qty has a unit and no size', () => {
    expect(read('qty', '1.21 kg', packs)).toEqual(kept(kilos))
  })

  it('clears the quantity, the unit and the size with an empty Qty', () => {
    expect(read('qty', '', packs)).toEqual(kept(nothing))
  })

  it.each([
    ['0', 'must be above zero'],
    ['1.2345', 'at most 3 decimals'],
    ['abc', 'not a quantity, such as 1.21 or 2 pack (40 item)'],
    ['2 bag', 'no unit'],
    ['2 pack soon', 'only a quantity and a price per unit go here, such as 2 pack (40 item) *150'],
    ['2 kg (40 item)', 'only a counted unit has a size'],
  ])('refuses "%s" in Qty', (text, reason) => {
    expect(read('qty', text)).toEqual(refused(reason))
  })

  it('reads the whole quantity in the details', () => {
    expect(read('quantity', '2 pack (40 item)')).toEqual(kept(packs))
    expect(read('quantity', '', packs)).toEqual(kept(nothing))
  })

  describe.each(['qty', 'quantity'] as const)('the usual unit and size in %s', (field) => {
    const usual = { unitId: 'unit-pack', sizeQuantity: 3000, sizeUnitId: 'kg' }
    const none = { unitId: null, sizeQuantity: null, sizeUnitId: null }
    const withUsual = {
      ...withUnits,
      products: [
        { id: 'persil', name: 'Persil 3kg', itemId: 'powder', ...usual },
        { id: 'ariel', name: 'Ariel 4kg', itemId: 'powder', ...none },
      ],
      lastUsed: {
        lastCategories: {},
        lastProductCategories: {},
        lastUnits: { potato: 'kg', powder: 'kg' },
      },
    }
    const typed = (row: Partial<GridRow>) =>
      readCell(field, '3', withUsual, { ...baseRow, ...nothing, ...row })

    it('leaves the unit and the size of a row that has a quantity, also when it has none', () => {
      expect(typed({ ...packs, itemId: 'potato' })).toEqual(kept({ quantity: 3000 }))
      expect(typed({ quantity: 1000, itemId: 'potato' })).toEqual(kept({ quantity: 3000 }))
    })

    it.each([true, false])(
      'fills the unit of a first quantity as the quick line, saved: %s',
      (saved) => {
        expect(typed({ saved, itemId: 'potato' })).toEqual(filled({ quantity: 3000, unitId: 'kg' }))
        expect(typed({ saved, itemId: 'powder', productId: 'persil' })).toEqual(
          filled({ quantity: 3000, ...usual }),
        )
        expect(typed({ saved, itemId: 'powder', productId: 'ariel' })).toEqual(
          kept({ quantity: 3000 }),
        )
        expect(typed({ saved, itemId: null })).toEqual(kept({ quantity: 3000 }))
      },
    )

    const persil = { itemId: 'powder', productId: 'persil' }
    const typedWhole = (text: string, row: Partial<GridRow>) =>
      readCell(field, text, withUsual, { ...baseRow, ...nothing, ...persil, ...row })
    const onePack = { quantity: 1000, unitId: 'unit-pack', sizeQuantity: null, sizeUnitId: null }

    it.each([true, false])(
      'gives a first quantity in the usual unit the usual size, saved: %s',
      (saved) => {
        expect(typedWhole('1 pack', { saved })).toEqual(kept({ ...onePack, ...usual }))
      },
    )

    it('gives it also to a unit that waits for its quantity', () => {
      const waiting = { ...usual, saved: false }
      expect(typedWhole('1 pack', waiting)).toEqual(kept({ ...onePack, ...usual }))
    })

    it('keeps a typed size, and gives another unit none', () => {
      expect(typedWhole('1 pack (5 kg)', {})).toEqual(
        kept({ ...onePack, sizeQuantity: 5000, sizeUnitId: 'kg' }),
      )
      expect(typedWhole('1 box', {})).toEqual(kept({ ...onePack, unitId: 'unit-box' }))
    })

    it('fills no size when a quantity that is there is edited', () => {
      const bought = { quantity: 2000, unitId: 'unit-pack' }
      expect(typedWhole('1 pack', bought)).toEqual(kept(onePack))
    })

    it('fills nothing for a product made just now, which the lists may not have yet', () => {
      expect(typed({ itemId: 'powder', productId: 'new' })).toEqual(kept({ quantity: 3000 }))
    })

    it('leaves a unit that waits for its quantity', () => {
      const waiting = { ...usual, saved: false, itemId: 'potato' }
      expect(typed(waiting)).toEqual(kept({ quantity: 3000 }))
    })
  })

  it('reads one unit, and a measure clears the size', () => {
    expect(read('unit', 'BOX', packs)).toEqual(kept({ unitId: 'unit-box' }))
    expect(read('unit', 'kg', packs)).toEqual(
      kept({ unitId: 'kg', sizeQuantity: null, sizeUnitId: null }),
    )
  })

  it('clears the unit and the size with an empty Unit, also on a row with no quantity', () => {
    const cleared = kept({ unitId: null, sizeQuantity: null, sizeUnitId: null })
    expect(read('unit', '', packs)).toEqual(cleared)
    expect(read('unit', '', { ...packs, quantity: null })).toEqual(cleared)
  })

  it('refuses a unit it does not know, and any unit on a row with no quantity', () => {
    expect(read('unit', 'bag', packs)).toEqual(refused('no unit'))
    expect(read('unit', 'kg')).toEqual(refused('needs a quantity on the row first'))
  })

  it.each(['3 kg', '(3 kg)', ' ( 3kg ) ', '3  kg'])('reads the size "%s" in Size', (text) => {
    expect(read('size', text, packs)).toEqual(kept({ sizeQuantity: 3000, sizeUnitId: 'kg' }))
  })

  it('removes the size with an empty Size, also on a row that can have none', () => {
    const removed = kept({ sizeQuantity: null, sizeUnitId: null })
    expect(read('size', '', packs)).toEqual(removed)
    expect(read('size', '', kilos)).toEqual(removed)
  })

  it.each([
    ['40', 'the size needs its own unit, such as (40 item)'],
    ['40 bag', 'no unit “bag”'],
    ['item', 'not a size, such as (40 item)'],
    ['0 item', 'must be above zero'],
  ])('refuses "%s" in Size', (text, reason) => {
    expect(read('size', text, packs)).toEqual(refused(reason))
  })

  it('refuses a size on a row with a measure or with no unit', () => {
    const reason = refused('needs a counted unit on the row first, such as pack')
    expect(read('size', '40 item', kilos)).toEqual(refused('only a counted unit has a size'))
    expect(read('size', '40 item', { ...nothing, quantity: 2000 })).toEqual(reason)
    expect(read('size', '40 item')).toEqual(reason)
  })

  it.each(['qty', 'quantity'] as const)(
    'works out the amount in %s from a price per unit after the quantity',
    (field) => {
      expect(read(field, '1.21 kg *9.62')).toEqual(kept({ ...kilos, amount: 1164 }))
      expect(read(field, '2 *100+50', packs)).toEqual(kept({ quantity: 2000, amount: 30_000 }))
      expect(read(field, '2 pack (40 item) *150')).toEqual(kept({ ...packs, amount: 30_000 }))
    },
  )

  it.each([
    ['2 kg *abc', 'not a number, such as 1840.50'],
    ['2 kg *0', 'must give an amount above zero'],
    ['2 kg *5 *6', 'only a quantity and a price per unit go here, such as 2 pack (40 item) *150'],
  ])('refuses “%s” in Qty', (text, reason) => {
    expect(read('qty', text)).toEqual(refused(reason))
  })

  it('does not take a price per unit in the amount', () => {
    expect(read('amount', '*9.62', kilos)).toEqual(refused('not a number, such as 1840.50'))
  })

  it('shows the number and the unit in their cells, and the whole in the details', () => {
    expect(texts(packs)).toEqual(['2', 'pack', '2 pack (40 item)'])
    expect(texts(nothing)).toEqual(['', '', ''])
    expect(texts(kilos)).toEqual(['1.21', 'kg', '1.21 kg'])
  })

  it('shows the size in its own cell, without the brackets', () => {
    expect(size(packs)).toBe('40 item')
    expect(size(kilos)).toBe('')
    expect(size(nothing)).toBe('')
  })

  it.each([
    ['qty', '2 pa', 'pa', '2 pack'],
    ['qty', 'x2pa', 'pa', 'x2pack'],
    ['qty', '2 box (40 it', 'it', '2 box (40 pack)'],
    ['qty', '2 box (40 it)', 'it', '2 box (40 pack)'],
    ['quantity', '2 pa', 'pa', '2 pack'],
    ['unit', 'pa', 'pa', 'pack'],
    ['size', '40 it', 'it', '40 pack'],
    ['size', '(40it', 'it', '(40pack)'],
  ] as const)('suggests units in %s for "%s"', (field, text, name, completed) => {
    const typed = typedName(field, text, withUnits)
    expect(typed).toMatchObject({ list: 'unit', text: name })
    expect(typed!.completed('pack')).toBe(completed)
  })

  it.each([
    ['qty', '2'],
    ['qty', 'pa'],
    ['qty', '2 kg pa'],
    ['size', '40'],
    ['size', 'it'],
  ] as const)('suggests nothing in %s for "%s"', (field, text) => {
    expect(typedName(field, text, withUnits)).toBeUndefined()
  })
})

describe('the cells of a debt transaction', () => {
  const lent = { ...baseRow, categoryId: 'debt', amount: -50_000, personIds: ['wife'] }

  it('hold the amount with its sign', () => {
    expect(cellText(lent, 'amount', lists)).toBe('-500.00')
    expect(cellText({ ...lent, amount: 50_000 }, 'amount', lists)).toBe('+500.00')
  })

  it.each([
    ['-700', { amount: 70_000, direction: 'out' }],
    ['−700', { amount: 70_000, direction: 'out' }],
    ['+200.50', { amount: 20_050, direction: 'in' }],
  ])('read the sign of %s as the direction', (text, change) => {
    expect(readCell('amount', text, lists, lent)).toEqual({ ok: true, change })
  })

  it.each([
    ['500', 'needs a sign: -500 is money out, +500 is money in'],
    ['', 'a saved amount cannot be cleared'],
    ['-0', 'must be above zero'],
    ['-200+300', 'one amount after the sign, not a sum'],
    ['+300−200', 'one amount after the sign, not a sum'],
    ['-five', 'not a number, such as 1840.50'],
    ['-1.234', 'at most 2 decimals'],
  ])('refuse the amount “%s”', (text, reason) => {
    expect(readCell('amount', text, lists, lent)).toEqual({ ok: false, reason })
  })

  it('suggest no shop and no event in More', () => {
    const folded = { ...lists, folded: ['event', 'note'] as const }
    expect(typedName('more', '^ram', { ...folded, noShopOrEvent: true })).toBeUndefined()
    expect(typedName('more', 'shop:ak', { ...folded, noShopOrEvent: true })).toBeUndefined()
  })

  it('hold exactly one person', () => {
    expect(readCell('people', '@my_wife', lists, lent)).toEqual({
      ok: true,
      change: { personIds: ['my-wife'] },
    })
    const reason = 'a debt transaction has exactly one person'
    expect(readCell('people', '', lists, lent)).toEqual({ ok: false, reason })
    expect(readCell('people', '@wife @my_wife', lists, lent)).toEqual({ ok: false, reason })
    expect(readCell('people', '#gift', lists, lent)).toEqual({
      ok: false,
      reason: 'only @ people go here',
    })
  })
})

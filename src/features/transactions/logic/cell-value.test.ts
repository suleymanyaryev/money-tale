import { describe, expect, it } from 'vitest'
import { cellText, readCell, typedName, type GridRow } from './cell-value'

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
  units: [],
  products: [],
}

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
    expect(readCell('more', '?', lists)).toEqual({
      ok: true,
      change: { toFinish: true, shopId: null, priceBeforeDiscount: null },
    })
    expect(readCell('more', 'date:12-17', lists)).toEqual({
      ok: true,
      change: { date: '2026-12-17', toFinish: false, shopId: null, priceBeforeDiscount: null },
    })
    expect(readCell('more', '? date:2026-12-17', lists)).toEqual({
      ok: true,
      change: { date: '2026-12-17', toFinish: true, shopId: null, priceBeforeDiscount: null },
    })
    expect(readCell('more', '', lists)).toEqual({
      ok: true,
      change: { toFinish: false, shopId: null, priceBeforeDiscount: null },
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

  it("refuses an unknown name with the reader's own reason", () => {
    expect(readCell('people', '@wife @ali', lists)).toEqual({
      ok: false,
      reason: 'No person “ali”. Pick one, or choose Create …',
    })
    expect(readCell('tags', '#-home-ag', lists)).toEqual({
      ok: false,
      reason: 'Only a quick line of an open receipt can drop a tag.',
    })
    expect(typedName('tags', '#-ho', lists)).toBeUndefined()
    expect(readCell('tags', '#work', lists)).toEqual({
      ok: false,
      reason: 'No tag “work”. Pick one, or choose Create …',
    })
    expect(readCell('event', '^eid', lists)).toEqual({
      ok: false,
      reason: 'No event “eid”. Pick one, or choose Create …',
    })
    expect(readCell('shop', 'shop:bereket', lists)).toEqual({
      ok: false,
      reason: 'No shop “bereket”. Pick one, or choose Create …',
    })
    expect(readCell('people', '@', lists)).toMatchObject({ ok: false })
  })

  it("takes only the cell's own marker, and says which one goes there", () => {
    expect(readCell('people', '#home-ag', lists)).toEqual({
      ok: false,
      reason: 'Only @ people go here.',
    })
    expect(readCell('people', '@wife #home-ag', lists)).toEqual({
      ok: false,
      reason: 'Only @ people go here.',
    })
    expect(readCell('tags', '@wife', lists)).toEqual({
      ok: false,
      reason: 'Only # tags go here.',
    })
    expect(readCell('event', 'shop:ak_gaya', lists)).toEqual({
      ok: false,
      reason: 'Only ^ events go here.',
    })
    expect(readCell('shop', '^ramadan_2026', lists)).toEqual({
      ok: false,
      reason: 'Only shop: goes here.',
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
      reason: 'Only @ people go here.',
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
      reason: 'Only one event goes here.',
    })
  })

  it('reads shop:Name in the More cell beside ? and date:, and clears the shop when it is missing', () => {
    expect(readCell('more', 'shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: { toFinish: false, shopId: 'ak-gaya', priceBeforeDiscount: null },
    })
    expect(readCell('more', '? date:12-17 shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: { date: '2026-12-17', toFinish: true, shopId: 'ak-gaya', priceBeforeDiscount: null },
    })
    expect(readCell('more', '?', lists)).toEqual({
      ok: true,
      change: { toFinish: true, shopId: null, priceBeforeDiscount: null },
    })
  })

  it('reads was: in the More cell beside the others, and clears the price when it is missing', () => {
    expect(readCell('more', 'was:210', lists)).toEqual({
      ok: true,
      change: { toFinish: false, shopId: null, priceBeforeDiscount: 21_000 },
    })
    expect(readCell('more', 'was:210,5 ? date:12-17 shop:ak_gaya', lists)).toEqual({
      ok: true,
      change: {
        date: '2026-12-17',
        toFinish: true,
        shopId: 'ak-gaya',
        priceBeforeDiscount: 21_050,
      },
    })
    expect(readCell('more', '?', lists)).toMatchObject({ change: { priceBeforeDiscount: null } })
  })

  it.each([
    ['was:', 'Type the price before discount after was:.'],
    ['was:cheap', 'Type a number, such as 1840.50.'],
    ['was:210.123', 'Use at most 2 decimals.'],
    ['was:210 was:220', 'Only ?, date:, shop: and was: go in More.'],
    ['-10%', 'Only ?, date:, shop: and was: go in More.'],
  ])('refuses %s in the More cell', (text, reason) => {
    expect(readCell('more', text, lists)).toEqual({ ok: false, reason })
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
      reason: 'Type a number, such as 1840.50.',
    })
  })

  it('refuses an unknown shop, or two different shops, in the More cell', () => {
    expect(readCell('more', 'shop:bereket', lists)).toEqual({
      ok: false,
      reason: 'No shop “bereket”. Pick one, or choose Create …',
    })
    const two = { ...lists, shops: [...lists.shops, { id: 'bereket', name: 'Bereket' }] }
    expect(readCell('more', 'shop:ak_gaya shop:bereket', two)).toEqual({
      ok: false,
      reason: 'Only one shop goes here.',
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

  it('writes the price before discount unsigned, with was: in More', () => {
    const discounted = { ...row, priceBeforeDiscount: -21_000 }
    expect(cellText(discounted, 'before discount', lists)).toBe('210.00')
    expect(cellText(row, 'before discount', lists)).toBe('')
    expect(cellText({ ...discounted, toFinish: true }, 'more', lists)).toBe(
      'date:2026-12-18 shop:Ak_gaya was:210.00 ?',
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
    expect(cellText(row, 'more', { ...onReceipt, batchDate: '2026-12-18' })).toBe('was:5.00 ?')
  })

  it('leaves the shop alone when it is changed', () => {
    expect(readCell('more', '? was:5', onReceipt)).toEqual({
      ok: true,
      change: { toFinish: true, priceBeforeDiscount: 500 },
    })
    expect(readCell('more', '', onReceipt)).toEqual({
      ok: true,
      change: { toFinish: false, priceBeforeDiscount: null },
    })
  })

  it.each([
    ['shop:ak_gaya', 'The shop is set on the receipt.'],
    ['? date:12-18', 'The date is set on the receipt.'],
  ])('refuses %s', (text, reason) => {
    expect(readCell('more', text, onReceipt)).toEqual({ ok: false, reason })
  })

  it('suggests no shops', () => {
    expect(typedName('more', 'shop:ak', onReceipt)).toBeUndefined()
    expect(typedName('more', 'shop:ak', lists)).toMatchObject({ list: 'shop', text: 'ak' })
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

  it('says how to make an unknown one', () => {
    expect(readCell('shop name', 'bazaar', lists)).toEqual({
      ok: false,
      reason: 'No shop “bazaar”. Pick one, or choose Create “bazaar”.',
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
        reason: 'Type an amount above zero.',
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
      reason: 'Type a percent, such as 10%, or the paid total.',
    })
  })

  it('says when a paid total has too many decimals', () => {
    expect(readCell('discount', '12.555', lists)).toEqual({
      ok: false,
      reason: 'Use at most 2 decimals.',
    })
  })

  it('is not stored, so its field shows nothing', () => {
    expect(cellText(baseRow, 'discount', lists)).toBe('')
  })
})

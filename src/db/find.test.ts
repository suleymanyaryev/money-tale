import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findQuery, readCsvRows, type Filter } from './find'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import { listedByIdsQuery } from './transaction-queries'
import { addTransaction, changeTransaction, type TransactionDraft } from './transactions'
import { addTransfer, type TransferDraft } from './transfers'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function insert(table: string, row: Record<string, string | number | null>) {
  const names = Object.keys(row)
  await tx.execute(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
    Object.values(row),
  )
}

beforeEach(async () => {
  tx = testDb()
  await insert('data_settings', { id: 'main_currency', value: 'TMT' })
  for (const id of ['cash', 'card']) {
    await insert('wallets', { id, name: id, currency: 'TMT', opening_balance: 0, archived: 0 })
  }
  for (const [id, parentId] of [
    ['food', null],
    ['cafe', 'food'],
    ['taxi', null],
  ] as const) {
    await insert('categories', { id, name: id, kind: 'expense', parent_id: parentId, archived: 0 })
  }
  for (const id of ['transfer', 'commission']) {
    await insert('categories', { id, name: id, kind: null, parent_id: null, archived: 0 })
  }
  await insert('items', { id: 'cheese', name: 'Peýnir', parent_id: null })
  await insert('items', { id: 'labneh', name: 'Labneh', parent_id: 'cheese' })
  await insert('items', { id: 'powder', name: 'Washing powder', parent_id: null })
  await insert('products', { id: 'persil', name: 'Persil Ýumşak 3kg', item_id: 'powder' })
  await insert('people', { id: 'wife', name: 'Wife' })
  await insert('people', { id: 'father', name: 'Father' })
  await insert('tags', { id: 'home-ag', name: 'home-ag' })
  await insert('tags', { id: 'gift', name: 'gift' })
  for (const id of ['ramadan', 'wedding']) {
    await insert('events', { id, name: id })
  }
  for (const id of ['ak-gaya', 'bazaar']) {
    await insert('shops', { id, name: id })
  }
})

/** Adds a transaction and gives its id. */
async function add(extra: Partial<TransactionDraft> = {}) {
  const { id } = await addTransaction({
    date: '2026-12-18',
    walletId: 'cash',
    amount: 1500,
    categoryId: 'taxi',
    itemId: null,
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: [],
    note: '',
    toFinish: false,
    ...extra,
  })
  return id
}

async function find(...filters: Filter[]) {
  const { sql, parameters } = findQuery(filters).compile()
  const rows = await tx.getAll<{ id: string }>(sql, [...parameters])
  return rows.map(({ id }) => id)
}

const text = (value: string): Filter => ({ field: 'text', value })

describe('each filter alone', () => {
  it('finds nothing with no filter', async () => {
    await add()
    expect(await find()).toEqual([])
  })

  it.each<[Filter, Partial<TransactionDraft>, Partial<TransactionDraft>]>([
    [{ field: 'wallet', value: 'card' }, { walletId: 'card' }, { walletId: 'cash' }],
    [{ field: 'category', value: 'cafe' }, { categoryId: 'cafe' }, { categoryId: 'food' }],
    [{ field: 'item', value: 'labneh' }, { itemId: 'labneh' }, { itemId: 'cheese' }],
    [{ field: 'event', value: 'ramadan' }, { eventId: 'ramadan' }, { eventId: 'wedding' }],
    [{ field: 'shop', value: 'bazaar' }, { shopId: 'bazaar' }, { shopId: 'ak-gaya' }],
    [
      { field: 'person', value: 'wife' },
      { personIds: ['father', 'wife'] },
      { personIds: ['father'] },
    ],
    [{ field: 'tag', value: 'gift' }, { tagIds: ['home-ag', 'gift'] }, { tagIds: ['home-ag'] }],
    [{ field: 'finish', value: 'yes' }, { toFinish: true }, { toFinish: false }],
    [{ field: 'text', value: 'door' }, { note: 'paid at the door' }, { note: 'paid' }],
  ])('finds by %j', async (filter, matching, other) => {
    const id = await add(matching)
    await add(other)
    await add()
    expect(await find(filter)).toEqual([id])
  })

  it('includes the children of a parent category and of a parent item', async () => {
    const parent = await add({ date: '2026-12-02', categoryId: 'food', itemId: 'cheese' })
    const child = await add({ date: '2026-12-01', categoryId: 'cafe', itemId: 'labneh' })
    await add({ itemId: 'powder' })
    expect(await find({ field: 'category', value: 'food' })).toEqual([parent, child])
    expect(await find({ field: 'item', value: 'cheese' })).toEqual([parent, child])
  })

  it('leaves out the lines with no category', async () => {
    await add({ categoryId: null })
    expect(await find({ field: 'category', value: 'food' })).toEqual([])
  })
})

it('finds a line to finish until its mark is cleared, also with a category', async () => {
  const id = await add({ categoryId: null })
  const toFinish: Filter = { field: 'finish', value: 'yes' }
  expect(await find(toFinish)).toEqual([id])
  await changeTransaction(id, { categoryId: 'taxi' })
  expect(await find(toFinish)).toEqual([id])
  await changeTransaction(id, { toFinish: false })
  expect(await find(toFinish)).toEqual([])
})

describe('text', () => {
  it.each([
    ['täze', 'Täze ýyl üçin'],
    ['TÄZE ÝYL', 'täze ýyl üçin'],
    ['ГОСТЕЙ', 'для гостей'],
    ['для', 'ДЛЯ ГОСТЕЙ'],
    ['ёлка', 'Ёлка'],
    ['şäher', 'ŞÄHER'],
  ])('finds %s in %s, whatever the letter case', async (typed, note) => {
    const id = await add({ note })
    expect(await find(text(typed))).toEqual([id])
  })

  it('looks in the name of the item and of the product', async () => {
    const cheese = await add({ itemId: 'cheese' })
    const persil = await add({ itemId: null, productId: 'persil' })
    expect(await find(text('PEÝNIR'))).toEqual([cheese])
    expect(await find(text('ýumşak'))).toEqual([persil])
  })

  it('needs every word, spread over the note, the item and the product', async () => {
    const id = await add({ productId: 'persil', note: 'half price' })
    await add({ note: 'half' })
    expect(await find(text('half washing 3kg'))).toEqual([id])
    expect(await find(text('half washing 5kg'))).toEqual([])
  })

  it('does not find a word made of the end of the item and the start of the note', async () => {
    await add({ itemId: 'labneh', note: 'atlas' })
    expect(await find(text('hat'))).toEqual([])
  })

  it('reads % and _ as they are', async () => {
    await add({ note: 'half off' })
    const id = await add({ note: '50% off' })
    expect(await find(text('0% off'))).toEqual([id])
    expect(await find(text('h_lf'))).toEqual([])
  })
})

describe('dates', () => {
  it.each<[string, Filter[], string[]]>([
    ['from a day', [{ field: 'from', value: '2026-10-15' }], ['2026-11-01', '2026-10-15']],
    [
      'from a month, which means its first day',
      [{ field: 'from', value: '2026-10' }],
      ['2026-11-01', '2026-10-15', '2026-10-01'],
    ],
    [
      'to a day',
      [{ field: 'to', value: '2026-10-01' }],
      ['2026-10-01', '2026-09-30', '2026-02-28'],
    ],
    [
      'to a month, which means its last day',
      [{ field: 'to', value: '2026-09' }],
      ['2026-09-30', '2026-02-28'],
    ],
    ['to a short month', [{ field: 'to', value: '2026-02' }], ['2026-02-28']],
    [
      'between two, both included',
      [
        { field: 'from', value: '2026-09-30' },
        { field: 'to', value: '2026-10-01' },
      ],
      ['2026-10-01', '2026-09-30'],
    ],
  ])('finds %s', async (_, filters, days) => {
    const idOf = new Map<string, string>()
    for (const date of ['2026-02-28', '2026-09-30', '2026-10-01', '2026-10-15', '2026-11-01']) {
      idOf.set(date, await add({ date }))
    }
    expect(await find(...filters)).toEqual(days.map((day) => idOf.get(day)))
  })
})

describe('amounts', () => {
  it('are inclusive, and compared without the sign', async () => {
    await insert('categories', { id: 'salary', name: 'salary', kind: 'income', archived: 0 })
    const below = await add({ date: '2026-12-05', amount: 4999 })
    const spent = await add({ date: '2026-12-04', amount: 5000 })
    const earned = await add({ date: '2026-12-03', amount: 7550, categoryId: 'salary' })
    const above = await add({ date: '2026-12-02', amount: 7551 })
    expect(await find({ field: 'min', value: '50' })).toEqual([spent, earned, above])
    expect(await find({ field: 'max', value: '75.5' })).toEqual([below, spent, earned])
    expect(await find({ field: 'max', value: '75,50' })).toEqual([below, spent, earned])
    expect(await find({ field: 'min', value: '50' }, { field: 'max', value: '75.50' })).toEqual([
      spent,
      earned,
    ])
  })

  it('are in the currency of the own wallet of each transaction', async () => {
    await insert('wallets', { id: 'usd', name: 'usd', currency: 'USD', archived: 0 })
    const manat = await add({ date: '2026-12-02', amount: 5000 })
    const dollars = await add({ date: '2026-12-01', walletId: 'usd', amount: 5000, rate: 19.5 })
    await add({ walletId: 'usd', amount: 4999, rate: 19.5 })
    expect(await find({ field: 'min', value: '50' })).toEqual([manat, dollars])
  })
})

describe('a period', () => {
  it.each([
    ['2026-10', ['one month', 'around']],
    ['2026-09', ['around']],
    ['2026-06', ['around', 'ends in June']],
    ['2026-10..2026-12', ['one month', 'around']],
    ['2026-01..2026-06', ['around', 'ends in June']],
    ['2025-01..2027-12', ['one month', 'around', 'ends in June']],
    ['2026-12', []],
    ['2025-10', []],
  ])('of %s finds what shares a month with it', async (value, notes) => {
    const noteOf = new Map<string, string>()
    for (const [note, date, periodStart, periodEnd] of [
      ['one month', '2026-12-04', '2026-10', '2026-10'],
      ['around', '2026-12-03', '2026-06', '2026-11'],
      ['ends in June', '2026-12-02', '2026-02', '2026-06'],
      ['none', '2026-10-01', null, null],
    ] as const) {
      noteOf.set(await add({ note, date, periodStart, periodEnd }), note)
    }
    const found = await find({ field: 'period', value })
    expect(found.map((id) => noteOf.get(id))).toEqual(notes)
  })
})

describe('filters together', () => {
  it('matches any value of one field', async () => {
    const taxi = await add({ date: '2026-12-02' })
    const cafe = await add({ date: '2026-12-01', categoryId: 'cafe' })
    await add({ categoryId: 'food' })
    expect(
      await find({ field: 'category', value: 'taxi' }, { field: 'category', value: 'cafe' }),
    ).toEqual([taxi, cafe])
  })

  it('needs every field to match', async () => {
    const id = await add({ note: 'to the airport', tagIds: ['home-ag'] })
    await add({ note: 'to the airport' })
    await add({ tagIds: ['home-ag'] })
    expect(await find({ field: 'tag', value: 'home-ag' }, text('airport'))).toEqual([id])
  })

  it('combines all fields', async () => {
    const all: Partial<TransactionDraft> = {
      walletId: 'card',
      categoryId: 'cafe',
      itemId: 'labneh',
      personIds: ['wife'],
      tagIds: ['gift'],
      eventId: 'ramadan',
      shopId: 'bazaar',
      note: 'evening',
      toFinish: true,
      periodStart: '2026-10',
      periodEnd: '2026-10',
    }
    const id = await add(all)
    await add({ ...all, shopId: 'ak-gaya' })
    await add({ ...all, personIds: [] })
    await add({ ...all, toFinish: false })
    await add({ ...all, amount: 1501 })
    await add({ ...all, amount: 1499 })
    await add({ ...all, date: '2026-12-17' })
    await add({ ...all, date: '2026-12-19' })
    await add({ ...all, periodStart: '2026-11', periodEnd: '2026-11' })
    expect(
      await find(
        text('evening'),
        text('morning'),
        { field: 'wallet', value: 'card' },
        { field: 'category', value: 'food' },
        { field: 'item', value: 'cheese' },
        { field: 'person', value: 'wife' },
        { field: 'tag', value: 'gift' },
        { field: 'event', value: 'ramadan' },
        { field: 'shop', value: 'bazaar' },
        { field: 'finish', value: 'yes' },
        { field: 'from', value: '2026-12-18' },
        { field: 'to', value: '2026-12-18' },
        { field: 'min', value: '15' },
        { field: 'max', value: '15' },
        { field: 'period', value: '2026-10' },
      ),
    ).toEqual([id])
  })
})

async function transfer(extra: Partial<TransferDraft> = {}) {
  const { out, into, fee } = await addTransfer({
    date: '2026-12-18',
    fromWalletId: 'cash',
    toWalletId: 'card',
    amountOut: 5000,
    tagIds: [],
    note: '',
    ...extra,
  })
  return { out: out.id, into: into.id, fee: fee?.id }
}

describe('a transfer', () => {
  it('is found through the wallet of either half, by that half', async () => {
    const { out, into } = await transfer()
    expect(await find({ field: 'wallet', value: 'cash' })).toEqual([out])
    expect(await find({ field: 'wallet', value: 'card' })).toEqual([into])
    expect(
      await find({ field: 'wallet', value: 'cash' }, { field: 'wallet', value: 'card' }),
    ).toEqual([into, out])
  })

  it('is found by its tag and its note, without its fee', async () => {
    const { out, into } = await transfer({ tagIds: ['gift'], note: 'for rent', fee: 100 })
    expect(await find({ field: 'tag', value: 'gift' })).toEqual([into, out])
    expect(await find(text('rent'))).toEqual([into, out])
  })

  it('is found with its fee, and the fee without it', async () => {
    const { out, fee } = await transfer({ fee: 100 })
    const commission: Filter = { field: 'category', value: 'commission' }
    expect(await find({ field: 'wallet', value: 'cash' })).toEqual([fee, out])
    expect(await find(commission)).toEqual([fee])
  })
})

it('gives what the total needs of every match', async () => {
  await insert('wallets', {
    id: 'usd',
    name: 'usd',
    currency: 'USD',
    opening_balance: 0,
    archived: 0,
  })
  const id = await add({ walletId: 'usd', refund: true, rate: 19.5 })
  const { sql, parameters } = findQuery([{ field: 'wallet', value: 'usd' }]).compile()
  expect(await tx.getAll(sql, [...parameters])).toEqual([
    {
      id,
      date: '2026-12-18',
      walletId: 'usd',
      amount: 1500,
      rate: 19.5,
      categoryId: 'taxi',
      transferId: null,
      refund: 1,
    },
  ])
})

describe('the order', () => {
  it('has the newest day first, over all dates, and the latest entered first in a day', async () => {
    const wallet: Filter = { field: 'wallet', value: 'cash' }
    const old = await add({ date: '2024-02-01' })
    const first = await add({ date: '2026-12-18' })
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', ['2026', first])
    const second = await add({ date: '2026-12-18' })
    expect(await find(wallet)).toEqual([second, first, old])

    const { sql, parameters } = listedByIdsQuery([old, second, first]).compile()
    const rows = await tx.getAll<{ id: string }>(sql, [...parameters])
    expect(rows.map(({ id }) => id)).toEqual([second, first, old])
  })
})

describe('the rows of the CSV file', () => {
  const rowsOf = (...filters: Filter[]) => readCsvRows(filters)
  const everything: Filter = { field: 'from', value: '2026-01' }

  it('has a name for every id, the parent category, and the people and tags of a row', async () => {
    await insert('units', { id: 'pack', name: 'pack' })
    await insert('units', { id: 'kg', name: 'kg' })
    await add({
      walletId: 'card',
      categoryId: 'cafe',
      itemId: 'powder',
      productId: 'persil',
      quantity: 2000,
      unitId: 'pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
      personIds: ['wife', 'father'],
      tagIds: ['home-ag', 'gift'],
      eventId: 'ramadan',
      shopId: 'bazaar',
      note: 'for the house',
      toFinish: true,
      originalAmount: 500,
      originalCurrency: 'USD',
    })
    expect(await rowsOf(everything)).toEqual([
      {
        date: '2026-12-18',
        wallet: 'card',
        amount: -1500,
        currency: 'TMT',
        category: 'cafe',
        parentCategory: 'food',
        item: 'Washing powder',
        product: 'Persil Ýumşak 3kg',
        quantity: 2000,
        unit: 'pack',
        size: 3000,
        sizeUnit: 'kg',
        people: '["Father","Wife"]',
        tags: '["gift","home-ag"]',
        event: 'ramadan',
        shop: 'bazaar',
        note: 'for the house',
        toFinish: 1,
        periodStart: null,
        periodEnd: null,
        originalAmount: -500,
        originalCurrency: 'USD',
        rate: 1,
        receiptId: null,
        transferId: null,
      },
    ])
  })

  it('has both halves of a transfer and its fee, which share the transfer id', async () => {
    await addTransfer({
      date: '2026-12-18',
      fromWalletId: 'card',
      toWalletId: 'cash',
      amountOut: 100_000,
      fee: 1000,
      tagIds: [],
      note: '',
    })
    const rows = await rowsOf(everything)
    expect(rows.map(({ wallet, amount, category }) => [wallet, amount, category])).toEqual(
      expect.arrayContaining([
        ['card', -100_000, 'transfer'],
        ['cash', 100_000, 'transfer'],
        ['card', -1000, 'commission'],
      ]),
    )
    expect(rows).toHaveLength(3)
    expect(new Set(rows.map(({ transferId }) => transferId)).size).toBe(1)
    expect(rows[0]!.transferId).toBeTruthy()
  })

  it('has every match of the filters in the order of the list, and nothing with no filter', async () => {
    await add({ date: '2026-12-01', note: 'first' })
    const earlier = await add({ date: '2026-12-18', note: 'earlier that day' })
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', ['2026', earlier])
    await add({ date: '2026-12-18', note: 'last' })
    await add({ date: '2025-12-31', note: 'before' })
    const found = await rowsOf(everything)
    expect(found.map(({ note }) => note)).toEqual(['last', 'earlier that day', 'first'])
    expect(await rowsOf()).toEqual([])
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findQuery, type Filter } from './find'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import { addTransaction, listedByIdsQuery, type TransactionDraft } from './transactions'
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
    }
    const id = await add(all)
    await add({ ...all, shopId: 'ak-gaya' })
    await add({ ...all, personIds: [] })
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
    ).toEqual([out, into])
  })

  it('is found by its tag and its note, without its fee', async () => {
    const { out, into } = await transfer({ tagIds: ['gift'], note: 'for rent', fee: 100 })
    expect(await find({ field: 'tag', value: 'gift' })).toEqual([out, into])
    expect(await find(text('rent'))).toEqual([out, into])
  })

  it('is found with its fee, and the fee without it', async () => {
    const { out, fee } = await transfer({ fee: 100 })
    const commission: Filter = { field: 'category', value: 'commission' }
    expect(await find({ field: 'wallet', value: 'cash' })).toEqual([out, fee])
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
  it('has the newest day first, over all dates, and a day in entering order', async () => {
    const wallet: Filter = { field: 'wallet', value: 'cash' }
    const old = await add({ date: '2024-02-01' })
    const first = await add({ date: '2026-12-18' })
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', ['2026', first])
    const second = await add({ date: '2026-12-18' })
    expect(await find(wallet)).toEqual([first, second, old])

    const { sql, parameters } = listedByIdsQuery([old, second, first]).compile()
    const rows = await tx.getAll<{ id: string }>(sql, [...parameters])
    expect(rows.map(({ id }) => id)).toEqual([first, second, old])
  })
})

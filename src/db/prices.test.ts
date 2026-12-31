import { beforeEach, expect, it, vi } from 'vitest'
import type { WriteTx } from './migrations'
import { itemPurchasesQuery } from './prices'
import { testDb } from './test-db'
import { addTransaction, type TransactionDraft } from './transactions'
import { addTransfer } from './transfers'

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
  await insert('rates', { id: 'r1', currency: 'USD', rate: 19.5, start_date: '2026-01-01' })
  for (const [id, currency] of [
    ['cash', 'TMT'],
    ['card', 'TMT'],
    ['dollars', 'USD'],
  ] as const) {
    await insert('wallets', { id, name: id, currency, opening_balance: 0, archived: 0 })
  }
  for (const [id, kind] of [
    ['food', 'expense'],
    ['salary', 'income'],
    ['commission', 'expense'],
    ['transfer', null],
  ] as const) {
    await insert('categories', { id, name: id, kind, parent_id: null, archived: 0 })
  }
  for (const id of ['cola', 'potato', 'bread']) {
    await insert('items', { id, name: id, parent_id: null })
  }
  await insert('products', { id: 'pepsi', name: 'Pepsi 0.5l', item_id: 'cola' })
  await insert('shops', { id: 'kamil', name: 'Kamil market' })
  await insert('units', { id: 'bottle', name: 'bottle' })
  await insert('units', { id: 'l', name: 'l' })
})

const add = (extra: Partial<TransactionDraft> = {}) =>
  addTransaction({
    date: '2026-12-18',
    walletId: 'cash',
    amount: 1500,
    categoryId: 'food',
    itemId: 'cola',
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: [],
    note: '',
    toFinish: false,
    quantity: 1000,
    ...extra,
  })

async function read(...itemIds: string[]) {
  const { sql, parameters } = itemPurchasesQuery(itemIds).compile()
  return tx.getAll<{ id: string; itemId: string }>(sql, [...parameters])
}
/** The read has no order: the page sorts. */
const idsOf = (rows: { id: string }[]) => new Set(rows.map(({ id }) => id))

it('gives a purchase with what its row shows and what opens it', async () => {
  const { id, created_at } = await add({
    walletId: 'dollars',
    amount: 2000,
    priceBeforeDiscount: 2400,
    productId: 'pepsi',
    shopId: 'kamil',
    quantity: 4000,
    unitId: 'bottle',
    sizeQuantity: 500,
    sizeUnitId: 'l',
  })
  // The rate stays the one it was saved with.
  await tx.execute('UPDATE rates SET rate = 25')

  expect(await read('cola')).toEqual([
    {
      id,
      date: '2026-12-18',
      createdAt: created_at,
      walletId: 'dollars',
      amount: -2000,
      rate: 19.5,
      priceBeforeDiscount: -2400,
      quantity: 4000,
      unitId: 'bottle',
      sizeQuantity: 500,
      sizeUnitId: 'l',
      itemId: 'cola',
      productId: 'pepsi',
      productName: 'Pepsi 0.5l',
      shopId: 'kamil',
      shopName: 'Kamil market',
    },
  ])
})

it('gives a purchase with no quantity, shop or product too', async () => {
  await add({ quantity: null })
  expect(await read('cola')).toMatchObject([{ quantity: null, shopName: null, productName: null }])
})

it('leaves out a refund, an income, a transfer and the purchases of another item', async () => {
  const { id } = await add()
  await add({ refund: true })
  await add({ categoryId: 'salary' })
  await add({ itemId: 'potato' })
  await add({ itemId: null })
  await addTransfer({
    date: '2026-12-18',
    fromWalletId: 'cash',
    toWalletId: 'card',
    amountOut: 1000,
    fee: 100,
    note: '',
    tagIds: [],
  })
  expect(idsOf(await read('cola'))).toEqual(new Set([id]))
})

it('keeps one after today, one to finish, and one of an archived wallet or category', async () => {
  const added = [
    await add({ date: '2027-03-01' }),
    await add({ toFinish: true, categoryId: null }),
    await add({ walletId: 'card' }),
  ]
  await tx.execute("UPDATE wallets SET archived = 1 WHERE id = 'card'")
  await tx.execute("UPDATE categories SET archived = 1 WHERE id = 'food'")
  expect(idsOf(await read('cola'))).toEqual(idsOf(added))
})

it('gives the purchases of each item of a list', async () => {
  await add()
  await add({ itemId: 'potato' })
  await add({ itemId: 'bread' })
  const rows = await read('cola', 'potato')
  expect(rows).toHaveLength(2)
  expect(new Set(rows.map(({ itemId }) => itemId))).toEqual(new Set(['cola', 'potato']))
})

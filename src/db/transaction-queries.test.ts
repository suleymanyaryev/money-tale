import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import {
  lastCategoryOfItemsQuery,
  lastCategoryOfProductsQuery,
  lastUnitOfItemsQuery,
  purchasesQuery,
  transactionsByIdsQuery,
  transactionsExistQuery,
  transactionsOfMonthQuery,
} from './transaction-queries'
import { addTransaction, changeTransaction } from './transactions'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

const seed = {
  tmtWallet: 'wallet-tmt',
  usdWallet: 'wallet-usd',
  expense: 'category-expense',
  income: 'category-income',
}

async function insertWallet(id: string, currency: string) {
  await tx.execute(
    'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, ?, ?)',
    [id, id, currency, 'now', 'now'],
  )
}

async function insertCategory(id: string, kind: string | null) {
  await tx.execute(
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, 0, ?, ?)',
    [id, id, kind, 'car', 'blue', 'now', 'now'],
  )
}

async function insertItem(id: string) {
  await tx.execute(
    'INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES (?, ?, NULL, ?, ?)',
    [id, id, 'now', 'now'],
  )
}

async function insertUsdRate(rate: number, startDate: string) {
  await tx.execute(
    'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [`USD-${startDate}`, 'USD', rate, startDate, 'now', 'now'],
  )
}

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  await insertWallet(seed.tmtWallet, 'TMT')
  await insertWallet(seed.usdWallet, 'USD')
  await insertCategory(seed.expense, 'expense')
  await insertCategory(seed.income, 'income')
})

async function insertPerson(id: string) {
  await tx.execute('INSERT INTO people (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    id,
    'now',
    'now',
  ])
}

async function insertEvent() {
  await tx.execute(
    'INSERT INTO events (id, name, start_date, end_date, created_at, updated_at) VALUES (?, ?, NULL, NULL, ?, ?)',
    ['ramadan', 'ramadan', 'now', 'now'],
  )
}

async function insertShop() {
  await tx.execute('INSERT INTO shops (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    'ak-gaya',
    'ak-gaya',
    'now',
    'now',
  ])
}

async function insertTag(id: string) {
  await tx.execute('INSERT INTO tags (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    id,
    'now',
    'now',
  ])
}

const draft = (extra = {}) => ({
  date: '2026-12-18',
  walletId: seed.tmtWallet,
  amount: 1500,
  categoryId: seed.expense as string | null,
  itemId: null as string | null,
  personIds: [] as string[],
  eventId: null as string | null,
  shopId: null as string | null,
  tagIds: [] as string[],
  note: '',
  toFinish: false,
  priceBeforeDiscount: null as number | null,
  ...extra,
})

const byName = (a: string, b: string) => a.localeCompare(b)
const compiled = (query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

describe('reading transactions', () => {
  it('lists a month, newest day first and the latest entered first within a day', async () => {
    const first = await addTransaction(draft({ date: '2026-12-02' }))
    const second = await addTransaction(draft({ date: '2026-12-18', amount: 100 }))
    const third = await addTransaction(draft({ date: '2026-12-18', amount: 200 }))
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', ['2026', second.id])
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', ['2025', first.id])
    const earlierDayEnteredLast = await addTransaction(draft({ date: '2026-12-02' }))
    await addTransaction(draft({ date: '2026-11-30' }))
    await addTransaction(draft({ date: '2027-01-01' }))

    const rows = await compiled(transactionsOfMonthQuery('2026-12'))
    expect(rows.map((row) => row.id)).toEqual([
      third.id,
      second.id,
      earlierDayEnteredLast.id,
      first.id,
    ])
    expect(rows[1]).toMatchObject({
      date: '2026-12-18',
      walletId: seed.tmtWallet,
      amount: -100,
      rate: 1,
      categoryId: seed.expense,
      toFinish: 0,
    })
  })

  it('lists only one wallet when given one', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await addTransaction(draft())
    const dollars = await addTransaction(draft({ walletId: seed.usdWallet }))

    const rows = await compiled(transactionsOfMonthQuery('2026-12', seed.usdWallet))
    expect(rows.map((row) => row.id)).toEqual([dollars.id])
  })

  it('returns the people of each transaction, as a JSON list of ids', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    const both = await addTransaction(draft({ personIds: ['wife', 'son'] }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(
      month.map((row) => [row.id as string, JSON.parse(row.personIds as string) as string[]]),
    )
    expect(byId[both.id]!.toSorted(byName)).toEqual(['son', 'wife'])
    expect(byId[none.id]).toEqual([])

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    const chosenIds = JSON.parse(chosen[0]!.personIds as string) as string[]
    expect(chosenIds.toSorted(byName)).toEqual(['son', 'wife'])
  })

  it('returns the people and the tags by name, ignoring letter case', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    await insertPerson('Zoe')
    await insertTag('kids')
    await insertTag('Home')
    const row = await addTransaction(
      draft({ personIds: ['wife', 'Zoe'], tagIds: ['kids', 'Home'] }),
    )
    await changeTransaction(row.id, { personIds: ['wife', 'Zoe', 'son'] })

    const [found] = await compiled(transactionsByIdsQuery([row.id]))
    expect(JSON.parse(found!.personIds as string)).toEqual(['son', 'wife', 'Zoe'])
    expect(JSON.parse(found!.tagIds as string)).toEqual(['Home', 'kids'])
  })

  it('returns the event and the shop of each transaction', async () => {
    await insertEvent()
    await insertShop()
    const both = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(month.map((row) => [row.id as string, row]))
    expect(byId[both.id]).toMatchObject({ eventId: 'ramadan', shopId: 'ak-gaya' })
    expect(byId[none.id]).toMatchObject({ eventId: null, shopId: null })

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    expect(chosen[0]).toMatchObject({ eventId: 'ramadan', shopId: 'ak-gaya' })
  })

  it('returns the tags of each transaction, as a JSON list of ids', async () => {
    await insertTag('home-ag')
    await insertTag('gift')
    const both = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(
      month.map((row) => [row.id as string, JSON.parse(row.tagIds as string) as string[]]),
    )
    expect(byId[both.id]!.toSorted(byName)).toEqual(['gift', 'home-ag'])
    expect(byId[none.id]).toEqual([])

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    const chosenIds = JSON.parse(chosen[0]!.tagIds as string) as string[]
    expect(chosenIds.toSorted(byName)).toEqual(['gift', 'home-ag'])
  })

  it('reads a row stored before receipts and discounts as a single one with neither', async () => {
    await tx.execute(
      'INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at, event_id, shop_id) VALUES (?, ?, ?, ?, 1, ?, NULL, ?, 0, ?, ?, NULL, NULL)',
      ['old', '2026-12-18', seed.tmtWallet, -1500, seed.expense, 'lunch', 'now', 'now'],
    )
    expect(await compiled(transactionsOfMonthQuery('2026-12'))).toMatchObject([
      {
        id: 'old',
        amount: -1500,
        note: 'lunch',
        receiptId: null,
        position: null,
        priceBeforeDiscount: null,
      },
    ])
  })

  it('lists the transactions with the given ids', async () => {
    const one = await addTransaction(draft())
    await addTransaction(draft())
    const three = await addTransaction(draft())

    const rows = await compiled(transactionsByIdsQuery([three.id, one.id]))
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([one.id, three.id]))
    expect(await compiled(transactionsByIdsQuery([]))).toEqual([])
  })
})

async function enter(itemId: string, categoryId: string | null, createdAt: string) {
  const row = await addTransaction(draft({ itemId, categoryId }))
  await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [createdAt, row.id])
}

describe('whether any transaction exists', () => {
  it('is told by a query that finds one only after a transaction is added', async () => {
    expect(await compiled(transactionsExistQuery)).toEqual([])
    await addTransaction(draft())
    expect(await compiled(transactionsExistQuery)).toHaveLength(1)
  })
})

describe('the category last used with an item', () => {
  it('is the category of the newest transaction with that item', async () => {
    await insertItem('potato')
    await insertItem('bread')
    await insertCategory('category-food', 'expense')
    await enter('potato', seed.expense, '2026-12-01T10:00:00.000Z')
    await enter('potato', 'category-food', '2026-12-05T10:00:00.000Z')
    await enter('potato', seed.income, '2026-12-03T10:00:00.000Z')
    await enter('bread', seed.expense, '2026-12-02T10:00:00.000Z')

    const rows = await compiled(lastCategoryOfItemsQuery)
    expect(rows).toHaveLength(2)
    expect(rows).toContainEqual({ itemId: 'potato', categoryId: 'category-food' })
    expect(rows).toContainEqual({ itemId: 'bread', categoryId: seed.expense })
  })

  it('skips transactions with no category, and items never used', async () => {
    await insertItem('potato')
    await insertItem('bread')
    await enter('potato', seed.expense, '2026-12-01T10:00:00.000Z')
    await enter('potato', null, '2026-12-05T10:00:00.000Z')
    await addTransaction(draft({ itemId: null }))

    expect(await compiled(lastCategoryOfItemsQuery)).toEqual([
      { itemId: 'potato', categoryId: seed.expense },
    ])
  })
})

describe('the quantity', () => {
  beforeEach(async () => {
    for (const id of ['kg', 'g', 'pack']) {
      await tx.execute('INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        id,
        'now',
        'now',
      ])
    }
  })

  it('gives each item the unit of its newest transaction that has one', async () => {
    await insertItem('potato')
    await insertItem('bread')
    const times = ['2026-12-01', '2026-12-02', '2026-12-03']
    for (const [index, quantity] of [
      { quantity: 500_000, unitId: 'g' },
      { quantity: 1000, unitId: 'kg' },
      { quantity: 3000 },
    ].entries()) {
      const { id } = await addTransaction(draft({ itemId: 'potato', ...quantity }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [times[index], id])
    }
    await addTransaction(draft({ itemId: 'bread', quantity: 2000 }))
    await addTransaction(draft({ quantity: 2000, unitId: 'pack' }))

    const { sql, parameters } = lastUnitOfItemsQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([{ itemId: 'potato', unitId: 'kg' }])
  })
})

describe('the product', () => {
  beforeEach(async () => {
    await insertItem('powder')
    await tx.execute(
      'INSERT INTO products (id, name, item_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      ['persil', 'persil', 'powder', 'now', 'now'],
    )
  })

  it('has the category of its newest transaction that has one', async () => {
    await insertCategory('category-food', 'expense')
    for (const [day, categoryId, productId] of [
      ['01', seed.expense, 'persil'],
      ['02', 'category-food', 'persil'],
      ['03', null, 'persil'],
      ['04', seed.expense, null],
    ] as const) {
      const { id } = await addTransaction(draft({ categoryId, productId, itemId: 'powder' }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [day, id])
    }

    const { sql, parameters } = lastCategoryOfProductsQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([
      { productId: 'persil', categoryId: 'category-food' },
    ])
  })
})

const purchases = async (itemId: string, productId: string | null) => {
  const { sql, parameters } = purchasesQuery(itemId, productId).compile()
  return tx.getAll<{ amount: number }>(sql, [...parameters])
}
const purchasedAmounts = async (itemId: string, productId: string | null) => {
  const rows = await purchases(itemId, productId)
  return rows.map(({ amount }) => amount)
}

describe('the purchases of an item or a product', () => {
  beforeEach(async () => {
    await insertItem('powder')
    await insertItem('bread')
    for (const id of ['persil', 'ariel']) {
      await tx.execute(
        'INSERT INTO products (id, name, item_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [id, id, 'powder', 'now', 'now'],
      )
    }
  })

  it('are those of the item with no product, or of the one product', async () => {
    const bought = { itemId: 'powder', quantity: 1000 }
    await addTransaction(draft({ ...bought, amount: 1 }))
    await addTransaction(draft({ ...bought, amount: 2, productId: 'persil' }))
    await addTransaction(draft({ ...bought, amount: 3, productId: 'ariel' }))
    await addTransaction(draft({ ...bought, amount: 4, itemId: 'bread' }))

    expect(await purchasedAmounts('powder', null)).toEqual([-1])
    expect(await purchasedAmounts('powder', 'persil')).toEqual([-2])
    expect(await purchasedAmounts('bread', null)).toEqual([-4])
  })

  it('leave out money in and lines with no quantity', async () => {
    await addTransaction(draft({ itemId: 'powder', quantity: 1000, categoryId: seed.income }))
    await addTransaction(draft({ itemId: 'powder' }))
    await addTransaction(draft({ itemId: 'powder', quantity: 1000, amount: 7 }))

    expect(await purchasedAmounts('powder', null)).toEqual([-7])
  })

  it('come newest first, by date and then by creation time', async () => {
    for (const [amount, date, time] of [
      [1, '2026-12-02', '2026-12-10T10:00:00.000Z'],
      [2, '2026-12-12', '2026-12-12T10:00:00.000Z'],
      [3, '2026-12-12', '2026-12-12T11:00:00.000Z'],
      [4, '2026-12-01', '2026-12-13T10:00:00.000Z'],
    ] as const) {
      const { id } = await addTransaction(draft({ itemId: 'powder', quantity: 1000, amount, date }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [time, id])
    }

    expect(await purchasedAmounts('powder', null)).toEqual([-3, -2, -1, -4])
  })

  it('have the currency of their wallet, the quantity, the shop and the date', async () => {
    await insertShop()
    await insertUsdRate(3.5, '2026-01-01')
    const row = await addTransaction(
      draft({ itemId: 'powder', quantity: 2000, walletId: seed.usdWallet, shopId: 'ak-gaya' }),
    )

    expect(await purchases('powder', null)).toEqual([
      {
        itemId: 'powder',
        productId: null,
        amount: -1500,
        currency: 'USD',
        quantity: 2000,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
        shopId: 'ak-gaya',
        date: '2026-12-18',
        createdAt: row.created_at,
      },
    ])
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from './integrity'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import {
  addTransaction,
  lastCategoryOfItemsQuery,
  transactionsByIdsQuery,
  transactionsOfMonthQuery,
} from './transactions'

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

async function insertWallet(id: string, currency: string, archived = 0) {
  await tx.execute(
    'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, ?, ?, ?)',
    [id, id, currency, archived, 'now', 'now'],
  )
}

async function insertCategory(id: string, kind: string, archived = 0) {
  await tx.execute(
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)',
    [id, id, kind, 'car', 'blue', archived, 'now', 'now'],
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

const draft = (extra = {}) => ({
  date: '2026-12-18',
  walletId: seed.tmtWallet,
  amount: 1500,
  categoryId: seed.expense as string | null,
  itemId: null as string | null,
  note: '',
  toFinish: false,
  ...extra,
})

const stored = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM transactions WHERE id = ?', [id])

describe('adding a transaction', () => {
  it('stores an expense as minus and an income as plus', async () => {
    const out = await addTransaction(draft())
    const incoming = await addTransaction(draft({ categoryId: seed.income }))

    expect(await stored(out.id)).toMatchObject({ amount: -1500, category_id: seed.expense })
    expect(await stored(incoming.id)).toMatchObject({ amount: 1500, category_id: seed.income })
  })

  it('counts a line with no category as money out and marks it to finish', async () => {
    const row = await addTransaction(draft({ categoryId: null }))

    expect(await stored(row.id)).toMatchObject({ amount: -1500, category_id: null, to_finish: 1 })
  })

  it('keeps the date, wallet, note, the times and an id', async () => {
    const row = await addTransaction(draft({ note: 'for school', toFinish: true }))

    expect(await stored(row.id)).toMatchObject({
      id: row.id,
      date: '2026-12-18',
      wallet_id: seed.tmtWallet,
      note: 'for school',
      to_finish: 1,
      item_id: null,
    })
    expect(row.created_at).toBe(row.updated_at)
  })

  it('uses rate 1 for a wallet in the main currency', async () => {
    const row = await addTransaction(draft())
    expect(await stored(row.id)).toMatchObject({ rate: 1 })
  })

  it('copies the rate valid on the date for another currency', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')

    const row = await addTransaction(draft({ walletId: seed.usdWallet }))
    expect(await stored(row.id)).toMatchObject({ rate: 19.5 })
  })

  it('leaves the transaction as it was when the rate changes later', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    const row = await addTransaction(draft({ walletId: seed.usdWallet }))

    await tx.execute('UPDATE rates SET rate = 25 WHERE currency = ?', ['USD'])
    expect(await stored(row.id)).toMatchObject({ rate: 19.5 })
  })

  it('refuses a wallet whose currency has no rate on the date, naming it', async () => {
    await insertUsdRate(19.5, '2026-12-20')

    await expect(addTransaction(draft({ walletId: seed.usdWallet }))).rejects.toThrow(
      'No USD rate on 18 Dec',
    )
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each([
    ['a missing date', { date: '' }, 'date'],
    ['a missing wallet', { walletId: '' }, 'wallet'],
    ['no amount', { amount: 0 }, 'amount'],
  ])('refuses %s', async (_name, extra, word) => {
    const failure = addTransaction(draft(extra))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(word)
  })

  it('refuses a wallet that is gone or archived', async () => {
    await insertWallet('wallet-old', 'TMT', 1)

    await expect(addTransaction(draft({ walletId: 'nowhere' }))).rejects.toThrow(IntegrityError)
    await expect(addTransaction(draft({ walletId: 'wallet-old' }))).rejects.toThrow('archived')
  })

  it('keeps the item', async () => {
    await insertItem('potato')

    const row = await addTransaction(draft({ itemId: 'potato' }))
    expect(await stored(row.id)).toMatchObject({ item_id: 'potato' })
  })

  it('refuses an item that is gone', async () => {
    const failure = addTransaction(draft({ itemId: 'nowhere' }))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The item no longer exists')
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it('refuses a category that is gone or archived', async () => {
    await insertCategory('category-old', 'expense', 1)

    await expect(addTransaction(draft({ categoryId: 'nowhere' }))).rejects.toThrow(IntegrityError)
    await expect(addTransaction(draft({ categoryId: 'category-old' }))).rejects.toThrow('archived')
  })
})

const compiled = (query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

describe('reading transactions', () => {
  it('lists a month, newest day first and in entering order within a day', async () => {
    const first = await addTransaction(draft({ date: '2026-12-02' }))
    const second = await addTransaction(draft({ date: '2026-12-18', amount: 100 }))
    const third = await addTransaction(draft({ date: '2026-12-18', amount: 200 }))
    await addTransaction(draft({ date: '2026-11-30' }))
    await addTransaction(draft({ date: '2027-01-01' }))

    const rows = await compiled(transactionsOfMonthQuery('2026-12'))
    expect(rows.map((row) => row.id)).toEqual([second.id, third.id, first.id])
    expect(rows[0]).toMatchObject({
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

  it('lists the transactions with the given ids', async () => {
    const one = await addTransaction(draft())
    await addTransaction(draft())
    const three = await addTransaction(draft())

    const rows = await compiled(transactionsByIdsQuery([three.id, one.id]))
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([one.id, three.id]))
    expect(await compiled(transactionsByIdsQuery([]))).toEqual([])
  })
})

describe('the category last used with an item', () => {
  async function enter(itemId: string, categoryId: string | null, createdAt: string) {
    const row = await addTransaction(draft({ itemId, categoryId }))
    await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [createdAt, row.id])
  }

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

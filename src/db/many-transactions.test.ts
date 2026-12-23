import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { deleteMany, restoreMany } from './many-transactions'
import type { WriteTx } from './migrations'
import { addReceiptLine, closeReceipt, startReceipt } from './receipts'
import { testDb } from './test-db'
import { addTransaction, deleteTransaction } from './transactions'
import { addTransfer } from './transfers'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  for (const id of ['cash', 'home']) {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, 'TMT', 0, 0, 0, 'now', 'now')",
      [id, id],
    )
  }
  for (const [id, kind] of [
    ['taxi', 'expense'],
    ['transfer', null],
    ['commission', 'expense'],
  ]) {
    await tx.execute(
      "INSERT INTO categories (id, name, kind, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, 'car', 'blue', 0, 'now', 'now')",
      [id, id, kind],
    )
  }
  for (const [table, id] of [
    ['people', 'son'],
    ['tags', 'gift'],
    ['shops', 'ak-gaya'],
  ]) {
    await tx.execute(
      `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, 'now', 'now')`,
      [id, id],
    )
  }
})

const draft = (note: string, extra = {}) => ({
  date: '2026-12-10',
  walletId: 'cash',
  amount: 1500,
  categoryId: 'taxi',
  itemId: null,
  personIds: ['son'],
  eventId: null,
  shopId: null,
  tagIds: ['gift'],
  note,
  toFinish: false,
  ...extra,
})

const withFee = () =>
  addTransfer({
    date: '2026-12-10',
    fromWalletId: 'cash',
    toWalletId: 'home',
    amountOut: 52_000,
    fee: 500,
    tagIds: ['gift'],
    note: 'savings',
  })

const header = {
  date: '2026-12-10',
  walletId: 'cash',
  shopId: 'ak-gaya',
  eventId: null,
  personIds: ['son'],
  tagIds: ['gift'],
  note: 'for guests',
  printedTotal: 4500,
}

/** Its lines, whose notes are given. */
async function receipt(...notes: string[]) {
  await startReceipt(header)
  const ids: string[] = []
  for (const note of notes) {
    const { id } = await addReceiptLine(draft(note, { shopId: 'ak-gaya' }))
    ids.push(id)
  }
  return ids
}

const everything = async () => {
  const tables = [
    'transactions',
    'transaction_people',
    'transaction_tags',
    'receipts',
    'receipt_people',
    'receipt_tags',
    'settings',
  ]
  const rows = await Promise.all(
    tables.map(async (name) => [name, await tx.getAll(`SELECT * FROM ${name} ORDER BY id`)]),
  )
  return JSON.parse(
    JSON.stringify(Object.fromEntries(rows), (key, value: unknown) =>
      // The time of the last write is not put back.
      key === 'updated_at' ? undefined : value,
    ),
  ) as Record<string, unknown[]>
}

const notesInOrder = async () => {
  const rows = await tx.getAll<{ note: string }>('SELECT note FROM transactions ORDER BY position')
  return rows.map(({ note }) => note)
}

describe('deleting many', () => {
  it('removes them with their links and leaves the others, and undo puts everything back', async () => {
    await addTransaction(draft('kept'))
    const others = await everything()
    const a = await addTransaction(draft('a'))
    const b = await addTransaction(draft('b'))
    const before = await everything()

    const deleted = await deleteMany([a.id, b.id])
    expect(await everything()).toEqual(others)
    await restoreMany(deleted)
    expect(await everything()).toEqual(before)
  })

  it.each([
    ['the half out', ['out']],
    ['the half in', ['into']],
    ['its fee found alone', ['fee']],
    ['all of its rows', ['out', 'into', 'fee']],
  ] as const)('takes a transfer whole by %s, and undo puts it back', async (_name, parts) => {
    const taxi = await addTransaction(draft('taxi'))
    const transfer = await withFee()
    const before = await everything()

    const deleted = await deleteMany([taxi.id, ...parts.map((part) => transfer[part]!.id)])
    expect(await everything()).toMatchObject({ transactions: [], transaction_tags: [] })
    await restoreMany(deleted)
    expect(await everything()).toEqual(before)
  })

  it('takes a closed receipt with its last line, and undo brings it back closed', async () => {
    const lines = await receipt('a', 'b', 'c')
    await closeReceipt()
    const before = await everything()

    const deleted = await deleteMany(lines)
    expect(await everything()).toMatchObject({
      transactions: [],
      receipts: [],
      receipt_people: [],
      receipt_tags: [],
    })
    expect(await restoreMany(deleted)).toBeUndefined()
    expect(await everything()).toEqual(before)
  })

  it('brings the open receipt back open, and says which it is', async () => {
    const lines = await receipt('a', 'b')
    const before = await everything()
    const [{ id }] = before.receipts as [{ id: string }]
    expect(await restoreMany(await deleteMany(lines))).toBe(id)
    expect(await everything()).toEqual(before)
  })

  it('puts lines back in their order, before one entered since', async () => {
    const [, b, c] = await receipt('a', 'b', 'c')
    // In another order than that of the receipt.
    const deleted = await deleteMany([c!, b!])
    await addReceiptLine(draft('d', { shopId: 'ak-gaya' }))
    await restoreMany(deleted)
    expect(await notesInOrder()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('removes nothing when one of them has gone', async () => {
    const a = await addTransaction(draft('a'))
    const b = await addTransaction(draft('b'))
    await deleteTransaction(b.id)
    const before = await everything()
    await expect(deleteMany([a.id, b.id])).rejects.toThrow(IntegrityError)
    expect(await everything()).toEqual(before)
  })

  it('puts nothing back when one of them cannot come back', async () => {
    const a = await addTransaction(draft('a', { personIds: [], tagIds: [] }))
    const { out } = await withFee()
    const deleted = await deleteMany([a.id, out.id])
    await tx.execute("DELETE FROM tags WHERE id = 'gift'")
    await expect(restoreMany(deleted)).rejects.toThrow('The tag no longer exists')
    expect(await everything()).toMatchObject({ transactions: [], transaction_tags: [] })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { changeMany, deleteMany, restoreMany, undoChangeMany } from './many-transactions'
import type { WriteTx } from './migrations'
import { addReceiptLine, closeReceipt, startReceipt } from './receipts'
import { testDb } from './test-db'
import { addTransaction, changeTransaction, deleteTransaction } from './transactions'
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
    ['debt', null],
    ['correction', null],
    ['food', 'expense'],
    ['salary', 'income'],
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

const food = { categoryId: 'food' }
async function categoryOf(id: string) {
  const row = await tx.getOptional<{ category_id: string }>(
    'SELECT category_id FROM transactions WHERE id = ?',
    [id],
  )
  return row?.category_id
}
/** The rows and links as they are stored, with the time of the last write. */
const stored = async () => [
  await tx.getAll('SELECT * FROM transactions ORDER BY id'),
  await tx.getAll('SELECT * FROM transaction_people ORDER BY id'),
  await tx.getAll('SELECT * FROM transaction_tags ORDER BY id'),
]
/** As counting a wallet makes it. */
const correction = async (amount: number) => {
  const { id } = await addTransaction(draft('counted', { personIds: [], tagIds: [] }))
  await tx.execute("UPDATE transactions SET category_id = 'correction', amount = ? WHERE id = ?", [
    amount,
    id,
  ])
  return id
}
const debt = () =>
  addTransaction(draft('lent', { categoryId: 'debt', direction: 'out', tagIds: [] }))
async function refusalsOf(ids: string[], categoryId = 'food') {
  const { refusals } = await changeMany(ids, { categoryId })
  return refusals
}

describe('changing the category of many', () => {
  it('gives fifty transactions a category at once, and one undo puts all back as it was', async () => {
    const kept = await addTransaction(draft('kept'))
    const added: string[] = []
    for (let at = 0; at < 50; at++) {
      const { id } = await addTransaction(draft(`ride ${at}`))
      added.push(id)
    }
    const before = await stored()

    const { changed, refusals } = await changeMany(added, food)
    expect(refusals).toEqual([])
    expect(changed).toHaveLength(50)
    for (const id of added) {
      expect(await categoryOf(id)).toBe('food')
    }
    expect(await categoryOf(kept.id)).toBe('taxi')

    await undoChangeMany(changed)
    expect(await stored()).toEqual(before)
  })

  it('flips the sign for a category of the other kind, and undo brings sign and rate back', async () => {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('usd', 'usd', 'USD', 0, 0, 0, 'now', 'now')",
    )
    const { id } = await addTransaction(
      draft('fare', { walletId: 'usd', rate: 19.7, priceBeforeDiscount: 2000 }),
    )
    const before = await stored()

    const { changed } = await changeMany([id], { categoryId: 'salary' })
    expect(await everything()).toMatchObject({
      transactions: [
        { category_id: 'salary', amount: 1500, price_before_discount: 2000, rate: 19.7 },
      ],
    })
    await undoChangeMany(changed)
    expect(await stored()).toEqual(before)
  })

  it('neither writes nor refuses a row that has the category, also one that is archived', async () => {
    const has = await addTransaction(draft('has', food))
    const other = await addTransaction(draft('other'))
    await tx.execute("UPDATE categories SET archived = 1 WHERE id = 'food'")
    const before = await stored()
    expect(await changeMany([has.id], food)).toEqual({ refusals: [], changed: [] })
    expect(await stored()).toEqual(before)

    await tx.execute("UPDATE categories SET archived = 0 WHERE id = 'food'")
    const { changed } = await changeMany([has.id, other.id], food)
    expect(changed.map(({ before: { row } }) => row.id)).toEqual([other.id])
  })

  it('writes nothing when any refuses, and gives each one that does with its reason', async () => {
    const taxi = await addTransaction(draft('taxi'))
    const { out, into } = await withFee()
    const lent = await debt()
    const before = await stored()

    expect(await changeMany([taxi.id, out.id, into.id, lent.id], food)).toEqual({
      changed: [],
      refusals: [
        { id: out.id, reason: 'A transfer has no category to change.' },
        { id: into.id, reason: 'A transfer has no category to change.' },
        {
          id: lent.id,
          reason: 'A debt transaction stays in Debt. Delete it and type a new line.',
        },
      ],
    })
    expect(await stored()).toEqual(before)
  })

  it('has a fee refuse for its transfer when that is given, and for itself when it is alone', async () => {
    const { out, fee } = await withFee()
    expect(await refusalsOf([fee!.id])).toEqual([
      { id: fee!.id, reason: 'A fee follows its transfer.' },
    ])
    expect(await refusalsOf([fee!.id, out.id])).toEqual([
      { id: fee!.id, reason: 'A transfer has no category to change.' },
      { id: out.id, reason: 'A transfer has no category to change.' },
    ])
  })

  it('keeps the rules of corrections and refunds', async () => {
    const found = await correction(700)
    const lost = await correction(-700)
    const refund = await addTransaction(draft('money back', { refund: true }))
    expect(await refusalsOf([found, lost, refund.id], 'salary')).toEqual([
      { id: lost, reason: 'This correction is money out, so it needs an expense category.' },
      { id: refund.id, reason: 'A refund needs an expense category.' },
    ])

    expect(await refusalsOf([found, lost, refund.id])).toEqual([])
    const rows = await tx.getAll<{ amount: number }>('SELECT amount FROM transactions')
    // Neither the balance of a counted wallet nor a refund moves.
    expect(rows.map(({ amount }) => amount)).toEqual([700, -700, 1500])
  })

  it.each([
    ['archived', "UPDATE categories SET archived = 1 WHERE id = 'food'", /^“food” is archived/],
    ['gone', "DELETE FROM categories WHERE id = 'food'", /^The category no longer exists/],
  ])('refuses a category that is %s', async (_name, sql, reason) => {
    const { id } = await addTransaction(draft('taxi'))
    await tx.execute(sql)
    const [refusal] = await refusalsOf([id])
    expect(refusal!.id).toBe(id)
    expect(refusal!.reason).toMatch(reason)
  })

  it('refuses a transaction that has gone', async () => {
    const { id } = await addTransaction(draft('taxi'))
    await deleteTransaction(id)
    const [refusal] = await refusalsOf([id])
    expect(refusal!.id).toBe(id)
    expect(refusal!.reason).toMatch(/^The transaction no longer exists/)
  })

  it('changes a line of a receipt', async () => {
    const lines = await receipt('tea', 'milk')
    expect(await refusalsOf(lines)).toEqual([])
    expect(await categoryOf(lines[1]!)).toBe('food')
  })

  it.each([
    ['was changed', (id: string) => changeTransaction(id, { note: 'other' })],
    ['has another tag', (id: string) => changeTransaction(id, { tagIds: [] })],
    ['has another person', (id: string) => changeTransaction(id, { personIds: [] })],
    ['has gone', (id: string) => deleteTransaction(id)],
  ])('refuses the whole undo when one of them %s since', async (_name, meanwhile) => {
    const a = await addTransaction(draft('a'))
    const b = await addTransaction(draft('b'))
    const { changed } = await changeMany([a.id, b.id], food)
    await meanwhile(b.id)
    const before = await stored()
    await expect(undoChangeMany(changed)).rejects.toThrow(
      'Some of the transactions have changed or gone since.',
    )
    expect(await stored()).toEqual(before)
  })

  it('refuses the undo when the category from before has gone', async () => {
    const { id } = await addTransaction(draft('a'))
    const { changed } = await changeMany([id], food)
    await tx.execute("DELETE FROM categories WHERE id = 'taxi'")
    await expect(undoChangeMany(changed)).rejects.toThrow('The category no longer exists')
    expect(await categoryOf(id)).toBe('food')
  })

  it('undoes to a category that is archived', async () => {
    const { id } = await addTransaction(draft('a'))
    await tx.execute("UPDATE categories SET archived = 1 WHERE id = 'taxi'")
    const { changed } = await changeMany([id], food)
    await undoChangeMany(changed)
    expect(await categoryOf(id)).toBe('taxi')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import {
  changeMany,
  deleteMany,
  restoreMany,
  undoChangeMany,
  type ManyChange,
} from './many-transactions'
import type { WriteTx } from './migrations'
import { addReceiptLine, closeReceipt, startReceipt } from './receipts'
import { testDb } from './test-db'
import { addTransaction, changeTransaction, deleteTransaction } from './transactions'
import { addTransfer, changeTransfer } from './transfers'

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

const full = (note: string, extra = {}) =>
  draft(note, {
    itemId: 'tea',
    productId: 'green-tea',
    eventId: 'trip',
    shopId: 'ak-gaya',
    periodStart: '2026-12',
    periodEnd: '2026-12',
    ...extra,
  })
const rowsOf = (...ids: string[]) =>
  Promise.all(
    ids.map((id) =>
      tx.getOptional<Record<string, unknown>>('SELECT * FROM transactions WHERE id = ?', [id]),
    ),
  )
async function namesOf(table: 'people' | 'tags', id: string) {
  const column = table === 'people' ? 'person_id' : 'tag_id'
  const rows = await tx.getAll<{ name: string }>(
    `SELECT ${column} AS name FROM transaction_${table} WHERE transaction_id = ? ORDER BY name`,
    [id],
  )
  return rows.map(({ name }) => name)
}
async function changeOnly(change: Parameters<typeof changeTransfer>[1]) {
  const row = await tx.getOptional<{ transfer_id: string }>('SELECT transfer_id FROM transactions')
  return changeTransfer(row!.transfer_id, change)
}

const changeTags = (tagIds: string[]) => changeOnly({ tagIds })

describe('changing the other fields of many', () => {
  beforeEach(async () => {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('usd', 'Dollars', 'USD', 0, 0, 0, 'now', 'now')",
    )
    for (const [table, id] of [
      ['people', 'ali'],
      ['tags', 'home-ag'],
      ['shops', 'bazaar'],
      ['items', 'tea'],
      ['items', 'milk'],
      ['events', 'trip'],
      ['events', 'wedding'],
    ]) {
      await tx.execute(
        `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, 'now', 'now')`,
        [id, id],
      )
    }
    await tx.execute(
      "INSERT INTO products (id, name, item_id, created_at, updated_at) VALUES ('green-tea', 'Green tea', 'tea', 'now', 'now')",
    )
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('r1', 'USD', 19.5, '2026-12-01', 'now', 'now'), ('r2', 'USD', 19.6, '2026-12-05', 'now', 'now')",
    )
  })

  async function reasons(ids: string[], change: ManyChange) {
    const before = await stored()
    const { refusals, changed } = await changeMany(ids, change)
    if (refusals.length > 0) {
      expect(changed).toEqual([])
      expect(await stored()).toEqual(before)
    }
    return refusals.map(({ reason }) => reason)
  }

  it.each<[string, ManyChange, object]>([
    ['wallet', { walletId: 'home' }, { wallet_id: 'home', rate: 1 }],
    ['item', { itemId: 'milk' }, { item_id: 'milk', product_id: null }],
    ['no item', { itemId: null }, { item_id: null, product_id: null }],
    ['date', { date: '2026-12-03' }, { date: '2026-12-03' }],
    ['event', { eventId: 'wedding' }, { event_id: 'wedding' }],
    ['no event', { eventId: null }, { event_id: null }],
    ['shop', { shopId: 'bazaar' }, { shop_id: 'bazaar' }],
    ['no shop', { shopId: null }, { shop_id: null }],
    [
      'period',
      { periodStart: '2026-10', periodEnd: '2026-11' },
      { period_start: '2026-10', period_end: '2026-11' },
    ],
    ['no period', { periodStart: null, periodEnd: null }, { period_start: null, period_end: null }],
    ['note', { note: 'new' }, { note: 'new' }],
    ['no note', { note: '' }, { note: '' }],
    ['mark', { toFinish: true }, { to_finish: 1 }],
  ])('gives many the same %s and nothing else, and one undo', async (_name, change, expected) => {
    const a = await addTransaction(full('a'))
    const b = await addTransaction(full('b', { amount: 200 }))
    const kept = await addTransaction(full('kept'))
    const before = await stored()

    const { refusals, changed } = await changeMany([a.id, b.id], change)
    expect(refusals).toEqual([])
    expect(changed).toHaveLength(2)
    const at = { updated_at: expect.any(String) as string }
    expect(await rowsOf(a.id, b.id, kept.id)).toEqual([
      { ...a, ...expected, ...at },
      { ...b, ...expected, ...at },
      kept,
    ])
    expect(await namesOf('tags', a.id)).toEqual(['gift'])
    expect(await namesOf('people', a.id)).toEqual(['son'])

    // They hold it now.
    expect(await changeMany([a.id, b.id], change)).toEqual({ refusals: [], changed: [] })

    await undoChangeMany(changed)
    expect(await stored()).toEqual(before)
  })

  it('clears the mark, except on a line with no category', async () => {
    const marked = await addTransaction(draft('marked', { toFinish: true }))
    const bare = await addTransaction(draft('bare', { categoryId: null }))
    expect(await reasons([marked.id, bare.id], { toFinish: false })).toEqual([
      '“To finish” can be cleared only with a category.',
    ])
    expect(await reasons([marked.id], { toFinish: false })).toEqual([])
    expect(await rowsOf(marked.id)).toMatchObject([{ to_finish: 0 }])
  })

  it.each([
    ['tags', { addTagId: 'home-ag' }, ['gift', 'home-ag'], ['home-ag']],
    ['tags', { removeTagId: 'gift' }, [], ['home-ag']],
    ['people', { addPersonId: 'ali' }, ['ali', 'son'], ['ali']],
    ['people', { removePersonId: 'son' }, [], ['ali']],
  ] as const)(
    'changes one of the %s by %j, leaves the others, and undoes it to the same links',
    async (table, change, one, other) => {
      const a = await addTransaction(draft('a'))
      const b = await addTransaction(draft('b', { tagIds: ['home-ag'], personIds: ['ali'] }))
      const both = await addTransaction(
        draft('both', { tagIds: ['gift', 'home-ag'], personIds: ['son', 'ali'] }),
      )
      const before = await stored()

      const { changed } = await changeMany([a.id, b.id, both.id], change)
      expect(await namesOf(table, a.id)).toEqual(one)
      expect(await namesOf(table, b.id)).toEqual(other)
      const isAdding = 'addTagId' in change || 'addPersonId' in change
      const all = table === 'tags' ? ['gift', 'home-ag'] : ['ali', 'son']
      expect(await namesOf(table, both.id)).toEqual(isAdding ? all : other)
      // Those that have it, or do not have it, already are left out.
      expect(changed).toHaveLength(isAdding ? 1 : 2)

      await undoChangeMany(changed)
      expect(await stored()).toEqual(before)
    },
  )

  it('refuses a wallet of another currency, also for a debt', async () => {
    const { id } = await addTransaction(draft('fare'))
    const lent = await debt()
    const reason = '“Dollars” is in USD, and the amount is in TMT.'
    expect(await reasons([id, lent.id], { walletId: 'usd' })).toEqual([reason, reason])
  })

  it('refuses an archived wallet, but not for one that is in it', async () => {
    const { id } = await addTransaction(draft('fare'))
    const there = await addTransaction(draft('there', { walletId: 'home' }))
    await tx.execute("UPDATE wallets SET archived = 1 WHERE id = 'home'")
    expect(await reasons([id, there.id], { walletId: 'home' })).toEqual([
      '“home” is archived. Bring it back to use it.',
    ])
  })

  it('takes the rate of the new date, keeps a typed one, and undo brings both back', async () => {
    const listed = await addTransaction(draft('listed', { walletId: 'usd' }))
    const typed = await addTransaction(draft('typed', { walletId: 'usd', rate: 21 }))
    const asListed = await addTransaction(draft('as listed', { walletId: 'usd', rate: 19.6 }))
    const before = await stored()
    const ids = [listed.id, typed.id, asListed.id]
    const { changed } = await changeMany(ids, { date: '2026-12-02' })
    expect(await rowsOf(...ids)).toMatchObject([
      { rate: 19.5, rate_typed: 0 },
      { rate: 21, rate_typed: 1 },
      { rate: 19.6, rate_typed: 1 },
    ])
    await undoChangeMany(changed)
    expect(await stored()).toEqual(before)
  })

  it('refuses a date with no rate for the currency of the wallet', async () => {
    const home = await addTransaction(draft('home'))
    const abroad = await addTransaction(draft('abroad', { walletId: 'usd' }))
    const exchange = await addTransfer({
      date: '2026-12-10',
      fromWalletId: 'cash',
      toWalletId: 'usd',
      amountOut: 19_600,
      amountIn: 1000,
      tagIds: [],
      note: '',
    })
    const ids = [home.id, abroad.id, exchange.out.id, exchange.into.id]
    expect(await reasons(ids, { date: '2026-11-30' })).toEqual(
      ids.slice(1).map(() => 'No USD rate on 30 Nov'),
    )
  })

  it.each<[string, ManyChange, string]>([
    ['category', { categoryId: 'food' }, 'A transfer has no category to change.'],
    [
      'wallet',
      { walletId: 'home' },
      'A transfer is between two wallets. Change them in its details.',
    ],
    ['item', { itemId: 'tea' }, 'A transfer has no item.'],
    ['people', { addPersonId: 'son' }, 'A transfer has no people.'],
    ['event', { eventId: 'trip' }, 'A transfer has no event.'],
    ['shop', { shopId: 'bazaar' }, 'A transfer has no shop.'],
    ['period', { periodStart: '2026-10', periodEnd: '2026-10' }, 'A transfer has no period.'],
    ['mark', { toFinish: true }, 'A transfer has no “to finish” mark.'],
  ])('refuses %s on a transfer, by any of its rows', async (_name, change, reason) => {
    const { out, into, fee } = await withFee()
    expect(await reasons([out.id], change)).toEqual([reason])
    expect(await reasons([into.id], change)).toEqual([reason])
    expect(await reasons([fee!.id, out.id, into.id], change)).toEqual([reason, reason, reason])
  })

  it.each<ManyChange>([
    { categoryId: 'food' },
    { walletId: 'home' },
    { itemId: 'tea' },
    { date: '2026-12-03' },
    { eventId: 'trip' },
    { shopId: 'bazaar' },
    { periodStart: '2026-10', periodEnd: '2026-10' },
    { note: 'new' },
    { toFinish: true },
    { addTagId: 'home-ag' },
    { addPersonId: 'son' },
  ])('refuses %j on a fee found alone', async (change) => {
    const { fee } = await withFee()
    expect(await reasons([fee!.id], change)).toEqual(['A fee follows its transfer.'])
  })

  it.each<[string, ManyChange, string]>([
    [
      'category',
      { categoryId: 'food' },
      'A debt transaction stays in Debt. Delete it and type a new line.',
    ],
    ['item', { itemId: 'tea' }, 'A debt transaction has no item.'],
    ['another person', { addPersonId: 'ali' }, 'A debt transaction has exactly one person.'],
    ['no person', { removePersonId: 'son' }, 'A debt transaction has exactly one person.'],
    ['event', { eventId: 'trip' }, 'A debt transaction has no event.'],
    ['shop', { shopId: 'bazaar' }, 'A debt transaction has no shop.'],
    [
      'period',
      { periodStart: '2026-10', periodEnd: '2026-10' },
      'A debt transaction has no period.',
    ],
    ['mark', { toFinish: true }, 'A debt transaction has no “to finish” mark.'],
  ])('refuses %s on a debt transaction', async (_name, change, reason) => {
    const { id } = await debt()
    expect(await reasons([id], change)).toEqual([reason])
  })

  it('gives a debt transaction a wallet, a date, a note and a tag', async () => {
    const { id } = await debt()
    for (const change of [
      { walletId: 'home' },
      { date: '2026-12-03' },
      { note: 'new' },
      { addTagId: 'gift' },
    ]) {
      expect(await reasons([id], change)).toEqual([])
    }
    expect(await rowsOf(id)).toMatchObject([
      { wallet_id: 'home', date: '2026-12-03', note: 'new', amount: -1500 },
    ])
    expect(await namesOf('tags', id)).toEqual(['gift'])
  })

  it.each<[string, ManyChange, string]>([
    [
      'date',
      { date: '2026-12-03' },
      'The receipt sets the date. Change it in the receipt’s header.',
    ],
    ['shop', { shopId: 'bazaar' }, 'The receipt sets the shop. Change it in the receipt’s header.'],
    ['no shop', { shopId: null }, 'The receipt sets the shop. Change it in the receipt’s header.'],
  ])('refuses %s on a line of a receipt', async (_name, change, reason) => {
    const [line] = await receipt('tea')
    const { id } = await addTransaction(full('a'))
    expect(await reasons([line!, id], change)).toEqual([reason])
  })

  it('gives a line of a receipt what the receipt does not set', async () => {
    const lines = await receipt('tea', 'milk')
    for (const change of [
      { walletId: 'home' },
      { itemId: 'tea' },
      { eventId: 'trip' },
      { note: 'new' },
      { removePersonId: 'son' },
      // It has them already.
      { date: '2026-12-10' },
      { shopId: 'ak-gaya' },
    ]) {
      expect(await reasons(lines, change)).toEqual([])
    }
    const line = { wallet_id: 'home', item_id: 'tea', event_id: 'trip', note: 'new' }
    expect(await rowsOf(...lines)).toMatchObject([line, line])
  })

  it.each<ManyChange>([
    { itemId: null },
    { eventId: null },
    { shopId: null },
    { periodStart: null, periodEnd: null },
    { removePersonId: 'ali' },
    { removeTagId: 'home-ag' },
    { toFinish: false },
  ])(
    'leaves a transfer, its fee and a debt as they are for %j, which they hold',
    async (change) => {
      const lent = await debt()
      const { out, fee } = await withFee()
      const { fee: alone } = await withFee()
      const ids = [lent.id, out.id, fee!.id, alone!.id]
      expect(await changeMany(ids, change)).toEqual({ refusals: [], changed: [] })
    },
  )

  describe.each([
    ['the half out', ['out']],
    ['the half in', ['into']],
    ['both halves', ['out', 'into']],
    ['all of its rows', ['fee', 'into', 'out']],
  ] as const)('a transfer given by %s', (_name, given) => {
    it('takes a date on both halves and its fee, and undo puts it back', async () => {
      const transfer = await withFee()
      const single = await addTransaction(draft('single'))
      const before = await stored()
      const ids = [...given.map((part) => transfer[part]!.id), single.id]
      const { changed } = await changeMany(ids, { date: '2026-12-03' })
      expect(await tx.getAll('SELECT count(*) AS n, date FROM transactions GROUP BY date')).toEqual(
        [{ n: 4, date: '2026-12-03' }],
      )
      expect(changed).toHaveLength(4)
      await undoChangeMany(changed)
      expect(await stored()).toEqual(before)
    })

    it('takes a note and a tag once, on both halves, and undo puts it back', async () => {
      const transfer = await withFee()
      const ids = given.map((part) => transfer[part]!.id)
      const { out, into, fee } = transfer
      const parts = [out.id, into.id, fee!.id]
      const before = await stored()

      const note = await changeMany(ids, { note: 'new' })
      expect(await rowsOf(...parts)).toMatchObject([{ note: 'new' }, { note: 'new' }, { note: '' }])
      const added = await changeMany(ids, { addTagId: 'home-ag' })
      expect(await Promise.all(parts.map((id) => namesOf('tags', id)))).toEqual([
        ['gift', 'home-ag'],
        ['gift', 'home-ag'],
        [],
      ])
      const removed = await changeMany(ids, { removeTagId: 'gift' })
      expect(await Promise.all(parts.map((id) => namesOf('tags', id)))).toEqual([
        ['home-ag'],
        ['home-ag'],
        [],
      ])

      for (const { changed } of [removed, added, note]) {
        await undoChangeMany(changed)
      }
      expect(await stored()).toEqual(before)
    })
  })

  it('keeps nothing of a transfer when another row refuses', async () => {
    const { out } = await withFee()
    const [line] = await receipt('tea')
    expect(await reasons([out.id, line!], { date: '2026-12-03' })).toEqual([
      'The receipt sets the date. Change it in the receipt’s header.',
    ])
  })

  it.each<[string, ManyChange, () => Promise<unknown>]>([
    ['lost the tag', { addTagId: 'home-ag' }, () => changeTags(['gift'])],
    ['got another tag', { removeTagId: 'gift' }, () => changeTags(['home-ag'])],
    ['got a fee', { date: '2026-12-03' }, () => changeOnly({ fee: 700 })],
    ['got a note', { date: '2026-12-03' }, () => changeOnly({ note: 'later' })],
  ])('refuses the undo of a transfer that %s since', async (_name, change, meanwhile) => {
    const { out } = await addTransfer({
      date: '2026-12-10',
      fromWalletId: 'cash',
      toWalletId: 'home',
      amountOut: 52_000,
      tagIds: ['gift'],
      note: '',
    })
    const { changed } = await changeMany([out.id], change)
    await meanwhile()
    const before = await stored()
    await expect(undoChangeMany(changed)).rejects.toThrow('have changed or gone since')
    expect(await stored()).toEqual(before)
  })

  it.each<[string, ManyChange, string]>([
    ['wallet', { walletId: 'home' }, "DELETE FROM wallets WHERE id = 'cash'"],
    ['item', { itemId: null }, "DELETE FROM items WHERE id = 'tea'"],
    ['product', { itemId: null }, "DELETE FROM products WHERE id = 'green-tea'"],
    ['event', { eventId: null }, "DELETE FROM events WHERE id = 'trip'"],
    ['shop', { shopId: null }, "DELETE FROM shops WHERE id = 'ak-gaya'"],
    ['person', { removePersonId: 'son' }, "DELETE FROM people WHERE id = 'son'"],
    ['tag', { removeTagId: 'gift' }, "DELETE FROM tags WHERE id = 'gift'"],
  ])('refuses the undo when the %s from before has gone', async (name, change, sql) => {
    const { id } = await addTransaction(full('a'))
    const { changed } = await changeMany([id], change)
    await tx.execute(sql)
    const before = await stored()
    await expect(undoChangeMany(changed)).rejects.toThrow(`The ${name} no longer exists`)
    expect(await stored()).toEqual(before)
  })

  it('undoes to the item that the product is under now', async () => {
    const { id } = await addTransaction(full('a'))
    const { changed } = await changeMany([id], { itemId: null })
    await tx.execute("UPDATE products SET item_id = 'milk' WHERE id = 'green-tea'")
    await undoChangeMany(changed)
    expect(await rowsOf(id)).toMatchObject([{ item_id: 'milk', product_id: 'green-tea' }])
  })
})

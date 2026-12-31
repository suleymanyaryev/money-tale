import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { backupColumns, latestVersion, restoreBackup, takeBackupData } from '@/db/backup'
import { runMigrations } from '@/db/migrations'
import { testDb } from '@/db/test-db'
import type { Backup } from '@/shared/backup/backup'
import { categoryIconNames } from '@/shared/category/category-icons'
import { shiftSeed } from '../../../scripts/demo-seed'
import { checkBackup } from './logic/restore-check'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})

const text = readFileSync('demo/seed.json', 'utf8')
const seed = JSON.parse(text) as Backup & { format: string }

/** Goes through the app's own check of a file, and then its own restore. */
async function restore(tables: Backup['tables']) {
  const check = checkBackup(JSON.stringify({ ...seed, tables }), {
    databaseVersion: latestVersion,
    columns: backupColumns,
  })
  if (!check.ok) {
    throw new Error(`The app refuses the file: ${check.refusal}`)
  }
  const tx = testDb()
  await runMigrations(tx)
  await restoreBackup(check.backup)
  return tx
}

const filled = (rows: Record<string, unknown>[]) =>
  rows.map((row) => Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null)))

const reference = (table: string, column: string, parent: string) =>
  `SELECT id, ${column} FROM ${table} WHERE ${column} IS NOT NULL AND ${column} NOT IN (SELECT id FROM ${parent})`

const references = [
  ['transactions', 'wallet_id', 'wallets'],
  ['transactions', 'category_id', 'categories'],
  ['transactions', 'item_id', 'items'],
  ['transactions', 'product_id', 'products'],
  ['transactions', 'event_id', 'events'],
  ['transactions', 'shop_id', 'shops'],
  ['transactions', 'receipt_id', 'receipts'],
  ['transactions', 'unit_id', 'units'],
  ['transactions', 'size_unit_id', 'units'],
  ['categories', 'parent_id', 'categories'],
  ['items', 'parent_id', 'items'],
  ['products', 'item_id', 'items'],
  ['products', 'unit_id', 'units'],
  ['products', 'size_unit_id', 'units'],
  ['receipts', 'wallet_id', 'wallets'],
  ['receipts', 'shop_id', 'shops'],
  ['receipts', 'event_id', 'events'],
  ['transaction_people', 'transaction_id', 'transactions'],
  ['transaction_people', 'person_id', 'people'],
  ['transaction_tags', 'transaction_id', 'transactions'],
  ['transaction_tags', 'tag_id', 'tags'],
  ['receipt_people', 'receipt_id', 'receipts'],
  ['receipt_people', 'person_id', 'people'],
  ['receipt_tags', 'receipt_id', 'receipts'],
  ['receipt_tags', 'tag_id', 'tags'],
] as const

const measures = "('kg', 'g', 'l', 'ml', 'm', 'm2')"
const lines = `(SELECT t.*, w.currency, c.kind, c.name AS category FROM transactions AS t
  JOIN wallets AS w ON w.id = t.wallet_id LEFT JOIN categories AS c ON c.id = t.category_id)`

/** Each finds the rows that break one rule of the app, so it has to find none. */
const faults: Record<string, string> = {
  ...Object.fromEntries(
    references.map(([table, column, parent]) => [
      `${table}.${column} names a missing row`,
      reference(table, column, parent),
    ]),
  ),
  'a required column is empty': `SELECT id FROM transactions
    WHERE date IS NULL OR wallet_id IS NULL OR amount IS NULL OR amount = 0 OR rate IS NULL
      OR note IS NULL OR to_finish IS NULL OR created_at IS NULL OR updated_at IS NULL`,
  'an income is money out': `SELECT id FROM ${lines} WHERE kind = 'income' AND amount < 0`,
  'money in without a category': `SELECT id FROM transactions WHERE category_id IS NULL AND amount > 0`,
  'no category and not to finish': `SELECT id FROM transactions WHERE category_id IS NULL AND to_finish = 0`,
  'a rate is not the one of the list': `SELECT id FROM ${lines} AS t
    WHERE coalesce(rate_typed, 0) = 0 AND rate IS NOT CASE
      WHEN currency = (SELECT value FROM data_settings WHERE id = 'main_currency') THEN 1.0
      ELSE (SELECT rate FROM rates WHERE rates.currency = t.currency AND start_date <= t.date
        ORDER BY start_date DESC LIMIT 1) END`,
  'a typed rate in the main currency': `SELECT id FROM ${lines} WHERE rate_typed = 1 AND currency = 'TMT'`,
  'a transfer without its two halves': `SELECT transfer_id FROM transactions
    WHERE transfer_id IS NOT NULL GROUP BY transfer_id
    HAVING sum(category_id = 'transfer' AND amount < 0) != 1
      OR sum(category_id = 'transfer' AND amount > 0) != 1
      OR count(*) - sum(category_id = 'commission' AND amount < 0) != 2
      OR count(DISTINCT date) != 1`,
  'a transfer in one currency with two amounts': `SELECT transfer_id FROM ${lines}
    WHERE category_id = 'transfer' GROUP BY transfer_id
    HAVING count(DISTINCT wallet_id) != 2 OR (count(DISTINCT currency) = 1 AND sum(amount) != 0)`,
  'a half or a fee outside a transfer': `SELECT id FROM transactions
    WHERE category_id IN ('transfer', 'commission') AND transfer_id IS NULL`,
  'a debt, transfer or correction with what it cannot have': `SELECT id FROM transactions
    WHERE category_id IN ('transfer', 'commission', 'debt', 'correction')
      AND coalesce(item_id, product_id, event_id, shop_id, receipt_id, quantity, period_start,
        price_before_discount) IS NOT NULL`,
  'a debt without exactly one person': `SELECT id FROM transactions AS t WHERE category_id = 'debt'
    AND (SELECT count(*) FROM transaction_people WHERE transaction_id = t.id) != 1`,
  'a line that differs from its receipt': `SELECT t.id FROM transactions AS t
    JOIN receipts AS r ON r.id = t.receipt_id
    WHERE t.date != r.date OR t.shop_id IS NOT r.shop_id`,
  'a receipt without lines in places 1, 2, 3 …': `SELECT r.id FROM receipts AS r
    LEFT JOIN transactions AS t ON t.receipt_id = r.id GROUP BY r.id
    HAVING count(t.id) = 0 OR min(t.position) != 1 OR max(t.position) != count(t.id)
      OR count(DISTINCT t.position) != count(t.id)`,
  'a place or a printed text outside a receipt': `SELECT id FROM transactions
    WHERE (receipt_id IS NULL) != (position IS NULL)
      OR (receipt_id IS NULL AND printed_text IS NOT NULL)`,
  'a printed total that is not the sum of the lines': `SELECT r.id FROM receipts AS r
    JOIN transactions AS t ON t.receipt_id = r.id WHERE r.printed_total IS NOT NULL
    GROUP BY r.id HAVING r.printed_total != -sum(t.amount)`,
  'half a period, or one that ends before it starts': `SELECT id FROM transactions
    WHERE (period_start IS NULL) != (period_end IS NULL) OR period_end < period_start
      OR period_start NOT GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'`,
  'an original amount that is wrong': `SELECT id FROM ${lines}
    WHERE (original_amount IS NULL) != (original_currency IS NULL)
      OR original_currency = currency OR sign(original_amount) != sign(amount)`,
  'a price before discount that is not more': `SELECT id FROM transactions
    WHERE sign(price_before_discount) != sign(amount) OR abs(price_before_discount) <= abs(amount)`,
  'a product of another item': `SELECT t.id FROM transactions AS t
    JOIN products AS p ON p.id = t.product_id WHERE t.item_id IS NOT p.item_id`,
  'a unit without a quantity': `SELECT id FROM transactions
    WHERE quantity <= 0 OR (unit_id IS NOT NULL AND quantity IS NULL)`,
  'a wrong size': `SELECT id FROM (
      SELECT id, unit_id, size_quantity, size_unit_id FROM transactions
      UNION ALL SELECT id, unit_id, size_quantity, size_unit_id FROM products)
    WHERE (size_quantity IS NULL) != (size_unit_id IS NULL) OR size_quantity <= 0
      OR (size_quantity IS NOT NULL AND (unit_id IS NULL OR unit_id IN ${measures}))`,
  'a third level': `SELECT child.id FROM items AS child JOIN items AS parent
      ON parent.id = child.parent_id WHERE parent.parent_id IS NOT NULL
    UNION ALL SELECT child.id FROM categories AS child JOIN categories AS parent
      ON parent.id = child.parent_id
      WHERE parent.parent_id IS NOT NULL OR parent.kind IS NOT child.kind`,
  'a colour on a child, or none on a parent': `SELECT id FROM categories
    WHERE (parent_id IS NULL) != (color IS NOT NULL)`,
  'an archived wallet with money in it': `SELECT id FROM wallets AS w WHERE archived = 1
    AND opening_balance + (SELECT coalesce(sum(amount), 0) FROM transactions WHERE wallet_id = w.id) != 0`,
  'a wallet below zero at the end of a day': `SELECT DISTINCT wallet_id FROM (
      SELECT wallet_id, w.opening_balance + sum(amount) OVER (PARTITION BY wallet_id ORDER BY date) AS balance
      FROM transactions AS t JOIN wallets AS w ON w.id = t.wallet_id) WHERE balance < 0`,
  'entered before it happened, or changed before it was entered': `SELECT id FROM transactions
    WHERE substr(created_at, 1, 10) < date OR updated_at < created_at`,
  'a link that is there twice': `SELECT min(id) FROM transaction_people
      GROUP BY transaction_id, person_id HAVING count(*) > 1
    UNION ALL SELECT min(id) FROM transaction_tags
      GROUP BY transaction_id, tag_id HAVING count(*) > 1`,
}

/** The whole seed, and what is left of it in the middle of a later month. */
const versions = [
  ['as it is', seed.tables],
  ['moved to 17 March 2027', shiftSeed(seed.tables, '2027-03-17')],
] as const

describe.each(versions)('the demo data %s', (_, tables) => {
  it('is restored whole', async () => {
    await restore(tables)
    const { databaseVersion, tables: stored } = await takeBackupData()

    expect(databaseVersion).toBe(latestVersion)
    expect(Object.keys(tables)).toEqual(Object.keys(stored))
    for (const [name, rows] of Object.entries(stored)) {
      expect(filled(rows), name).toEqual(tables[name])
    }
  })

  it('keeps the rules of the app', async () => {
    const tx = await restore(tables)
    const found: Record<string, unknown[]> = {}
    for (const [name, query] of Object.entries(faults)) {
      const rows = await tx.getAll(query)
      if (rows.length > 0) {
        found[name] = rows
      }
    }
    expect(found).toEqual({})
  })

  it('has every row that the migrations make', async () => {
    const fresh = testDb()
    await runMigrations(fresh)
    // The id of a starting category is random. Those of the built-in ones and the measures are not.
    const query = `SELECT c.name, parent.name AS parent, c.kind, c.icon, c.color,
        CASE WHEN c.id GLOB '*-*' THEN NULL ELSE c.id END AS fixedId
      FROM categories AS c LEFT JOIN categories AS parent ON parent.id = c.parent_id
      UNION ALL SELECT name, 'unit', NULL, NULL, NULL, id FROM units
      WHERE id IN ${measures}`
    const made = await fresh.getAll(query)
    const tx = await restore(tables)

    expect(await tx.getAll(query)).toEqual(expect.arrayContaining(made))
  })
})

describe('the seed file', () => {
  it('stays the same on its last day', () => {
    expect(shiftSeed(seed.tables, '2026-12-31')).toEqual(seed.tables)
  })

  it('has one row a line', () => {
    const rows = Object.values(seed.tables).flat()
    const rowLines = text.split('\n').filter((line) => line.startsWith('      {'))
    expect(rowLines.map((line) => JSON.parse(line.replace(/,$/, '')) as unknown)).toEqual(rows)
  })

  it('uses a name once in a list, and has only icons that the app knows', () => {
    const { items, products, categories, ...others } = seed.tables
    const lists = [
      [...items!, ...products!],
      ...['wallets', 'units', 'people', 'events', 'shops', 'tags'].map((name) => others[name]!),
      categories!.map((row) => ({ name: `${String(row.parent_id)}/${String(row.name)}` })),
    ]
    for (const list of lists) {
      const names = list.map(({ name }) => String(name).toLowerCase())
      expect(new Set(names).size).toBe(names.length)
    }
    expect(categoryIconNames).toEqual(
      expect.arrayContaining(categories!.map(({ icon }) => icon as string)),
    )
  })

  // The dates move and the texts do not.
  it('names no month and no date in a name, a note or a printed text', () => {
    const texts = Object.values(seed.tables)
      .flat()
      .flatMap((row) => [row.name, row.note, row.printed_text])
      .filter((value) => typeof value === 'string')
    const months =
      'january february march april may june july august september october november december'
    const isDated = (value: string) =>
      /январ|феврал|апрел|август|сентябр|октябр|ноябр|декабр/i.test(value) ||
      /ýanwar|fewral|sentýabr|oktýabr|noýabr|dekabr/i.test(value) ||
      /\b\d{1,2}\.\d{2}\b|\d{4}-\d{2}/.test(value) ||
      value
        .toLowerCase()
        .split(/\P{L}+/u)
        .some((word) => months.split(' ').includes(word))
    expect(texts.filter((value) => isDated(value))).toEqual([])
  })

  it('has rates that every month can start with', () => {
    const starts = seed.tables.rates!.map((row) => String(row.start_date))
    expect(starts.filter((date) => date >= '2026-12' || Number(date.slice(8)) > 28)).toEqual([])
  })

  it('has every feature', async () => {
    const tx = await restore(seed.tables)
    const row = await tx.getOptional(`SELECT
      count(*) BETWEEN 2300 AND 2800 AS transactions,
      min(date) = '2026-09-01' AND max(date) = '2026-12-31' AS months,
      count(DISTINCT receipt_id) > 250 AS receipts,
      count(DISTINCT transfer_id) > 20 AS transfers,
      sum(category_id = 'commission') > 1 AS fees,
      sum(category_id = 'debt' AND amount > 0) > 1 AS lent,
      sum(category_id = 'debt' AND amount < 0) > 1 AS borrowed,
      sum(category_id = 'correction') > 1 AS corrections,
      sum(price_before_discount IS NOT NULL) > 9 AS discounts,
      count(DISTINCT original_currency) > 2 AS originals,
      sum(rate_typed) > 1 AS typedRates,
      sum(period_start < period_end) > 0 AS periods,
      sum(printed_text IS NOT NULL) > 50 AS printedTexts,
      sum(to_finish) BETWEEN 8 AND 12 AS toFinish,
      count(DISTINCT event_id) > 2 AS events,
      sum(updated_at > created_at) > 9 AS edited,
      (SELECT sum(archived) FROM wallets) = 1 AS archivedWallet,
      (SELECT sum(archived) FROM categories) > 0 AS archivedCategory,
      (SELECT count(*) FROM transactions AS t JOIN categories AS c ON c.id = t.category_id
        WHERE c.kind = 'expense' AND t.amount > 0) = 1 AS oneRefund
      FROM transactions`)
    expect(Object.entries(row!).filter(([, isThere]) => isThere !== 1)).toEqual([])
  })
})

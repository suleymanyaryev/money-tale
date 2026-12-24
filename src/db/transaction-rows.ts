import { transferCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { readMainCurrency } from './data-settings'
import { assertExists } from './integrity'
import type { Links } from './links'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { LinkRow } from './named-lists'
import { appSchema, type Database } from './schema'

/** From the schema, so that a new column is in every write of a row. */
const storedColumns = appSchema.props.local_transactions.columns.map(
  ({ name }) => name as Exclude<keyof Database['transactions'], 'id'>,
)

export async function insertRow(tx: WriteTx, row: Database['transactions']) {
  const columns = ['id' as const, ...storedColumns]
  await tx.execute(
    `INSERT INTO transactions (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    columns.map((column) => row[column]),
  )
}

export async function writeRow(tx: WriteTx, row: Database['transactions']) {
  const assignments = storedColumns.map((column) => `${column} = ?`).join(', ')
  await tx.execute(`UPDATE transactions SET ${assignments} WHERE id = ?`, [
    ...storedColumns.map((column) => row[column]),
    row.id,
  ])
}

export async function readTransaction(tx: WriteTx, id: string) {
  await assertExists(tx, 'transactions', id, 'The transaction')
  return (await tx.getOptional<Database['transactions']>(
    'SELECT * FROM transactions WHERE id = ?',
    [id],
  ))!
}

/** A link that stays keeps its row, so a sync sees nothing change for it. */
export async function setLinks(
  tx: WriteTx,
  { table, column }: Links,
  transactionId: string,
  ids: string[],
) {
  const wanted = new Set(ids)
  const old = await tx.getAll<{ id: string; other: string }>(
    `SELECT id, ${column} AS other FROM ${table} WHERE transaction_id = ?`,
    [transactionId],
  )
  const had = new Set(old.map(({ other }) => other))
  const left = old.filter(({ other }) => !wanted.has(other))
  for (const link of left) {
    await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [link.id])
  }
  for (const other of wanted) {
    if (!had.has(other)) {
      await tx.execute(`INSERT INTO ${table} (id, transaction_id, ${column}) VALUES (?, ?, ?)`, [
        crypto.randomUUID(),
        transactionId,
        other,
      ])
    }
  }
}

export async function readWallet(tx: WriteTx, id: string, mustBeActive = true) {
  await assertExists(tx, 'wallets', id, 'The wallet')
  const wallet = (await tx.getOptional<Database['wallets']>('SELECT * FROM wallets WHERE id = ?', [
    id,
  ]))!
  if (mustBeActive && wallet.archived) {
    throw new IntegrityError(`“${wallet.name}” is archived. Bring it back to use it.`)
  }
  return wallet
}

export async function readCategory(tx: WriteTx, id: string, mustBeActive = true) {
  if (id === transferCategory.id) {
    throw new IntegrityError('Transfer is only for a transfer between two wallets.')
  }
  await assertExists(tx, 'categories', id, 'The category')
  const category = (await tx.getOptional<Database['categories']>(
    'SELECT * FROM categories WHERE id = ?',
    [id],
  ))!
  if (mustBeActive && category.archived) {
    throw new IntegrityError(`“${category.name}” is archived. Bring it back to use it.`)
  }
  return category
}

/** A row with only what a transfer, a correction or a forgiven debt has. */
export const newRow = async (
  tx: WriteTx,
  {
    transferId,
    date,
    wallet,
    amount,
    categoryId,
    note,
    at,
  }: {
    transferId: string | null
    date: string
    wallet: Database['wallets']
    amount: number
    categoryId: string
    note: string
    at: string
  },
): Promise<Database['transactions']> => ({
  id: crypto.randomUUID(),
  date,
  wallet_id: wallet.id,
  amount,
  rate: await rateOn(tx, wallet.currency, date),
  rate_typed: 0,
  category_id: categoryId,
  item_id: null,
  product_id: null,
  note,
  to_finish: 0,
  created_at: at,
  updated_at: at,
  event_id: null,
  shop_id: null,
  receipt_id: null,
  position: null,
  price_before_discount: null,
  quantity: null,
  unit_id: null,
  size_quantity: null,
  size_unit_id: null,
  period_start: null,
  period_end: null,
  original_amount: null,
  original_currency: null,
  transfer_id: transferId,
})

export function insertLink(tx: WriteTx, { table, column }: Links, link: LinkRow) {
  return tx.execute(`INSERT INTO ${table} (id, transaction_id, ${column}) VALUES (?, ?, ?)`, [
    link.id,
    link.transaction_id,
    link[column]!,
  ])
}

export async function rateOn(tx: WriteTx, currency: CurrencyCode, date: string) {
  if ((await readMainCurrency(tx)) === currency) {
    return 1
  }
  const found = await tx.getOptional<{ rate: number }>(
    'SELECT rate FROM rates WHERE currency = ? AND start_date <= ? ORDER BY start_date DESC LIMIT 1',
    [currency, date],
  )
  if (!found) {
    const day = new Date(`${date}T00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })
    throw new IntegrityError(`No ${currency} rate on ${day}`)
  }
  return found.rate
}

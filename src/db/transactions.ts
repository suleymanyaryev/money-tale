import type { CurrencyCode } from '@/shared/money/currencies'
import { readMainCurrency } from './data-settings'
import { db, powerSync } from './database'
import { assertExists, IntegrityError } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

const transactionColumns = [
  'id',
  'date',
  'wallet_id as walletId',
  'amount',
  'rate',
  'category_id as categoryId',
  'item_id as itemId',
  'note',
  'to_finish as toFinish',
  'created_at as createdAt',
] as const

/** Inside a day the rows keep the order they were entered in. */
export const transactionsOfMonthQuery = (month: string, walletId?: string) => {
  const query = db
    .selectFrom('transactions')
    .select(transactionColumns)
    .where('date', '>=', `${month}-01`)
    .where('date', '<=', `${month}-31`)
    .orderBy('date', 'desc')
    .orderBy('created_at')
  return walletId ? query.where('wallet_id', '=', walletId) : query
}

export const transactionsByIdsQuery = (ids: string[]) =>
  db.selectFrom('transactions').select(transactionColumns).where('id', 'in', ids)

/** The newest transaction by `created_at` that has the item and a category decides. */
export const lastCategoryOfItemsQuery = db
  .selectFrom('transactions as t')
  .select(['t.item_id as itemId', 't.category_id as categoryId'])
  .where('t.item_id', 'is not', null)
  .where('t.category_id', 'is not', null)
  .where('t.created_at', '=', (eb) =>
    eb
      .selectFrom('transactions as newer')
      .select((inner) => inner.fn.max('newer.created_at').as('latest'))
      .whereRef('newer.item_id', '=', 't.item_id')
      .where('newer.category_id', 'is not', null),
  )
  .$narrowType<{ itemId: string; categoryId: string }>()

export interface TransactionDraft {
  date: string
  walletId: string
  /** Whole minor units, unsigned. Adding gives it the sign of the category. */
  amount: number
  categoryId: string | null
  itemId: string | null
  note: string
  toFinish: boolean
}

export async function addTransaction(draft: TransactionDraft) {
  if (!draft.date) {
    throw new IntegrityError('A transaction needs a date')
  }
  if (!draft.walletId) {
    throw new IntegrityError('A transaction needs a wallet')
  }
  if (!draft.amount) {
    throw new IntegrityError('A transaction needs an amount')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', draft.walletId, 'The wallet')
    const wallet = (await tx.getOptional<Database['wallets']>(
      'SELECT * FROM wallets WHERE id = ?',
      [draft.walletId],
    ))!
    if (wallet.archived) {
      throw new IntegrityError(`“${wallet.name}” is archived. Bring it back to use it.`)
    }

    let sign = -1
    if (draft.categoryId) {
      await assertExists(tx, 'categories', draft.categoryId, 'The category')
      const category = (await tx.getOptional<Database['categories']>(
        'SELECT * FROM categories WHERE id = ?',
        [draft.categoryId],
      ))!
      if (category.archived) {
        throw new IntegrityError(`“${category.name}” is archived. Bring it back to use it.`)
      }
      sign = category.kind === 'income' ? 1 : -1
    }

    if (draft.itemId) {
      await assertExists(tx, 'items', draft.itemId, 'The item')
    }

    const rate = await rateOn(tx, wallet.currency, draft.date)
    const now = new Date().toISOString()
    const row: Database['transactions'] = {
      id: crypto.randomUUID(),
      date: draft.date,
      wallet_id: draft.walletId,
      amount: sign * draft.amount,
      rate,
      category_id: draft.categoryId,
      item_id: draft.itemId,
      note: draft.note,
      to_finish: draft.toFinish || !draft.categoryId ? 1 : 0,
      created_at: now,
      updated_at: now,
    }
    await tx.execute(
      'INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        row.id,
        row.date,
        row.wallet_id,
        row.amount,
        row.rate,
        row.category_id,
        row.item_id,
        row.note,
        row.to_finish,
        row.created_at,
        row.updated_at,
      ],
    )
    return row
  })
}

async function rateOn(tx: WriteTx, currency: CurrencyCode, date: string) {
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

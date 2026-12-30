import { sql } from 'kysely'
import { correctionCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { headerUseSql, isInHeader, type HeaderUse } from './header-uses'
import { assertExists } from './integrity'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { assertNameFree } from './named-lists'
import type { Database } from './schema'
import { insertRow, newRow, readWallet } from './transaction-rows'

/** The balance is the opening balance plus the wallet's transactions, worked out here, never stored. */
export const walletsQuery = db
  .selectFrom('wallets')
  .select((eb) => [
    'id',
    'name',
    'currency',
    'opening_balance as openingBalance',
    eb(
      'opening_balance',
      '+',
      eb.fn.coalesce(
        eb
          .selectFrom('transactions')
          .select((inner) => inner.fn.sum<number>('amount').as('total'))
          .whereRef('transactions.wallet_id', '=', 'wallets.id'),
        eb.lit(0),
      ),
    ).as('balance'),
    'archived',
  ])
  .orderBy('position')

/** Without the balances, which take long over many transactions. */
export const walletNamesQuery = db.selectFrom('wallets').select(['id', 'name']).orderBy('position')

export const usedCurrenciesQuery = db.selectFrom('wallets').select('currency').distinct()

/** One row, for `whyNotDelete`: whether a transaction and whether a receipt header has this wallet. */
export const walletUsesQuery = (id: string) =>
  db
    .selectFrom('wallets')
    .select([
      sql<number>`EXISTS (SELECT 1 FROM transactions WHERE wallet_id = wallets.id)`.as(
        'hasTransactions',
      ),
      sql<number>`EXISTS (${sql.raw(headerUseSql(header, 'wallets.id'))})`.as('inHeader'),
    ])
    .where('id', '=', id)

export interface WalletDraft {
  /** Missing for a new wallet. */
  id?: string
  name: string
  currency: CurrencyCode
  openingBalance: number
}

export async function saveWallet(draft: WalletDraft) {
  const name = draft.name.trim()
  if (!name) {
    throw new IntegrityError('A wallet needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, walletNames, name, draft.id)
    const now = new Date().toISOString()

    if (draft.id) {
      await assertExists(tx, 'wallets', draft.id)
      await assertNotArchived(tx, draft.id)
      const before = await tx.getOptional<{ currency: string }>(
        'SELECT currency FROM wallets WHERE id = ?',
        [draft.id],
      )
      if (before!.currency !== draft.currency) {
        if (await hasTransactions(tx, draft.id)) {
          throw new IntegrityError(
            'The currency cannot change, because the wallet has transactions.',
          )
        }
        if (await isInHeader(tx, header, draft.id)) {
          throw new IntegrityError(
            'The currency cannot change, because the wallet is in the header of a receipt.',
          )
        }
      }
      await tx.execute(
        'UPDATE wallets SET name = ?, currency = ?, opening_balance = ?, updated_at = ? WHERE id = ?',
        [name, draft.currency, draft.openingBalance, now, draft.id],
      )
      return draft.id
    }

    const last = await tx.getOptional<{ position: number | null }>(
      'SELECT MAX(position) AS position FROM wallets',
    )
    const id = crypto.randomUUID()
    await tx.execute(
      'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      [id, name, draft.currency, draft.openingBalance, (last?.position ?? -1) + 1, now, now],
    )
    return id
  })
}

export async function moveWallet(id: string, direction: 'up' | 'down') {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    await assertNotArchived(tx, id)
    const here = (await tx.getOptional<{ position: number }>(
      'SELECT position FROM wallets WHERE id = ?',
      [id],
    ))!
    const up = direction === 'up'
    const neighbour = await tx.getOptional<{ id: string; position: number }>(
      `SELECT id, position FROM wallets WHERE archived = 0 AND position ${up ? '<' : '>'} ? ORDER BY position ${up ? 'DESC' : 'ASC'} LIMIT 1`,
      [here.position],
    )
    if (!neighbour) {
      return
    }

    const now = new Date().toISOString()
    const update = 'UPDATE wallets SET position = ?, updated_at = ? WHERE id = ?'
    await tx.execute(update, [neighbour.position, now, id])
    await tx.execute(update, [here.position, now, neighbour.id])
  })
}

const header: HeaderUse = { table: 'receipts', column: 'wallet_id', key: 'walletId' }
const walletNames = { table: 'wallets', noun: 'wallet' } as const

async function hasTransactions(tx: WriteTx, walletId: string) {
  return Boolean(
    await tx.getOptional('SELECT id FROM transactions WHERE wallet_id = ? LIMIT 1', [walletId]),
  )
}

async function assertNotArchived(tx: WriteTx, id: string) {
  const row = await tx.getOptional<{ archived: number }>(
    'SELECT archived FROM wallets WHERE id = ?',
    [id],
  )
  if (row?.archived) {
    throw new IntegrityError('An archived wallet cannot be changed. Bring it back first.')
  }
}

async function readBalance(tx: WriteTx, id: string) {
  const row = await tx.getOptional<{ balance: number }>(
    'SELECT opening_balance + COALESCE((SELECT SUM(amount) FROM transactions WHERE wallet_id = wallets.id), 0) AS balance FROM wallets WHERE id = ?',
    [id],
  )
  return row!.balance
}

export async function countWallet({
  walletId,
  counted,
  date,
}: {
  walletId: string
  /** Whole minor units, below zero for a wallet that owes. */
  counted: number
  date: string
}) {
  return powerSync.writeTransaction(async (tx) => {
    const wallet = await readWallet(tx, walletId)
    const amount = counted - (await readBalance(tx, walletId))
    if (amount === 0) {
      return
    }
    const row = await newRow(tx, {
      transferId: null,
      date,
      wallet,
      amount,
      categoryId: correctionCategory.id,
      note: '',
      at: new Date().toISOString(),
    })
    await insertRow(tx, row)
    return row
  })
}

/** The wallet keeps its place, so it returns there when brought back. */
export async function archiveWallet(id: string) {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    if ((await readBalance(tx, id)) !== 0) {
      throw new IntegrityError(
        'A wallet with money in it cannot be archived. Its balance must be zero.',
      )
    }
    await tx.execute('UPDATE wallets SET archived = 1, updated_at = ? WHERE id = ?', [
      new Date().toISOString(),
      id,
    ])
  })
}

export async function unarchiveWallet(id: string) {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    await tx.execute('UPDATE wallets SET archived = 0, updated_at = ? WHERE id = ?', [
      new Date().toISOString(),
      id,
    ])
  })
}

export async function deleteWallet(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    if (await hasTransactions(tx, id)) {
      throw new IntegrityError('This wallet has transactions, so it cannot be deleted.')
    }
    if (await isInHeader(tx, header, id)) {
      throw new IntegrityError(
        'This wallet is in the header of a receipt, so it cannot be deleted.',
      )
    }
    const row = await tx.getOptional<Database['wallets']>('SELECT * FROM wallets WHERE id = ?', [
      id,
    ])
    await tx.execute('DELETE FROM wallets WHERE id = ?', [id])
    return row!
  })
}

export async function restoreWallet(row: Database['wallets']) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, walletNames, row.name, row.id)
    // A wallet added after the delete may hold this position; it and those after it move down.
    const taken = await tx.getOptional('SELECT id FROM wallets WHERE position = ?', [row.position])
    if (taken) {
      await tx.execute('UPDATE wallets SET position = position + 1 WHERE position >= ?', [
        row.position,
      ])
    }
    await tx.execute(
      'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        row.id,
        row.name,
        row.currency,
        row.opening_balance,
        row.position,
        row.archived,
        row.created_at,
        row.updated_at,
      ],
    )
  })
}

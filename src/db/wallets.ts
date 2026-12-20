import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { assertExists, assertUnique, IntegrityError } from './integrity'
import type { MigrationTx } from './migrations'

/** Every wallet in the user's order. The balance is worked out here and never stored. */
export const walletsQuery = db
  .selectFrom('wallets')
  .select(['id', 'name', 'currency', 'opening_balance as balance', 'archived'])
  .orderBy('position')

/** The currencies of the wallets still in use, each once. */
export const usedCurrenciesQuery = db
  .selectFrom('wallets')
  .select('currency')
  .distinct()
  .where('archived', '=', 0)

export interface WalletDraft {
  /** Missing for a new wallet. */
  id?: string
  name: string
  currency: CurrencyCode
  openingBalance: number
}

/** Adds the wallet last in the list, or changes the one with `id`. Resolves to its id. */
export async function saveWallet(draft: WalletDraft) {
  const name = draft.name.trim()
  if (!name) throw new IntegrityError('A wallet needs a name')

  return powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'wallets', 'name', name, draft.id)
    const now = new Date().toISOString()

    if (draft.id) {
      await assertExists(tx, 'wallets', draft.id)
      await assertNotArchived(tx, draft.id)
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

/** Swaps the wallet with its neighbour in the visible list, past any archived wallets between. */
export async function moveWallet(id: string, direction: 'up' | 'down') {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    const here = (await tx.getOptional<{ position: number }>(
      'SELECT position FROM wallets WHERE id = ?',
      [id],
    ))!
    const up = direction === 'up'
    const neighbour = await tx.getOptional<{ id: string; position: number }>(
      `SELECT id, position FROM wallets WHERE archived = 0 AND position ${up ? '<' : '>'} ? ORDER BY position ${up ? 'DESC' : 'ASC'} LIMIT 1`,
      [here.position],
    )
    if (!neighbour) return

    const now = new Date().toISOString()
    const update = 'UPDATE wallets SET position = ?, updated_at = ? WHERE id = ?'
    await tx.execute(update, [neighbour.position, now, id])
    await tx.execute(update, [here.position, now, neighbour.id])
  })
}

async function assertNotArchived(tx: MigrationTx, id: string) {
  const row = await tx.getOptional<{ archived: number }>(
    'SELECT archived FROM wallets WHERE id = ?',
    [id],
  )
  if (row?.archived)
    throw new IntegrityError('An archived wallet cannot be changed. Bring it back first.')
}

/** The wallet keeps its place, so it returns there when brought back. */
export async function archiveWallet(id: string) {
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    // The balance is the opening balance until transactions exist.
    const row = await tx.getOptional<{ balance: number }>(
      'SELECT opening_balance AS balance FROM wallets WHERE id = ?',
      [id],
    )
    if (row!.balance !== 0) {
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

export interface WalletRow {
  id: string
  name: string
  currency: CurrencyCode
  opening_balance: number
  position: number
  archived: number
  created_at: string
  updated_at: string
}

/** Resolves to the row that was removed, for `restoreWallet`. */
export async function deleteWallet(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'wallets', id)
    const row = await tx.getOptional<WalletRow>('SELECT * FROM wallets WHERE id = ?', [id])
    await tx.execute('DELETE FROM wallets WHERE id = ?', [id])
    return row!
  })
}

/** Puts a deleted wallet back as it was, unless its name has been taken since. */
export async function restoreWallet(row: WalletRow) {
  await powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'wallets', 'name', row.name, row.id)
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

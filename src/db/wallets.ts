import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { assertExists, assertUnique, IntegrityError } from './integrity'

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

import { sql } from 'kysely'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type ShopRow = Database['shops']

export const shopsQuery = db.selectFrom('shops').select(['id', 'name'])

export const shopsUsesQuery = db
  .selectFrom('shops')
  .select([
    'id',
    'name',
    sql<number>`(SELECT count(*) FROM transactions WHERE shop_id = shops.id)`.as('uses'),
  ])

/** The label is the item, or the category when there is none. */
export const latestTransactionsOfShopQuery = (shopId: string) =>
  db
    .selectFrom('transactions as t')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .leftJoin('items as i', 'i.id', 't.item_id')
    .leftJoin('categories as c', 'c.id', 't.category_id')
    .select([
      't.id',
      't.date',
      't.amount',
      'w.currency',
      sql<string | null>`coalesce(i.name, c.name)`.as('label'),
    ])
    .where('t.shop_id', '=', shopId)
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .limit(5)

/** Made only by choosing "Create …" in the suggestions. */
export async function addShop(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A shop needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, trimmed)
    const now = new Date().toISOString()
    const row: ShopRow = {
      id: crypto.randomUUID(),
      name: trimmed,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

export async function saveShop({ id, name }: { id: string; name: string }) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A shop needs a name')
  }

  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'shops', id, 'The shop')
    await assertNameFree(tx, trimmed, id)
    await tx.execute('UPDATE shops SET name = ?, updated_at = ? WHERE id = ?', [
      trimmed,
      new Date().toISOString(),
      id,
    ])
  })
}

async function readShop(tx: WriteTx, id: string) {
  await assertExists(tx, 'shops', id, 'The shop')
  return (await tx.getOptional<ShopRow>('SELECT * FROM shops WHERE id = ?', [id]))!
}

/** The removed row and the ids of the transactions that moved, so that `restoreShop` can undo it. */
export async function mergeShop(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readShop(tx, mergedId)
    const kept = await readShop(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A shop cannot be merged into itself.')
    }
    const moved = await tx.getAll<{ id: string }>('SELECT id FROM transactions WHERE shop_id = ?', [
      removed.id,
    ])
    const movedIds = moved.map((transaction) => transaction.id)
    await moveTransactions(tx, movedIds, kept.id)
    await tx.execute('DELETE FROM shops WHERE id = ?', [removed.id])
    return { row: removed, movedIds }
  })
}

export async function deleteShop(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readShop(tx, id)
    const used = await tx.getOptional('SELECT id FROM transactions WHERE shop_id = ? LIMIT 1', [id])
    if (used) {
      throw new IntegrityError(`“${row.name}” has transactions. Merge it into another shop first.`)
    }
    await tx.execute('DELETE FROM shops WHERE id = ?', [id])
    return row
  })
}

async function moveTransactions(tx: WriteTx, ids: string[], shopId: string) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute('UPDATE transactions SET shop_id = ?, updated_at = ? WHERE id = ?', [
      shopId,
      now,
      id,
    ])
  }
}

/** Refuses when the name is used again. After a merge, `movedIds` go back to the row. */
export async function restoreShop(row: ShopRow, movedIds: string[] = []) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, row.name, row.id)
    await insertRow(tx, row)
    await moveTransactions(tx, movedIds, row.id)
  })
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'shops', 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another shop already has this name.')
      : error
  })
}

function insertRow(tx: WriteTx, row: ShopRow) {
  return tx.execute('INSERT INTO shops (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    row.id,
    row.name,
    row.created_at,
    row.updated_at,
  ])
}

import { sql } from 'kysely'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type NamedTable = 'people' | 'tags' | 'events' | 'shops'

/**
 * People, tags, events and shops work the same way: a name that transactions point at. People and
 * tags are pointed at by link rows, events and shops by a column of `transactions`.
 */
export interface NamedList<T extends NamedTable> {
  table: T
  /** Such as "person". */
  noun: string
  use: {
    table: 'transaction_people' | 'transaction_tags' | 'transactions'
    column: 'person_id' | 'tag_id' | 'event_id' | 'shop_id'
  }
}

/** A row of a link table: the transaction and, under the name of `use.column`, the other id. */
export interface LinkRow {
  id: string
  transaction_id: string
  [column: string]: string
}

const article = (noun: string) => (/^[aeiou]/.test(noun) ? 'An' : 'A')

export function usesOf<T extends NamedTable>({ table, use }: NamedList<T>) {
  const id = sql.ref(table + '.id')
  return sql<number>`(SELECT count(*) FROM ${sql.table(use.table)} WHERE ${sql.ref(use.column)} = ${id})`.as(
    'uses',
  )
}

/** The five newest transactions, to which the caller adds the join or filter for one name. */
export const latestTransactions = () =>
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
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .limit(5)

export function checkedName({ noun }: NamedList<NamedTable>, name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError(`${article(noun)} ${noun} needs a name`)
  }
  if (trimmed.includes('_')) {
    throw new IntegrityError(`${article(noun)} ${noun} name cannot have _ in it. Use a space.`)
  }
  return trimmed
}

export async function assertNameFree<T extends NamedTable>(
  tx: WriteTx,
  { table, noun }: NamedList<T>,
  name: string,
  exceptId?: string,
) {
  await assertUnique(tx, table, 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError(`Another ${noun} already has this name.`)
      : error
  })
}

async function readNamed<T extends NamedTable>(tx: WriteTx, list: NamedList<T>, id: string) {
  await assertExists(tx, list.table, id, `The ${list.noun}`)
  return (await tx.getOptional<Database[T]>(`SELECT * FROM ${list.table} WHERE id = ?`, [id]))!
}

function insertRow<T extends NamedTable>(tx: WriteTx, { table }: NamedList<T>, row: Database[T]) {
  const columns = Object.keys(row)
  return tx.execute(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(row),
  )
}

/** `extra` holds the columns beyond the name, such as the dates of an event. */
export async function addNamed<T extends NamedTable>(
  list: NamedList<T>,
  name: string,
  extra: Partial<Database[T]> = {},
) {
  const trimmed = checkedName(list, name)
  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, list, trimmed)
    const now = new Date().toISOString()
    const row = {
      id: crypto.randomUUID(),
      name: trimmed,
      ...extra,
      created_at: now,
      updated_at: now,
    } as Database[T]
    await insertRow(tx, list, row)
    return row
  })
}

export async function saveNamed<T extends NamedTable>(
  list: NamedList<T>,
  id: string,
  name: string,
) {
  const trimmed = checkedName(list, name)
  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, list.table, id, `The ${list.noun}`)
    await assertNameFree(tx, list, trimmed, id)
    await tx.execute(`UPDATE ${list.table} SET name = ?, updated_at = ? WHERE id = ?`, [
      trimmed,
      new Date().toISOString(),
      id,
    ])
  })
}

export async function deleteNamed<T extends NamedTable>(list: NamedList<T>, id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readNamed(tx, list, id)
    const { table, column } = list.use
    const used = await tx.getOptional(`SELECT id FROM ${table} WHERE ${column} = ? LIMIT 1`, [id])
    if (used) {
      throw new IntegrityError(
        `“${row.name}” has transactions. Merge it into another ${list.noun} first.`,
      )
    }
    await tx.execute(`DELETE FROM ${list.table} WHERE id = ?`, [id])
    return row
  })
}

async function readPair<T extends NamedTable>(
  tx: WriteTx,
  list: NamedList<T>,
  mergedId: string,
  keepId: string,
) {
  const removed = await readNamed(tx, list, mergedId)
  const kept = await readNamed(tx, list, keepId)
  if (removed.id === kept.id) {
    throw new IntegrityError(`${article(list.noun)} ${list.noun} cannot be merged into itself.`)
  }
  return { removed, kept }
}

/**
 * For a list pointed at by link rows. Returns the removed row, the ids of the links that moved to
 * the kept name and the link rows that were deleted because the transaction already had the kept
 * name, so that `restoreLinked` can undo it.
 */
export async function mergeLinked<T extends NamedTable>(
  list: NamedList<T>,
  mergedId: string,
  keepId: string,
) {
  const { table, column } = list.use
  return powerSync.writeTransaction(async (tx) => {
    const { removed, kept } = await readPair(tx, list, mergedId, keepId)
    const links = await tx.getAll<LinkRow>(`SELECT * FROM ${table} WHERE ${column} = ?`, [
      removed.id,
    ])
    const keptOn = await tx.getAll<{ transaction_id: string }>(
      `SELECT transaction_id FROM ${table} WHERE ${column} = ?`,
      [kept.id],
    )
    const hasKept = new Set(keptOn.map((link) => link.transaction_id))
    const movedIds: string[] = []
    const deletedLinks: LinkRow[] = []
    for (const link of links) {
      if (hasKept.has(link.transaction_id)) {
        await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [link.id])
        deletedLinks.push(link)
      } else {
        await tx.execute(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, [kept.id, link.id])
        movedIds.push(link.id)
      }
    }
    await tx.execute(`DELETE FROM ${list.table} WHERE id = ?`, [removed.id])
    return { row: removed, movedIds, deletedLinks }
  })
}

/**
 * Refuses when the name is used again. After a merge, `movedIds` go back to the row and
 * `deletedLinks` are inserted again, unless their transaction has been deleted since.
 */
export async function restoreLinked<T extends NamedTable>(
  list: NamedList<T>,
  row: Database[T],
  movedIds: string[] = [],
  deletedLinks: LinkRow[] = [],
) {
  const { table, column } = list.use
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, list, row.name, row.id)
    await insertRow(tx, list, row)
    for (const id of movedIds) {
      await tx.execute(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, [row.id, id])
    }
    for (const link of deletedLinks) {
      await tx.execute(
        `INSERT INTO ${table} (id, transaction_id, ${column}) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM transactions WHERE id = ?)`,
        [link.id, link.transaction_id, link[column]!, link.transaction_id],
      )
    }
  })
}

async function moveTransactions<T extends NamedTable>(
  tx: WriteTx,
  { use }: NamedList<T>,
  ids: string[],
  toId: string,
) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute(`UPDATE transactions SET ${use.column} = ?, updated_at = ? WHERE id = ?`, [
      toId,
      now,
      id,
    ])
  }
}

/**
 * For a list pointed at by a column of `transactions`. Returns the removed row and the ids of the
 * transactions that moved, so that `restoreOnTransactions` can undo it.
 */
export async function mergeOnTransactions<T extends NamedTable>(
  list: NamedList<T>,
  mergedId: string,
  keepId: string,
) {
  return powerSync.writeTransaction(async (tx) => {
    const { removed, kept } = await readPair(tx, list, mergedId, keepId)
    const moved = await tx.getAll<{ id: string }>(
      `SELECT id FROM transactions WHERE ${list.use.column} = ?`,
      [removed.id],
    )
    const movedIds = moved.map((transaction) => transaction.id)
    await moveTransactions(tx, list, movedIds, kept.id)
    await tx.execute(`DELETE FROM ${list.table} WHERE id = ?`, [removed.id])
    return { row: removed, movedIds }
  })
}

/** Refuses when the name is used again. After a merge, `movedIds` go back to the row. */
export async function restoreOnTransactions<T extends NamedTable>(
  list: NamedList<T>,
  row: Database[T],
  movedIds: string[] = [],
) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, list, row.name, row.id)
    await insertRow(tx, list, row)
    await moveTransactions(tx, list, movedIds, row.id)
  })
}

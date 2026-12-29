import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import {
  headerUseSql,
  isInHeader,
  mergeInOpenHeader,
  restoreOpenHeader,
  type HeaderUse,
  type OpenHeaderMove,
} from './header-uses'
import { assertExists, assertUnique } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type NamedTable = 'people' | 'tags' | 'events' | 'shops'

/**
 * People, tags, events and shops work the same way: a name that transactions point at. People and
 * tags are pointed at by link rows, events and shops by a column of `transactions`. The headers of
 * receipts point at them in the same way.
 */
export interface NamedList<T extends NamedTable> {
  table: T
  /** Such as "person". */
  noun: string
  use: {
    table: 'transaction_people' | 'transaction_tags' | 'transactions'
    column: 'person_id' | 'tag_id' | 'event_id' | 'shop_id'
  }
  header: HeaderUse
}

/** A row of a link table of transactions or of receipts. */
interface AnyLinkRow {
  id: string
  [column: string]: string
}

export interface LinkRow extends AnyLinkRow {
  transaction_id: string
}

/** The links that moved to the kept name, and those deleted because the kept name was there too. */
interface MovedLinks {
  ids: string[]
  deletedLinks: AnyLinkRow[]
}

/** What `restoreLinked` needs to undo a merge. */
export interface LinkedMove {
  keptId: string
  transactions: MovedLinks
  receipts: MovedLinks
  openHeader?: OpenHeaderMove
}

/** What `restoreOnColumn` needs to undo a merge: the ids of the rows that moved. */
export interface ColumnMove {
  keptId: string
  transactions: string[]
  receipts: string[]
  openHeader?: OpenHeaderMove
}

const article = (noun: string) => (/^[aeiou]/.test(noun) ? 'An' : 'A')

export function usesOf<T extends NamedTable>({ table, use }: NamedList<T>) {
  const id = sql.ref(table + '.id')
  return sql<number>`(SELECT count(*) FROM ${sql.table(use.table)} WHERE ${sql.ref(use.column)} = ${id})`.as(
    'uses',
  )
}

export const inHeaderOf = <T extends NamedTable>({ table, header }: NamedList<T>) =>
  sql<number>`EXISTS (${sql.raw(headerUseSql(header, table + '.id'))})`.as('inHeader')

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

export function checkedName({ noun }: Pick<NamedList<NamedTable>, 'noun'>, name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError(`${article(noun)} ${noun} needs a name`)
  }
  if (trimmed.includes('_')) {
    throw new IntegrityError(`${article(noun)} ${noun} name cannot have _ in it. Use a space.`)
  }
  return trimmed
}

/** Wallets and units use it too, though neither is a `NamedList`. */
export async function assertNameFree(
  tx: WriteTx,
  { table, noun }: { table: NamedTable | 'units' | 'wallets'; noun: string },
  name: string,
  exceptId?: string,
) {
  await assertUnique(tx, table, 'name', name, {
    exceptId,
    message: `Another ${noun} already has this name.`,
  })
}

async function readNamed<T extends NamedTable>(tx: WriteTx, list: NamedList<T>, id: string) {
  await assertExists(tx, list.table, id, `The ${list.noun}`)
  return (await tx.getOptional<Database[T]>(`SELECT * FROM ${list.table} WHERE id = ?`, [id]))!
}

function insertRow<T extends NamedTable>(
  tx: WriteTx,
  { table }: Pick<NamedList<T>, 'table'>,
  row: Database[T],
) {
  const columns = Object.keys(row)
  return tx.execute(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(row),
  )
}

/** `extra` holds the columns beyond the name, such as the dates of an event. */
export const addNamed = <T extends NamedTable>(
  list: NamedList<T>,
  name: string,
  extra: Partial<Database[T]> = {},
) => powerSync.writeTransaction((tx) => insertNamed(tx, list, name, extra))

export async function insertNamed<T extends NamedTable>(
  tx: WriteTx,
  list: Pick<NamedList<T>, 'table' | 'noun'>,
  name: string,
  extra: Partial<Database[T]> = {},
) {
  const trimmed = checkedName(list, name)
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
    if (await isInHeader(tx, list.header, id)) {
      throw new IntegrityError(
        `“${row.name}” is in the header of a receipt. Merge it into another ${list.noun} first.`,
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

interface LinkTable {
  table: string
  column: string
  parentColumn: 'transaction_id' | 'receipt_id'
}

const linkTables = <T extends NamedTable>({ use, header }: NamedList<T>) => ({
  transactions: { ...use, parentColumn: 'transaction_id' } as const,
  receipts: {
    table: header.table,
    column: header.column,
    parentColumn: 'receipt_id',
  } as const,
})

async function moveLinks(
  tx: WriteTx,
  { table, column, parentColumn }: LinkTable,
  removedId: string,
  keptId: string,
): Promise<MovedLinks> {
  const links = await tx.getAll<AnyLinkRow>(`SELECT * FROM ${table} WHERE ${column} = ?`, [
    removedId,
  ])
  const keptLinks = await tx.getAll<AnyLinkRow>(`SELECT * FROM ${table} WHERE ${column} = ?`, [
    keptId,
  ])
  const hasKept = new Set(keptLinks.map((link) => link[parentColumn]))
  const ids: string[] = []
  const deletedLinks: AnyLinkRow[] = []
  for (const link of links) {
    if (hasKept.has(link[parentColumn])) {
      await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [link.id])
      deletedLinks.push(link)
    } else {
      await tx.execute(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, [keptId, link.id])
      ids.push(link.id)
    }
  }
  return { ids, deletedLinks }
}

async function moveLinksBack(
  tx: WriteTx,
  { table, column, parentColumn }: LinkTable,
  { ids, deletedLinks }: MovedLinks,
  keptId: string,
  toId: string,
) {
  for (const id of ids) {
    await tx.execute(`UPDATE ${table} SET ${column} = ? WHERE id = ? AND ${column} = ?`, [
      toId,
      id,
      keptId,
    ])
  }
  for (const link of deletedLinks) {
    await tx.execute(
      `INSERT INTO ${table} (id, ${parentColumn}, ${column}) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM ${table} WHERE ${parentColumn} = ? AND ${column} = ?)`,
      [link.id, link[parentColumn]!, link[column]!, link[parentColumn]!, keptId],
    )
  }
}

/**
 * For a list pointed at by link rows. Where a transaction or a receipt already has the kept name,
 * the link to the removed one is deleted.
 */
export async function mergeLinked<T extends NamedTable>(
  list: NamedList<T>,
  mergedId: string,
  keepId: string,
) {
  const links = linkTables(list)
  return powerSync.writeTransaction(async (tx) => {
    const { removed, kept } = await readPair(tx, list, mergedId, keepId)
    const move: LinkedMove = {
      keptId: kept.id,
      transactions: await moveLinks(tx, links.transactions, removed.id, kept.id),
      receipts: await moveLinks(tx, links.receipts, removed.id, kept.id),
      openHeader: await mergeInOpenHeader(tx, list.header, removed.id, kept.id),
    }
    await tx.execute(`DELETE FROM ${list.table} WHERE id = ?`, [removed.id])
    return { row: removed, move }
  })
}

/**
 * Refuses when the name is used again. After a merge, `move` goes back to the row, except where
 * the kept name has been removed since.
 */
export async function restoreLinked<T extends NamedTable>(
  list: NamedList<T>,
  row: Database[T],
  move?: LinkedMove,
) {
  const links = linkTables(list)
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, list, row.name, row.id)
    await insertRow(tx, list, row)
    if (move) {
      await moveLinksBack(tx, links.transactions, move.transactions, move.keptId, row.id)
      await moveLinksBack(tx, links.receipts, move.receipts, move.keptId, row.id)
    }
    if (move?.openHeader) {
      await restoreOpenHeader(tx, move.openHeader)
    }
  })
}

async function idsWith(tx: WriteTx, table: string, column: string, id: string) {
  const rows = await tx.getAll<{ id: string }>(`SELECT id FROM ${table} WHERE ${column} = ?`, [id])
  return rows.map((row) => row.id)
}

async function moveRows(
  tx: WriteTx,
  { use, header }: NamedList<NamedTable>,
  { transactions, receipts }: ColumnMove,
  fromId: string,
  toId: string,
) {
  const now = new Date().toISOString()
  for (const [{ table, column }, ids] of [
    [use, transactions],
    [header, receipts],
  ] as const) {
    for (const id of ids) {
      await tx.execute(
        `UPDATE ${table} SET ${column} = ?, updated_at = ? WHERE id = ? AND ${column} = ?`,
        [toId, now, id, fromId],
      )
    }
  }
}

/** Also a line that came into its receipt after the merge has the shop of the header. */
const alignShops = (tx: WriteTx) =>
  tx.execute(
    `UPDATE transactions SET updated_at = ?, shop_id = (SELECT shop_id FROM receipts WHERE id = receipt_id)
    WHERE receipt_id IN (SELECT id FROM receipts) AND shop_id IS NOT (SELECT shop_id FROM receipts WHERE id = receipt_id)`,
    [new Date().toISOString()],
  )

/** For a list pointed at by a column of `transactions` and of `receipts`. */
export async function mergeOnColumn<T extends NamedTable>(
  list: NamedList<T>,
  mergedId: string,
  keepId: string,
) {
  const { use, header } = list
  return powerSync.writeTransaction(async (tx) => {
    const { removed, kept } = await readPair(tx, list, mergedId, keepId)
    const move: ColumnMove = {
      keptId: kept.id,
      transactions: await idsWith(tx, use.table, use.column, removed.id),
      receipts: await idsWith(tx, header.table, header.column, removed.id),
      openHeader: await mergeInOpenHeader(tx, header, removed.id, kept.id),
    }
    await moveRows(tx, list, move, removed.id, kept.id)
    await tx.execute(`DELETE FROM ${list.table} WHERE id = ?`, [removed.id])
    return { row: removed, move }
  })
}

/**
 * Refuses when the name is used again. After a merge, `move` goes back to the row, except what no
 * longer has the kept name.
 */
export async function restoreOnColumn<T extends NamedTable>(
  list: NamedList<T>,
  row: Database[T],
  move?: ColumnMove,
) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, list, row.name, row.id)
    await insertRow(tx, list, row)
    if (move) {
      await moveRows(tx, list, move, move.keptId, row.id)
      if (list.table === 'shops') {
        await alignShops(tx)
      }
    }
    if (move?.openHeader) {
      await restoreOpenHeader(tx, move.openHeader)
    }
  })
}

import { sql } from 'kysely'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type TagRow = Database['tags']
type TagLink = Database['transaction_tags']

export const tagsQuery = db.selectFrom('tags').select(['id', 'name'])

export const tagsUsesQuery = db
  .selectFrom('tags')
  .select([
    'id',
    'name',
    sql<number>`(SELECT count(*) FROM transaction_tags WHERE tag_id = tags.id)`.as('uses'),
  ])

/** The label is the item, or the category when there is none. */
export const latestTransactionsOfTagQuery = (tagId: string) =>
  db
    .selectFrom('transaction_tags as link')
    .innerJoin('transactions as t', 't.id', 'link.transaction_id')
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
    .where('link.tag_id', '=', tagId)
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .limit(5)

/** Made only by choosing "Create …" in the suggestions. */
export async function addTag(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A tag needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, trimmed)
    const now = new Date().toISOString()
    const row: TagRow = {
      id: crypto.randomUUID(),
      name: trimmed,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

export async function saveTag({ id, name }: { id: string; name: string }) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A tag needs a name')
  }

  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'tags', id, 'The tag')
    await assertNameFree(tx, trimmed, id)
    await tx.execute('UPDATE tags SET name = ?, updated_at = ? WHERE id = ?', [
      trimmed,
      new Date().toISOString(),
      id,
    ])
  })
}

async function readTag(tx: WriteTx, id: string) {
  await assertExists(tx, 'tags', id, 'The tag')
  return (await tx.getOptional<TagRow>('SELECT * FROM tags WHERE id = ?', [id]))!
}

/**
 * The removed row, the ids of the links that moved to the kept tag and the link rows that were
 * deleted because the transaction already had the kept tag, so that `restoreTag` can undo it.
 */
export async function mergeTag(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readTag(tx, mergedId)
    const kept = await readTag(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A tag cannot be merged into itself.')
    }
    const links = await tx.getAll<TagLink>('SELECT * FROM transaction_tags WHERE tag_id = ?', [
      removed.id,
    ])
    const keptOn = await tx.getAll<{ transaction_id: string }>(
      'SELECT transaction_id FROM transaction_tags WHERE tag_id = ?',
      [kept.id],
    )
    const hasKept = new Set(keptOn.map((link) => link.transaction_id))
    const movedLinkIds: string[] = []
    const deletedLinks: TagLink[] = []
    for (const link of links) {
      if (hasKept.has(link.transaction_id)) {
        await tx.execute('DELETE FROM transaction_tags WHERE id = ?', [link.id])
        deletedLinks.push(link)
      } else {
        await tx.execute('UPDATE transaction_tags SET tag_id = ? WHERE id = ?', [kept.id, link.id])
        movedLinkIds.push(link.id)
      }
    }
    await tx.execute('DELETE FROM tags WHERE id = ?', [removed.id])
    return { row: removed, movedLinkIds, deletedLinks }
  })
}

export async function deleteTag(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readTag(tx, id)
    const used = await tx.getOptional('SELECT id FROM transaction_tags WHERE tag_id = ? LIMIT 1', [
      id,
    ])
    if (used) {
      throw new IntegrityError(`“${row.name}” has transactions. Merge it into another tag first.`)
    }
    await tx.execute('DELETE FROM tags WHERE id = ?', [id])
    return row
  })
}

/**
 * Refuses when the name is used again. After a merge, `movedLinkIds` go back to the row and
 * `deletedLinks` are inserted again, unless their transaction has been deleted since.
 */
export async function restoreTag(
  row: TagRow,
  movedLinkIds: string[] = [],
  deletedLinks: TagLink[] = [],
) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, row.name, row.id)
    await insertRow(tx, row)
    for (const id of movedLinkIds) {
      await tx.execute('UPDATE transaction_tags SET tag_id = ? WHERE id = ?', [row.id, id])
    }
    for (const link of deletedLinks) {
      await tx.execute(
        'INSERT INTO transaction_tags (id, transaction_id, tag_id) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM transactions WHERE id = ?)',
        [link.id, link.transaction_id, link.tag_id, link.transaction_id],
      )
    }
  })
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'tags', 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another tag already has this name.')
      : error
  })
}

function insertRow(tx: WriteTx, row: TagRow) {
  return tx.execute('INSERT INTO tags (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    row.id,
    row.name,
    row.created_at,
    row.updated_at,
  ])
}

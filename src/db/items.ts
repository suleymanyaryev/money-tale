import { db, powerSync } from './database'
import { assertExists, assertUnique, IntegrityError, NameTakenError } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type ItemRow = Database['items']

/** Every item with its parent. */
export const itemsQuery = db.selectFrom('items').select(['id', 'name', 'parent_id as parentId'])

/** Made only by choosing "Create …" in the suggestions. */
export async function addItem(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An item needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, trimmed)
    const now = new Date().toISOString()
    const row: ItemRow = {
      id: crypto.randomUUID(),
      name: trimmed,
      parent_id: null,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

export interface ItemDraft {
  id: string
  name: string
  /** Null for a top-level item. */
  parentId: string | null
}

/** Renames an item and sets its parent. */
export async function saveItem({ id, name, parentId }: ItemDraft) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An item needs a name')
  }

  await powerSync.writeTransaction(async (tx) => {
    const row = await readItem(tx, id)
    if (parentId && parentId !== row.parent_id) {
      if (parentId === id) {
        throw new IntegrityError('An item cannot be its own parent.')
      }
      await assertNoChildren(tx, row, 'Move or merge them first to put it under another.')
      await readParent(tx, parentId)
    }
    await assertNameFree(tx, trimmed, id)
    await tx.execute('UPDATE items SET name = ?, parent_id = ?, updated_at = ? WHERE id = ?', [
      trimmed,
      parentId,
      new Date().toISOString(),
      id,
    ])
  })
}

async function readItem(tx: WriteTx, id: string, subject?: string) {
  await assertExists(tx, 'items', id, subject)
  return (await tx.getOptional<ItemRow>('SELECT * FROM items WHERE id = ?', [id]))!
}

async function readParent(tx: WriteTx, id: string) {
  const parent = await readItem(tx, id, 'The parent')
  if (parent.parent_id) {
    throw new IntegrityError('An item cannot go under an item that is itself under another.')
  }
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'items', 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another item already has this name.')
      : error
  })
}

async function assertNoChildren(tx: WriteTx, row: ItemRow, advice: string) {
  const child = await tx.getOptional('SELECT id FROM items WHERE parent_id = ?', [row.id])
  if (child) {
    throw new IntegrityError(`“${row.name}” has items under it. ${advice}`)
  }
}

/** The removed row and the ids of the transactions that moved, so that `restoreItem` can undo it. */
export async function mergeItem(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readItem(tx, mergedId)
    const kept = await readItem(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('An item cannot be merged into itself.')
    }
    await assertNoChildren(tx, removed, 'Move or merge its children first.')
    const moved = await tx.getAll<{ id: string }>('SELECT id FROM transactions WHERE item_id = ?', [
      removed.id,
    ])
    const movedIds = moved.map((transaction) => transaction.id)
    await moveTransactions(tx, movedIds, kept.id)
    await tx.execute('DELETE FROM items WHERE id = ?', [removed.id])
    return { row: removed, movedIds }
  })
}

export async function deleteItem(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readItem(tx, id)
    await assertNoChildren(tx, row, 'Move or delete its children first.')
    const used = await tx.getOptional('SELECT id FROM transactions WHERE item_id = ? LIMIT 1', [id])
    if (used) {
      throw new IntegrityError(`“${row.name}” has transactions. Merge it into another item first.`)
    }
    await tx.execute('DELETE FROM items WHERE id = ?', [id])
    return row
  })
}

async function moveTransactions(tx: WriteTx, ids: string[], itemId: string) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute('UPDATE transactions SET item_id = ?, updated_at = ? WHERE id = ?', [
      itemId,
      now,
      id,
    ])
  }
}

/**
 * Refuses when the tree has changed since the row was removed. After a merge, `movedIds` go back
 * to it.
 */
export async function restoreItem(row: ItemRow, movedIds: string[] = []) {
  await powerSync.writeTransaction(async (tx) => {
    if (row.parent_id) {
      await readParent(tx, row.parent_id)
    }
    await assertNameFree(tx, row.name, row.id)
    await insertRow(tx, row)
    await moveTransactions(tx, movedIds, row.id)
  })
}

function insertRow(tx: WriteTx, row: ItemRow) {
  return tx.execute(
    'INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [row.id, row.name, row.parent_id, row.created_at, row.updated_at],
  )
}

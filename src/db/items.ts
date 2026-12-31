import { sql } from 'kysely'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { checkedName } from './named-lists'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type ItemRow = Database['items']

export const itemsQuery = db.selectFrom('items').select(['id', 'name', 'parent_id as parentId'])

/** One row, for `whyNotDelete`: whether a transaction and whether a product has this item. */
export const itemUsesQuery = (id: string) =>
  db.selectNoFrom([
    sql<number>`EXISTS (SELECT 1 FROM transactions WHERE item_id = ${id})`.as('hasTransactions'),
    sql<number>`EXISTS (SELECT 1 FROM products WHERE item_id = ${id})`.as('hasProducts'),
  ])

export const addItem = (name: string) => powerSync.writeTransaction((tx) => insertItem(tx, name))

export async function insertItem(tx: WriteTx, name: string) {
  const trimmed = checkedName({ noun: 'item' }, name)

  await assertItemOrProductNameFree(tx, 'items', trimmed)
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
}

interface ItemDraft {
  /** Missing for a new item. */
  id?: string
  name: string
  /** Null for a top-level item. */
  parentId: string | null
}

export async function saveItem({ id, name, parentId }: ItemDraft) {
  const trimmed = checkedName({ noun: 'item' }, name)

  return powerSync.writeTransaction(async (tx) => {
    const now = new Date().toISOString()
    if (!id) {
      if (parentId) {
        await readParent(tx, parentId)
      }
      await assertItemOrProductNameFree(tx, 'items', trimmed)
      const newId = crypto.randomUUID()
      await insertRow(tx, {
        id: newId,
        name: trimmed,
        parent_id: parentId,
        created_at: now,
        updated_at: now,
      })
      return newId
    }

    const row = await readItem(tx, id)
    if (parentId && parentId !== row.parent_id) {
      if (parentId === id) {
        throw new IntegrityError('An item cannot be its own parent.')
      }
      await assertNoChildren(tx, row, 'Move or merge them first to put it under another.')
      await readParent(tx, parentId)
    }
    await assertItemOrProductNameFree(tx, 'items', trimmed, id)
    await tx.execute('UPDATE items SET name = ?, parent_id = ?, updated_at = ? WHERE id = ?', [
      trimmed,
      parentId,
      now,
      id,
    ])
    return id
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

/** Items and products share one set of names, because they are typed in one field. */
export async function assertItemOrProductNameFree(
  tx: WriteTx,
  table: 'items' | 'products',
  name: string,
  exceptId?: string,
) {
  for (const [other, owner] of [
    ['items', table === 'items' ? 'Another item' : 'An item'],
    ['products', table === 'products' ? 'Another product' : 'A product'],
  ] as const) {
    await assertUnique(tx, other, 'name', name, {
      exceptId,
      message: `${owner} already has this name.`,
    })
  }
}

async function assertNoChildren(tx: WriteTx, row: ItemRow, advice: string) {
  const child = await tx.getOptional('SELECT id FROM items WHERE parent_id = ?', [row.id])
  if (child) {
    throw new IntegrityError(`“${row.name}” has items under it. ${advice}`)
  }
}

/** What `restoreItem` needs to undo a merge. */
interface ItemMove {
  keptId: string
  productIds: string[]
  /** Of the transactions with no product. The others follow their product. */
  transactionIds: string[]
}

export async function mergeItem(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readItem(tx, mergedId)
    const kept = await readItem(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('An item cannot be merged into itself.')
    }
    await assertNoChildren(tx, removed, 'Move or merge its children first.')
    const idsIn = async (table: 'products' | 'transactions', and = '') => {
      const rows = await tx.getAll<{ id: string }>(
        `SELECT id FROM ${table} WHERE item_id = ?${and}`,
        [removed.id],
      )
      return rows.map(({ id }) => id)
    }
    const move: ItemMove = {
      keptId: kept.id,
      productIds: await idsIn('products'),
      transactionIds: await idsIn('transactions', ' AND product_id IS NULL'),
    }
    await moveToItem(tx, move, removed.id, kept.id)
    await tx.execute('DELETE FROM items WHERE id = ?', [removed.id])
    return { row: removed, move }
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
    if (await tx.getOptional('SELECT id FROM products WHERE item_id = ? LIMIT 1', [id])) {
      throw new IntegrityError(`“${row.name}” has products. Move or merge them first.`)
    }
    await tx.execute('DELETE FROM items WHERE id = ?', [id])
    return row
  })
}

async function moveToItem(
  tx: WriteTx,
  { productIds, transactionIds }: ItemMove,
  fromId: string,
  toId: string,
) {
  for (const id of productIds) {
    if (
      await tx.getOptional('SELECT id FROM products WHERE id = ? AND item_id = ?', [id, fromId])
    ) {
      await moveProduct(tx, id, toId)
    }
  }
  const now = new Date().toISOString()
  for (const id of transactionIds) {
    await tx.execute(
      'UPDATE transactions SET item_id = ?, updated_at = ? WHERE id = ? AND product_id IS NULL AND item_id = ?',
      [toId, now, id, fromId],
    )
  }
}

/** A transaction with a product always has the item of the product. */
export async function moveProduct(tx: WriteTx, id: string, itemId: string) {
  const now = new Date().toISOString()
  await tx.execute('UPDATE products SET item_id = ?, updated_at = ? WHERE id = ?', [
    itemId,
    now,
    id,
  ])
  await tx.execute('UPDATE transactions SET item_id = ?, updated_at = ? WHERE product_id = ?', [
    itemId,
    now,
    id,
  ])
}

/**
 * Refuses when the tree has changed since the row was removed. After a merge, `move` goes back to
 * the row, except what no longer has the kept item.
 */
export async function restoreItem(row: ItemRow, move?: ItemMove) {
  await powerSync.writeTransaction(async (tx) => {
    if (row.parent_id) {
      await readParent(tx, row.parent_id)
    }
    await assertItemOrProductNameFree(tx, 'items', row.name, row.id)
    await insertRow(tx, row)
    if (move) {
      await moveToItem(tx, move, move.keptId, row.id)
    }
  })
}

function insertRow(tx: WriteTx, row: ItemRow) {
  return tx.execute(
    'INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [row.id, row.name, row.parent_id, row.created_at, row.updated_at],
  )
}

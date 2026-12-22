import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import { assertNameFree, moveProduct } from './items'
import type { WriteTx } from './migrations'
import type { Database } from './schema'
import { assertSize } from './units'

export const productsQuery = db
  .selectFrom('products')
  .select([
    'id',
    'name',
    'item_id as itemId',
    'unit_id as unitId',
    'size_quantity as sizeQuantity',
    'size_unit_id as sizeUnitId',
  ])
  .orderBy(sql`name COLLATE NOCASE`)

/** With the number of transactions of each. */
export const productsUsesQuery = productsQuery.select(
  sql<number>`(SELECT count(*) FROM transactions WHERE product_id = products.id)`.as('uses'),
)

interface ProductDraft {
  name: string
  itemId: string
  /** Its usual unit. */
  unitId?: string | null
  /** What is inside one usual unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity?: number | null
  sizeUnitId?: string | null
}

type ProductRow = Database['products']

/** Made only by choosing "Create product …" in the suggestions. */
export async function addProduct({
  name,
  itemId,
  unitId = null,
  sizeQuantity = null,
  sizeUnitId = null,
}: ProductDraft) {
  const now = new Date().toISOString()
  const row: ProductRow = {
    id: crypto.randomUUID(),
    name: checkedName(name),
    item_id: itemId,
    unit_id: unitId,
    size_quantity: sizeQuantity,
    size_unit_id: sizeUnitId,
    created_at: now,
    updated_at: now,
  }
  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, 'products', row.name)
    await assertItemAndUnits(tx, row)
    await insertRow(tx, row)
    return row
  })
}

/** A new item goes to every transaction of the product. A new usual unit or size goes to none. */
export async function saveProduct(id: string, changes: Partial<ProductDraft>) {
  await powerSync.writeTransaction(async (tx) => {
    const old = await readProduct(tx, id)
    const row: ProductRow = {
      ...old,
      name: changes.name === undefined ? old.name : checkedName(changes.name),
      item_id: changes.itemId ?? old.item_id,
      unit_id: changes.unitId === undefined ? old.unit_id : changes.unitId,
      size_quantity: changes.sizeQuantity === undefined ? old.size_quantity : changes.sizeQuantity,
      size_unit_id: changes.sizeUnitId === undefined ? old.size_unit_id : changes.sizeUnitId,
    }
    await assertNameFree(tx, 'products', row.name, id)
    await assertItemAndUnits(tx, row)
    await tx.execute(
      'UPDATE products SET name = ?, unit_id = ?, size_quantity = ?, size_unit_id = ?, updated_at = ? WHERE id = ?',
      [
        row.name,
        row.unit_id,
        row.size_quantity,
        row.size_unit_id,
        new Date().toISOString(),
        id,
      ],
    )
    if (row.item_id !== old.item_id) {
      await moveProduct(tx, id, row.item_id)
    }
  })
}

/** What `restoreProduct` needs to undo a merge. */
interface ProductMove {
  keptId: string
  transactionIds: string[]
}

export async function mergeProduct(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readProduct(tx, mergedId)
    const kept = await readProduct(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A product cannot be merged into itself.')
    }
    const rows = await tx.getAll<{ id: string }>(
      'SELECT id FROM transactions WHERE product_id = ?',
      [removed.id],
    )
    const move: ProductMove = { keptId: kept.id, transactionIds: rows.map(({ id }) => id) }
    await changeProduct(tx, move.transactionIds, removed.id, kept)
    await tx.execute('DELETE FROM products WHERE id = ?', [removed.id])
    return { row: removed, move }
  })
}

export async function deleteProduct(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readProduct(tx, id)
    if (await tx.getOptional('SELECT id FROM transactions WHERE product_id = ? LIMIT 1', [id])) {
      throw new IntegrityError(
        `“${row.name}” has transactions. Merge it into another product first.`,
      )
    }
    await tx.execute('DELETE FROM products WHERE id = ?', [id])
    return row
  })
}

/**
 * Refuses when the name is used again, or its item or a unit is gone. After a merge, `move` goes
 * back to the row, except what no longer has the kept product.
 */
export async function restoreProduct(row: ProductRow, move?: ProductMove) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, 'products', row.name)
    await assertItemAndUnits(tx, row)
    await insertRow(tx, row)
    if (move) {
      await changeProduct(tx, move.transactionIds, move.keptId, row)
    }
  })
}

async function changeProduct(tx: WriteTx, ids: string[], fromId: string, to: ProductRow) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute(
      'UPDATE transactions SET product_id = ?, item_id = ?, updated_at = ? WHERE id = ? AND product_id = ?',
      [to.id, to.item_id, now, id, fromId],
    )
  }
}

function checkedName(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A product needs a name')
  }
  return trimmed
}

async function assertItemAndUnits(tx: WriteTx, row: ProductRow) {
  assertSize({
    unitId: row.unit_id,
    sizeQuantity: row.size_quantity,
    sizeUnitId: row.size_unit_id,
  })
  await assertExists(tx, 'items', row.item_id, 'The item')
  if (row.unit_id) {
    await assertExists(tx, 'units', row.unit_id, 'The unit')
  }
  if (row.size_unit_id) {
    await assertExists(tx, 'units', row.size_unit_id, 'The unit of the size')
  }
}

const insertRow = (tx: WriteTx, row: ProductRow) =>
  tx.execute(
    'INSERT INTO products (id, name, item_id, unit_id, size_quantity, size_unit_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.name,
      row.item_id,
      row.unit_id,
      row.size_quantity,
      row.size_unit_id,
      row.created_at,
      row.updated_at,
    ],
  )

export async function readProduct(tx: WriteTx, id: string) {
  await assertExists(tx, 'products', id, 'The product')
  return (await tx.getOptional<ProductRow>('SELECT * FROM products WHERE id = ?', [id]))!
}

/** A product with no usual unit takes the unit and size of the transaction. */
export async function takeUsualUnit(tx: WriteTx, row: Database['transactions']) {
  if (row.product_id && row.unit_id) {
    await tx.execute(
      'UPDATE products SET unit_id = ?, size_quantity = ?, size_unit_id = ?, updated_at = ? WHERE id = ? AND unit_id IS NULL',
      [row.unit_id, row.size_quantity, row.size_unit_id, row.updated_at, row.product_id],
    )
  }
}

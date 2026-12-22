import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import { assertNameFree } from './items'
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

interface ProductDraft {
  name: string
  itemId: string
  /** Its usual unit. */
  unitId?: string | null
  /** What is inside one usual unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity?: number | null
  sizeUnitId?: string | null
}

/** Made only by choosing "Create product …" in the suggestions. */
export async function addProduct({
  name,
  itemId,
  unitId = null,
  sizeQuantity = null,
  sizeUnitId = null,
}: ProductDraft) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A product needs a name')
  }
  assertSize({ unitId, sizeQuantity, sizeUnitId })

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, 'products', trimmed)
    await assertExists(tx, 'items', itemId, 'The item')
    if (unitId) {
      await assertExists(tx, 'units', unitId, 'The unit')
    }
    if (sizeUnitId) {
      await assertExists(tx, 'units', sizeUnitId, 'The unit of the size')
    }
    const now = new Date().toISOString()
    const row: Database['products'] = {
      id: crypto.randomUUID(),
      name: trimmed,
      item_id: itemId,
      unit_id: unitId,
      size_quantity: sizeQuantity,
      size_unit_id: sizeUnitId,
      created_at: now,
      updated_at: now,
    }
    await tx.execute(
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
    return row
  })
}

export async function readProduct(tx: WriteTx, id: string) {
  await assertExists(tx, 'products', id, 'The product')
  return (await tx.getOptional<Database['products']>('SELECT * FROM products WHERE id = ?', [id]))!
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

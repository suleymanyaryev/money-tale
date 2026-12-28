import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { isMeasure, measures, whyNotUnitName } from '@/shared/quantity/quantity'
import type { Named } from '@/shared/names/named'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import type { WriteTx } from './migrations'
import { latestTransactions } from './named-lists'
import type { Database } from './schema'

export const unitsQuery = db
  .selectFrom('units')
  .select(['id', 'name'])
  .orderBy(sql`name COLLATE NOCASE`)

const uses = [
  { table: 'transactions', column: 'unit_id' },
  { table: 'transactions', column: 'size_unit_id' },
  { table: 'products', column: 'unit_id' },
  { table: 'products', column: 'size_unit_id' },
] as const

/** What `restoreUnit` needs to undo a merge: the rows that moved, in the order of `uses`. */
export interface UnitMove {
  keptId: string
  ids: string[][]
}

const countOf = (counted: readonly (typeof uses)[number][]) =>
  sql<number>`${sql.join(
    counted.map(
      ({ table, column }) =>
        sql`(SELECT count(*) FROM ${sql.table(table)} WHERE ${sql.ref(column)} = units.id)`,
    ),
    sql` + `,
  )}`

/**
 * `builtIn` is 1 for a measure. A transaction or product with the unit twice, also as its size, has
 * two uses. `uses` counts those of products too.
 */
export const unitsUsesQuery = db
  .selectFrom('units')
  .select([
    'id',
    'name',
    countOf(uses).as('uses'),
    countOf(uses.filter(({ table }) => table === 'products')).as('productUses'),
    sql<number>`units.id IN (${sql.join(Object.keys(measures))})`.as('builtIn'),
  ])

export const latestTransactionsOfUnitQuery = (unitId: string) =>
  latestTransactions().where((eb) =>
    eb.or([eb('t.unit_id', '=', unitId), eb('t.size_unit_id', '=', unitId)]),
  )

/** Made only by choosing "Create unit …" in the suggestions. */
export async function addUnit(name: string) {
  const checked = checkedName(name)
  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, checked)
    const now = new Date().toISOString()
    const row: Database['units'] = {
      id: crypto.randomUUID(),
      name: checked,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

/** What a size needs, on a transaction and as the usual one of a product. */
export function assertSize({
  unitId,
  sizeQuantity,
  sizeUnitId,
}: {
  unitId: string | null
  sizeQuantity: number | null
  sizeUnitId: string | null
}) {
  if ((sizeQuantity === null) !== !sizeUnitId) {
    throw new IntegrityError('the size needs its own unit, such as (40 item)')
  }
  if (sizeQuantity === null) {
    return
  }
  if (sizeQuantity <= 0) {
    throw new IntegrityError('must be above zero')
  }
  if (!unitId || isMeasure(unitId)) {
    throw new IntegrityError('only a counted unit has a size')
  }
}

/** `had` are those the row has already, which need no check. */
export async function assertUnitsExist(
  tx: WriteTx,
  { unitId, sizeUnitId }: { unitId: string | null; sizeUnitId: string | null },
  had: (string | null)[] = [],
) {
  if (unitId && !had.includes(unitId)) {
    await assertExists(tx, 'units', unitId, 'The unit')
  }
  if (sizeUnitId && !had.includes(sizeUnitId)) {
    await assertExists(tx, 'units', sizeUnitId, 'The unit of the size')
  }
}

export async function saveUnit({ id, name }: Named) {
  const checked = checkedName(name)
  await powerSync.writeTransaction(async (tx) => {
    await readCounted(tx, id)
    await assertNameFree(tx, checked, id)
    await tx.execute('UPDATE units SET name = ?, updated_at = ? WHERE id = ?', [
      checked,
      new Date().toISOString(),
      id,
    ])
  })
}

export async function mergeUnit(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readCounted(tx, mergedId)
    const kept = await readCounted(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A unit cannot be merged into itself.')
    }
    const moved: UnitMove = { keptId: kept.id, ids: [] }
    for (const { table, column } of uses) {
      const rows = await tx.getAll<{ id: string }>(`SELECT id FROM ${table} WHERE ${column} = ?`, [
        removed.id,
      ])
      moved.ids.push(rows.map(({ id }) => id))
    }
    await moveUses(tx, moved, removed.id, kept.id)
    await tx.execute('DELETE FROM units WHERE id = ?', [removed.id])
    return { row: removed, moved }
  })
}

export async function deleteUnit(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readCounted(tx, id)
    for (const { table, column } of uses) {
      if (await tx.getOptional(`SELECT id FROM ${table} WHERE ${column} = ? LIMIT 1`, [id])) {
        const use = table === 'products' ? 'is used by a product' : 'has transactions'
        throw new IntegrityError(`“${row.name}” ${use}. Merge it into another unit first.`)
      }
    }
    await tx.execute('DELETE FROM units WHERE id = ?', [id])
    return row
  })
}

/**
 * Refuses when the name is used again. After a merge, `moved` goes back to the row, except what no
 * longer has the kept unit.
 */
export async function restoreUnit(row: Database['units'], moved?: UnitMove) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, row.name)
    await insertRow(tx, row)
    if (moved) {
      await moveUses(tx, moved, moved.keptId, row.id)
    }
  })
}

const insertRow = (tx: WriteTx, row: Database['units']) =>
  tx.execute('INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    row.id,
    row.name,
    row.created_at,
    row.updated_at,
  ])

async function moveUses(tx: WriteTx, { ids }: UnitMove, fromId: string, toId: string) {
  const now = new Date().toISOString()
  for (const [index, { table, column }] of uses.entries()) {
    const moved = ids[index]!
    for (const id of moved) {
      await tx.execute(
        `UPDATE ${table} SET ${column} = ?, updated_at = ? WHERE id = ? AND ${column} = ?`,
        [toId, now, id, fromId],
      )
    }
  }
}

/** Refuses a measure: the conversion between measures relies on its fixed id. */
async function readCounted(tx: WriteTx, id: string) {
  await assertExists(tx, 'units', id, 'The unit')
  const row = (await tx.getOptional<Database['units']>('SELECT * FROM units WHERE id = ?', [id]))!
  if (isMeasure(id)) {
    throw new IntegrityError(`“${row.name}” is built in and cannot be changed.`)
  }
  return row
}

function checkedName(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A unit needs a name')
  }
  const refused = whyNotUnitName(trimmed)
  if (refused) {
    throw new IntegrityError(refused)
  }
  return trimmed
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'units', 'name', name, {
    exceptId,
    message: 'Another unit already has this name.',
  })
}

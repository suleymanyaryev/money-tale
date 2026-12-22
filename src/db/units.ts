import { sql } from 'kysely'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { isMeasure } from '@/shared/quantity/quantity'
import { db, powerSync } from './database'
import { assertUnique } from './integrity'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

/** The built-in measures and the counted units together. */
export const unitsQuery = db
  .selectFrom('units')
  .select(['id', 'name'])
  .orderBy(sql`name COLLATE NOCASE`)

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
    await tx.execute('INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.created_at,
      row.updated_at,
    ])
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
    throw new IntegrityError('A size needs both its number and its unit.')
  }
  if (sizeQuantity === null) {
    return
  }
  if (sizeQuantity <= 0) {
    throw new IntegrityError('A size is more than zero.')
  }
  if (!unitId || isMeasure(unitId)) {
    throw new IntegrityError('A size needs a counted unit, such as pack.')
  }
}

function checkedName(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A unit needs a name')
  }
  // Anything else ends the unit in the quick line, or reads as a number, a size or a field.
  if (!/^\p{L}[^\s;:()]*$/u.test(trimmed)) {
    throw new IntegrityError('A unit name is one word that starts with a letter, such as pack.')
  }
  return trimmed
}

async function assertNameFree(tx: WriteTx, name: string) {
  await assertUnique(tx, 'units', 'name', name).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another unit already has this name.')
      : error
  })
}

import type { MigrationTx } from './migrations'

/**
 * PowerSync tables have no foreign keys or unique constraints, so every write that depends on
 * another row or on a unique value checks it here, inside the same write transaction.
 */
export class IntegrityError extends Error {
  override name = 'IntegrityError'
}

const identifier = /^[a-z_]+$/
const safe = (name: string) => {
  if (!identifier.test(name)) throw new Error(`Not a valid table or column name: ${name}`)
  return name
}

/** Stands in for a foreign key. */
export async function assertExists(tx: MigrationTx, table: string, id: string) {
  const row = await tx.getOptional(`SELECT id FROM ${safe(table)} WHERE id = ?`, [id])
  if (!row) throw new IntegrityError(`No row in ${table} has the id ${id}`)
}

/** Stands in for a unique constraint. Text is compared without regard to ASCII letter case. */
export async function assertUnique(
  tx: MigrationTx,
  table: string,
  column: string,
  value: string,
  exceptId = '',
) {
  const row = await tx.getOptional(
    `SELECT id FROM ${safe(table)} WHERE ${safe(column)} = ? COLLATE NOCASE AND id <> ?`,
    [value, exceptId],
  )
  if (row) throw new IntegrityError(`${table} already has "${value}" in ${column}`)
}

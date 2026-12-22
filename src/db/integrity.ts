import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'

const identifier = /^[a-z_]+$/
const safe = (name: string) => {
  if (!identifier.test(name)) {
    throw new Error(`Not a valid table or column name: ${name}`)
  }
  return name
}

/** Stands in for a foreign key. */
export async function assertExists(tx: WriteTx, table: string, id: string, subject = 'This') {
  const row = await tx.getOptional(`SELECT id FROM ${safe(table)} WHERE id = ?`, [id])
  if (!row) {
    throw new IntegrityError(
      `${subject} no longer exists. It may have been deleted in another tab.`,
    )
  }
}

/**
 * Stands in for a unique constraint. Text is compared without regard to letter case in any
 * alphabet, which SQLite cannot do, so the values are compared here.
 * `scope` limits the check to rows whose columns equal the given values, such as one parent.
 * `null` matches rows with no value, which `=` never does.
 */
export async function assertUnique(
  tx: WriteTx,
  table: string,
  column: string,
  value: string,
  {
    exceptId = '',
    scope = {},
    message = `${table} already has "${value}" in ${column}`,
  }: {
    exceptId?: string
    scope?: Record<string, string | number | null>
    /** Why the value is refused, in the words of the app. */
    message?: string
  } = {},
) {
  const conditions = Object.keys(scope).map((name) => ` AND ${safe(name)} IS ?`)
  const rows = await tx.getAll<{ taken: string }>(
    `SELECT ${safe(column)} AS taken FROM ${safe(table)} WHERE id <> ?${conditions.join('')}`,
    [exceptId, ...Object.values(scope)],
  )
  const wanted = value.toLowerCase()
  if (rows.some(({ taken }) => taken.toLowerCase() === wanted)) {
    throw new NameTakenError(message)
  }
}

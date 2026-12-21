import { db, powerSync } from './database'
import { assertUnique, IntegrityError, NameTakenError } from './integrity'
import type { Database } from './schema'

/** Every item with its parent. */
export const itemsQuery = db.selectFrom('items').select(['id', 'name', 'parent_id as parentId'])

/** Made only by choosing "Create …" in the suggestions. */
export async function addItem(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An item needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'items', 'name', trimmed).catch((error: unknown) => {
      throw error instanceof NameTakenError
        ? new NameTakenError('Another item already has this name.')
        : error
    })
    const now = new Date().toISOString()
    const row: Database['items'] = {
      id: crypto.randomUUID(),
      name: trimmed,
      parent_id: null,
      created_at: now,
      updated_at: now,
    }
    await tx.execute(
      'INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [row.id, row.name, row.parent_id, row.created_at, row.updated_at],
    )
    return row
  })
}

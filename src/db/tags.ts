import { db, powerSync } from './database'
import { assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Database } from './schema'

export const tagsQuery = db.selectFrom('tags').select(['id', 'name'])

/** Made only by choosing "Create …" in the suggestions. */
export async function addTag(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A tag needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'tags', 'name', trimmed).catch((error: unknown) => {
      throw error instanceof NameTakenError
        ? new NameTakenError('Another tag already has this name.')
        : error
    })
    const now = new Date().toISOString()
    const row: Database['tags'] = {
      id: crypto.randomUUID(),
      name: trimmed,
      created_at: now,
      updated_at: now,
    }
    await tx.execute('INSERT INTO tags (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.created_at,
      row.updated_at,
    ])
    return row
  })
}

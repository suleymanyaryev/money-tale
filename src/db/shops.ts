import { db, powerSync } from './database'
import { assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Database } from './schema'

export const shopsQuery = db.selectFrom('shops').select(['id', 'name'])

/** Made only by choosing "Create …" in the suggestions. */
export async function addShop(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A shop needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'shops', 'name', trimmed).catch((error: unknown) => {
      throw error instanceof NameTakenError
        ? new NameTakenError('Another shop already has this name.')
        : error
    })
    const now = new Date().toISOString()
    const row: Database['shops'] = {
      id: crypto.randomUUID(),
      name: trimmed,
      created_at: now,
      updated_at: now,
    }
    await tx.execute('INSERT INTO shops (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
      row.id,
      row.name,
      row.created_at,
      row.updated_at,
    ])
    return row
  })
}

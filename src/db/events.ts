import { db, powerSync } from './database'
import { assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Database } from './schema'

export const eventsQuery = db
  .selectFrom('events')
  .select(['id', 'name', 'start_date as startDate', 'end_date as endDate'])

/** Made only by choosing "Create …" in the suggestions, with no dates. */
export async function addEvent(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An event needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertUnique(tx, 'events', 'name', trimmed).catch((error: unknown) => {
      throw error instanceof NameTakenError
        ? new NameTakenError('Another event already has this name.')
        : error
    })
    const now = new Date().toISOString()
    const row: Database['events'] = {
      id: crypto.randomUUID(),
      name: trimmed,
      start_date: null,
      end_date: null,
      created_at: now,
      updated_at: now,
    }
    await tx.execute(
      'INSERT INTO events (id, name, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [row.id, row.name, row.start_date, row.end_date, row.created_at, row.updated_at],
    )
    return row
  })
}

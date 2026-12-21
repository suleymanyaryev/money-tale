import { sql } from 'kysely'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type EventRow = Database['events']

export const eventsQuery = db
  .selectFrom('events')
  .select(['id', 'name', 'start_date as startDate', 'end_date as endDate'])

export const eventsUsesQuery = db
  .selectFrom('events')
  .select([
    'id',
    'name',
    'start_date as startDate',
    'end_date as endDate',
    sql<number>`(SELECT count(*) FROM transactions WHERE event_id = events.id)`.as('uses'),
  ])

/** The label is the item, or the category when there is none. */
export const latestTransactionsOfEventQuery = (eventId: string) =>
  db
    .selectFrom('transactions as t')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .leftJoin('items as i', 'i.id', 't.item_id')
    .leftJoin('categories as c', 'c.id', 't.category_id')
    .select([
      't.id',
      't.date',
      't.amount',
      'w.currency',
      sql<string | null>`coalesce(i.name, c.name)`.as('label'),
    ])
    .where('t.event_id', '=', eventId)
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .limit(5)

/** Made only by choosing "Create …" in the suggestions, with no dates. */
export async function addEvent(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An event needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, trimmed)
    const now = new Date().toISOString()
    const row: EventRow = {
      id: crypto.randomUUID(),
      name: trimmed,
      start_date: null,
      end_date: null,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

interface EventDraft {
  id: string
  name: string
  /** Calendar days as `2026-11-02`, each null when not set. */
  startDate: string | null
  endDate: string | null
}

export async function saveEvent({ id, name, startDate, endDate }: EventDraft) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('An event needs a name')
  }
  if (startDate && endDate && endDate < startDate) {
    throw new IntegrityError('The end cannot be before the start.')
  }

  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'events', id, 'The event')
    await assertNameFree(tx, trimmed, id)
    await tx.execute(
      'UPDATE events SET name = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?',
      [trimmed, startDate, endDate, new Date().toISOString(), id],
    )
  })
}

async function readEvent(tx: WriteTx, id: string) {
  await assertExists(tx, 'events', id, 'The event')
  return (await tx.getOptional<EventRow>('SELECT * FROM events WHERE id = ?', [id]))!
}

/** The removed row and the ids of the transactions that moved, so that `restoreEvent` can undo it. */
export async function mergeEvent(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readEvent(tx, mergedId)
    const kept = await readEvent(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('An event cannot be merged into itself.')
    }
    const moved = await tx.getAll<{ id: string }>(
      'SELECT id FROM transactions WHERE event_id = ?',
      [removed.id],
    )
    const movedIds = moved.map((transaction) => transaction.id)
    await moveTransactions(tx, movedIds, kept.id)
    await tx.execute('DELETE FROM events WHERE id = ?', [removed.id])
    return { row: removed, movedIds }
  })
}

export async function deleteEvent(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readEvent(tx, id)
    const used = await tx.getOptional('SELECT id FROM transactions WHERE event_id = ? LIMIT 1', [
      id,
    ])
    if (used) {
      throw new IntegrityError(`“${row.name}” has transactions. Merge it into another event first.`)
    }
    await tx.execute('DELETE FROM events WHERE id = ?', [id])
    return row
  })
}

async function moveTransactions(tx: WriteTx, ids: string[], eventId: string) {
  const now = new Date().toISOString()
  for (const id of ids) {
    await tx.execute('UPDATE transactions SET event_id = ?, updated_at = ? WHERE id = ?', [
      eventId,
      now,
      id,
    ])
  }
}

/** Refuses when the name is used again. After a merge, `movedIds` go back to the row. */
export async function restoreEvent(row: EventRow, movedIds: string[] = []) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, row.name, row.id)
    await insertRow(tx, row)
    await moveTransactions(tx, movedIds, row.id)
  })
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'events', 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another event already has this name.')
      : error
  })
}

function insertRow(tx: WriteTx, row: EventRow) {
  return tx.execute(
    'INSERT INTO events (id, name, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [row.id, row.name, row.start_date, row.end_date, row.created_at, row.updated_at],
  )
}

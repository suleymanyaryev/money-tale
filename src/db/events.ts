import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import {
  addNamed,
  assertNameFree,
  checkedName,
  deleteNamed,
  inHeaderOf,
  latestTransactions,
  mergeOnColumn,
  restoreOnColumn,
  usesOf,
  type ColumnMove,
  type NamedList,
} from './named-lists'
import type { Database } from './schema'

const events = {
  table: 'events',
  noun: 'event',
  use: { table: 'transactions', column: 'event_id' },
  header: { table: 'receipts', column: 'event_id', key: 'eventId' },
} as const satisfies NamedList<'events'>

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
    usesOf(events),
    inHeaderOf(events),
  ])

export const latestTransactionsOfEventQuery = (eventId: string) =>
  latestTransactions().where('t.event_id', '=', eventId)

/** Made only by choosing "Create …" in the suggestions, with no dates. */
export const addEvent = (name: string) =>
  addNamed(events, name, { start_date: null, end_date: null })

interface EventDraft {
  id: string
  name: string
  /** Calendar days as `2026-11-02`, each null when not set. */
  startDate: string | null
  endDate: string | null
}

export async function saveEvent({ id, name, startDate, endDate }: EventDraft) {
  if (startDate && endDate && endDate < startDate) {
    throw new IntegrityError('The end cannot be before the start.')
  }
  const trimmed = checkedName(events, name)

  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'events', id, 'The event')
    await assertNameFree(tx, events, trimmed, id)
    await tx.execute(
      'UPDATE events SET name = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?',
      [trimmed, startDate, endDate, new Date().toISOString(), id],
    )
  })
}

export const mergeEvent = (mergedId: string, keepId: string) =>
  mergeOnColumn(events, mergedId, keepId)

export const deleteEvent = (id: string) => deleteNamed(events, id)

export const restoreEvent = (row: Database['events'], moved?: ColumnMove) =>
  restoreOnColumn(events, row, moved)

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import {
  addEvent,
  deleteEvent,
  eventsQuery,
  eventsUsesQuery,
  latestTransactionsOfEventQuery,
  mergeEvent,
  restoreEvent,
  saveEvent,
} from './events'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(() => {
  tx = testDb()
})

const stored = () =>
  tx.getAll<Record<string, unknown>>('SELECT * FROM events ORDER BY created_at, name')

describe('adding an event', () => {
  it('stores the event with no dates and returns the row', async () => {
    const row = await addEvent('Ramadan 2026')

    expect(row).toMatchObject({ name: 'Ramadan 2026', start_date: null, end_date: null })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addEvent('  Ramadan 2026  ')
    expect(row.name).toBe('Ramadan 2026')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addEvent(name)).rejects.toThrow(IntegrityError)
    await expect(addEvent(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['ramadan 2026', 'RAMADAN 2026', ' Ramadan 2026 '])(
    'refuses %j when Ramadan 2026 exists',
    async (name) => {
      await addEvent('Ramadan 2026')

      await expect(addEvent(name)).rejects.toThrow(NameTakenError)
      await expect(addEvent(name)).rejects.toThrow('Another event already has this name.')
      expect(await stored()).toHaveLength(1)
    },
  )

  it('compares names in any alphabet without regard to letter case', async () => {
    await addEvent('Рамазан')

    await expect(addEvent('РАМАЗАН')).rejects.toThrow(NameTakenError)
  })
})

describe('reading events', () => {
  it('lists every event with its dates', async () => {
    const event = await addEvent('Ramadan 2026')
    await tx.execute('UPDATE events SET start_date = ? WHERE id = ?', ['2026-02-18', event.id])
    const { sql, parameters } = eventsQuery.compile()

    const rows = await tx.getAll<Record<string, unknown>>(sql, [...parameters])
    expect(rows).toEqual([
      { id: event.id, name: 'Ramadan 2026', startDate: '2026-02-18', endDate: null },
    ])
  })
})

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM events WHERE id = ?', [id])

const run = <T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}

let counter = 0
const addTransaction = async (
  eventId: string | null,
  { date = '2026-12-18', amount = 100, itemId = null as string | null } = {},
) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, event_id, note, to_finish, created_at, updated_at) VALUES (?, ?, 'w', ?, 1, NULL, ?, ?, '', 0, ?, 'before')",
    [id, date, amount, itemId, eventId, `created-${String(counter++).padStart(4, '0')}`],
  )
  return id
}

const eventOf = async (transactionId: string) =>
  (await tx.getOptional<{ event_id: string | null }>(
    'SELECT event_id FROM transactions WHERE id = ?',
    [transactionId],
  ))!.event_id

describe('counting uses', () => {
  it('gives each event with the number of transactions that use it', async () => {
    const main = await addEvent('Ramadan 2026')
    const wedding = await addEvent('Wedding')
    await addTransaction(main.id)
    await addTransaction(main.id)
    await addTransaction(null)

    const rows = await run<Record<string, unknown>>(eventsUsesQuery)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: main.id, name: 'Ramadan 2026', startDate: null, endDate: null, uses: 2, inHeader: 0 },
        { id: wedding.id, name: 'Wedding', startDate: null, endDate: null, uses: 0, inHeader: 0 },
      ]),
    )
  })
})

describe('the latest transactions of an event', () => {
  it('gives the five newest, with date, signed amount, currency and what it was for', async () => {
    const main = await addEvent('Ramadan 2026')
    const other = await addEvent('Wedding')
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'USD', 0, 0, 0, 'now', 'now')",
    )
    await tx.execute(
      "INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES ('choc', 'Chocolate', NULL, 'now', 'now')",
    )
    for (const date of [
      '2026-12-01',
      '2026-12-03',
      '2026-12-02',
      '2026-12-05',
      '2026-12-04',
      '2026-11-30',
    ]) {
      await addTransaction(main.id, { date, amount: -2000, itemId: 'choc' })
    }
    await addTransaction(other.id, { date: '2026-12-20' })

    const rows = await run<Record<string, unknown>>(latestTransactionsOfEventQuery(main.id))
    expect(rows.map((row) => row.date)).toEqual([
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ])
    expect(rows[0]).toMatchObject({ amount: -2000, currency: 'USD', label: 'Chocolate' })
  })

  it('gives nothing for an event no transaction uses', async () => {
    const main = await addEvent('Ramadan 2026')
    expect(await run(latestTransactionsOfEventQuery(main.id))).toEqual([])
  })
})

const dates = async (id: string) => {
  const row = await read(id)
  return { startDate: row!.start_date, endDate: row!.end_date }
}

describe('setting the dates of an event', () => {
  it.each([
    ['no dates', null, null],
    ['a start only', '2026-11-02', null],
    ['an end only', null, '2026-11-20'],
    ['both', '2026-11-02', '2026-11-20'],
    ['the same day for both', '2026-11-02', '2026-11-02'],
  ])('stores %s', async (_, startDate, endDate) => {
    const event = await addEvent('Trip')
    await saveEvent({ id: event.id, name: 'Trip', startDate, endDate })
    expect(await dates(event.id)).toEqual({ startDate, endDate })
  })

  it('clears each date on its own', async () => {
    const event = await addEvent('Trip')
    await saveEvent({ id: event.id, name: 'Trip', startDate: '2026-11-02', endDate: '2026-11-20' })

    await saveEvent({ id: event.id, name: 'Trip', startDate: null, endDate: '2026-11-20' })
    expect(await dates(event.id)).toEqual({ startDate: null, endDate: '2026-11-20' })
    await saveEvent({ id: event.id, name: 'Trip', startDate: '2026-11-03', endDate: null })
    expect(await dates(event.id)).toEqual({ startDate: '2026-11-03', endDate: null })
  })

  it('refuses an end before the start, and keeps what was stored', async () => {
    const event = await addEvent('Trip')
    await saveEvent({ id: event.id, name: 'Trip', startDate: '2026-11-02', endDate: null })

    const save = saveEvent({
      id: event.id,
      name: 'Other',
      startDate: '2026-11-02',
      endDate: '2026-11-01',
    })
    await expect(save).rejects.toThrow(IntegrityError)
    await expect(save).rejects.toThrow('The end cannot be before the start.')
    expect(await read(event.id)).toMatchObject({ name: 'Trip', start_date: '2026-11-02' })
  })
})

describe('renaming an event', () => {
  it('stores the trimmed name and keeps the id', async () => {
    const main = await addEvent('Ramadan 2026')
    await saveEvent({ id: main.id, name: '  Ramadan ', startDate: null, endDate: null })
    expect(await read(main.id)).toMatchObject({ id: main.id, name: 'Ramadan' })
  })

  it('allows a change of letter case of its own name', async () => {
    const main = await addEvent('Ramadan')
    await saveEvent({ id: main.id, name: 'RAMADAN', startDate: null, endDate: null })
    expect(await read(main.id)).toMatchObject({ name: 'RAMADAN' })
  })

  it('refuses an empty name', async () => {
    const main = await addEvent('Ramadan')
    await expect(
      saveEvent({ id: main.id, name: ' ', startDate: null, endDate: null }),
    ).rejects.toThrow('needs a name')
  })

  it('refuses a name another event has, without regard to letter case', async () => {
    const main = await addEvent('Ramadan')
    await addEvent('Wedding')
    await expect(
      saveEvent({ id: main.id, name: 'WEDDING', startDate: null, endDate: null }),
    ).rejects.toThrow(NameTakenError)
    await expect(
      saveEvent({ id: main.id, name: 'wedding', startDate: null, endDate: null }),
    ).rejects.toThrow('Another event already has this name.')
  })

  it('refuses an event that is gone', async () => {
    await expect(
      saveEvent({ id: 'gone', name: 'Ramadan', startDate: null, endDate: null }),
    ).rejects.toThrow('no longer exists')
  })
})

describe('merging an event', () => {
  it('removes the first, leaves the kept one as it was and returns the removed row', async () => {
    const old = await addEvent('Ramadan')
    const kept = await addEvent('Ramadan 2026')
    const keptBefore = await read(kept.id)

    expect(await mergeEvent(old.id, kept.id)).toEqual({
      row: old,
      moved: { keptId: kept.id, transactions: [], receipts: [] },
    })
    expect(await read(old.id)).toBeNull()
    expect(await read(kept.id)).toEqual(keptBefore)
  })

  it('moves every transaction of the removed event and returns their ids', async () => {
    const old = await addEvent('Ramadan')
    const kept = await addEvent('Ramadan 2026')
    const other = await addEvent('Wedding')
    const a = await addTransaction(old.id)
    const b = await addTransaction(old.id)
    const onKept = await addTransaction(kept.id)
    const onOther = await addTransaction(other.id)
    const none = await addTransaction(null)

    const { moved } = await mergeEvent(old.id, kept.id)
    expect(moved.transactions).toHaveLength(2)
    expect(moved.transactions).toEqual(expect.arrayContaining([a, b]))
    expect(await Promise.all([a, b, onKept, onOther, none].map((id) => eventOf(id)))).toEqual([
      kept.id,
      kept.id,
      kept.id,
      other.id,
      null,
    ])
  })

  it('refuses an event into itself', async () => {
    const { id } = await addEvent('Ramadan')
    await expect(mergeEvent(id, id)).rejects.toThrow('cannot be merged into itself')
  })

  it('refuses an event that is gone on either side', async () => {
    const { id } = await addEvent('Ramadan')
    await expect(mergeEvent('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergeEvent(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the row back and moves exactly the same transactions back', async () => {
    const old = await addEvent('Ramadan')
    const kept = await addEvent('Ramadan 2026')
    const onOld = await addTransaction(old.id)
    const alreadyKept = await addTransaction(kept.id)
    const { row, moved } = await mergeEvent(old.id, kept.id)

    await restoreEvent(row, moved)
    expect(await read(old.id)).toEqual(old)
    expect(await eventOf(onOld)).toBe(old.id)
    expect(await eventOf(alreadyKept)).toBe(kept.id)
  })

  it('leaves a transaction entered on the kept event after the merge with it', async () => {
    const old = await addEvent('Ramadan')
    const kept = await addEvent('Ramadan 2026')
    await addTransaction(old.id)
    const { row, moved } = await mergeEvent(old.id, kept.id)
    const later = await addTransaction(kept.id)

    await restoreEvent(row, moved)
    expect(await eventOf(later)).toBe(kept.id)
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const old = await addEvent('Ramadan')
    const kept = await addEvent('Ramadan 2026')
    const onOld = await addTransaction(old.id)
    const { row, moved } = await mergeEvent(old.id, kept.id)
    await addEvent('RAMADAN')

    await expect(restoreEvent(row, moved)).rejects.toThrow(NameTakenError)
    expect(await eventOf(onOld)).toBe(kept.id)
  })
})

describe('deleting an event', () => {
  it('is undone with its dates back', async () => {
    const event = await addEvent('Trip')
    await saveEvent({ id: event.id, name: 'Trip', startDate: '2026-11-02', endDate: null })
    const row = await deleteEvent(event.id)

    await restoreEvent(row)
    expect(await read(event.id)).toMatchObject({ start_date: '2026-11-02', end_date: null })
  })

  it('removes it and returns the row', async () => {
    const main = await addEvent('Ramadan')
    expect(await deleteEvent(main.id)).toEqual(main)
    expect(await read(main.id)).toBeNull()
  })

  it('refuses an event a transaction uses, with the reason', async () => {
    const main = await addEvent('Ramadan')
    await addTransaction(main.id)
    await expect(deleteEvent(main.id)).rejects.toThrow(
      '“Ramadan” has transactions. Merge it into another event first.',
    )
    expect(await read(main.id)).not.toBeNull()
  })

  it('refuses an event that is gone', async () => {
    await expect(deleteEvent('gone')).rejects.toThrow('no longer exists')
  })

  it('is undone by restoring the row', async () => {
    const main = await addEvent('Ramadan')
    await deleteEvent(main.id)
    await restoreEvent(main)
    expect(await read(main.id)).toEqual(main)
  })

  it('cannot be undone when the name is used again', async () => {
    const main = await addEvent('Ramadan')
    await deleteEvent(main.id)
    await addEvent('ramadan')
    await expect(restoreEvent(main)).rejects.toThrow('Another event already has this name.')
  })
})

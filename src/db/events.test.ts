import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { addEvent, eventsQuery } from './events'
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

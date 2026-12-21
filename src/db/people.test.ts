import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { addPerson, peopleQuery } from './people'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM people ORDER BY created_at, name')

describe('adding a person', () => {
  it('stores the person and returns the row', async () => {
    const row = await addPerson('Wife')

    expect(row).toMatchObject({ name: 'Wife' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addPerson('  My wife  ')
    expect(row.name).toBe('My wife')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addPerson(name)).rejects.toThrow(IntegrityError)
    await expect(addPerson(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['wife', 'WIFE', ' Wife '])('refuses %j when Wife exists', async (name) => {
    await addPerson('Wife')

    await expect(addPerson(name)).rejects.toThrow(NameTakenError)
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addPerson('Жена')

    await expect(addPerson('ЖЕНА')).rejects.toThrow(NameTakenError)
    await expect(addPerson('жена')).rejects.toThrow('already has this name')
  })
})

describe('reading people', () => {
  it('lists every person', async () => {
    const wife = await addPerson('Wife')
    const { sql, parameters } = peopleQuery.compile()

    const rows = await tx.getAll<{ id: string; name: string }>(sql, [...parameters])
    expect(rows).toEqual([{ id: wife.id, name: 'Wife' }])
  })
})

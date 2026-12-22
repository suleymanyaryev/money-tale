import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { runMigrations, type WriteTx } from './migrations'
import { testDb } from './test-db'
import { addUnit, unitsQuery } from './units'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await runMigrations(tx)
})

const listed = async () => {
  const { sql, parameters } = unitsQuery.compile()
  const rows = await tx.getAll<{ id: string; name: string }>(sql, [...parameters])
  return rows.map(({ name }) => name)
}

describe('adding a unit', () => {
  it('stores a counted unit beside the measures and returns the row', async () => {
    const row = await addUnit(' Pack ')

    expect(row).toMatchObject({ name: 'Pack' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await tx.getOptional('SELECT * FROM units WHERE id = ?', [row.id])).toEqual(row)
    expect(await listed()).toEqual(['g', 'kg', 'l', 'm', 'm2', 'ml', 'Pack'])
  })

  it('refuses an empty name', async () => {
    await expect(addUnit(' ')).rejects.toThrow(IntegrityError)
    await expect(addUnit(' ')).rejects.toThrow('A unit needs a name')
  })

  it.each(['big pack', 'pack(40', 'item)', '40', ';', 'pack:'])(
    'refuses %j, which the quick line could not read as one word',
    async (name) => {
      await expect(addUnit(name)).rejects.toThrow('A unit name is one word')
      expect(await listed()).toHaveLength(6)
    },
  )

  it.each(['pack', 'PACK', 'KG'])('refuses %j when a unit has that name', async (name) => {
    await addUnit('Pack')

    await expect(addUnit(name)).rejects.toThrow(NameTakenError)
    await expect(addUnit(name)).rejects.toThrow('Another unit already has this name.')
    expect(await listed()).toHaveLength(7)
  })
})

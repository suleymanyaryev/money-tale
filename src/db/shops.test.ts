import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { addShop, shopsQuery } from './shops'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM shops ORDER BY created_at, name')

describe('adding a shop', () => {
  it('stores the shop and returns the row', async () => {
    const row = await addShop('Ak gaya')

    expect(row).toMatchObject({ name: 'Ak gaya' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addShop('  Ak gaya  ')
    expect(row.name).toBe('Ak gaya')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addShop(name)).rejects.toThrow(IntegrityError)
    await expect(addShop(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['ak gaya', 'AK GAYA', ' Ak gaya '])('refuses %j when Ak gaya exists', async (name) => {
    await addShop('Ak gaya')

    await expect(addShop(name)).rejects.toThrow(NameTakenError)
    await expect(addShop(name)).rejects.toThrow('Another shop already has this name.')
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addShop('Ак гая')

    await expect(addShop('АК ГАЯ')).rejects.toThrow(NameTakenError)
  })
})

describe('reading shops', () => {
  it('lists every shop', async () => {
    const shop = await addShop('Ak gaya')
    const { sql, parameters } = shopsQuery.compile()

    const rows = await tx.getAll<{ id: string; name: string }>(sql, [...parameters])
    expect(rows).toEqual([{ id: shop.id, name: 'Ak gaya' }])
  })
})

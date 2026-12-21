import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addItem } from './items'
import { IntegrityError, NameTakenError } from './integrity'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM items ORDER BY created_at, name')

describe('adding an item', () => {
  it('stores a top-level item and returns the row', async () => {
    const row = await addItem('Potato')

    expect(row).toMatchObject({ name: 'Potato', parent_id: null })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name', async () => {
    const row = await addItem('  Labneh cheese  ')
    expect(row.name).toBe('Labneh cheese')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addItem(name)).rejects.toThrow(IntegrityError)
    await expect(addItem(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['potato', 'POTATO', ' Potato '])('refuses %j when Potato exists', async (name) => {
    await addItem('Potato')

    await expect(addItem(name)).rejects.toThrow(NameTakenError)
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addItem('Картошка')

    await expect(addItem('КАРТОШКА')).rejects.toThrow(NameTakenError)
    await expect(addItem('картошка')).rejects.toThrow('already has this name')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { addTag, tagsQuery } from './tags'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM tags ORDER BY created_at, name')

describe('adding a tag', () => {
  it('stores the tag and returns the row', async () => {
    const row = await addTag('home-ag')

    expect(row).toMatchObject({ name: 'home-ag' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addTag('  Home AG  ')
    expect(row.name).toBe('Home AG')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addTag(name)).rejects.toThrow(IntegrityError)
    await expect(addTag(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['home-ag', 'HOME-AG', ' Home-Ag '])('refuses %j when home-ag exists', async (name) => {
    await addTag('home-ag')

    await expect(addTag(name)).rejects.toThrow(NameTakenError)
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addTag('Дом')

    await expect(addTag('ДОМ')).rejects.toThrow(NameTakenError)
    await expect(addTag('дом')).rejects.toThrow('Another tag already has this name.')
  })

  it('allows a name that a person or an item already has', async () => {
    for (const table of ['people', 'items']) {
      await tx.execute(
        `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)`,
        [table, 'gift', 'now', 'now'],
      )
    }

    const row = await addTag('gift')
    expect(row.name).toBe('gift')
  })
})

describe('reading tags', () => {
  it('lists every tag', async () => {
    const home = await addTag('home-ag')
    const { sql, parameters } = tagsQuery.compile()

    const rows = await tx.getAll<{ id: string; name: string }>(sql, [...parameters])
    expect(rows).toEqual([{ id: home.id, name: 'home-ag' }])
  })
})

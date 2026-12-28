import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { Named } from '@/shared/names/named'
import { addEvent, saveEvent } from './events'
import type { WriteTx } from './migrations'
import { addPerson, savePerson } from './people'
import { addShop, saveShop } from './shops'
import { addTag, saveTag } from './tags'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(() => {
  tx = testDb()
})

// The quick line writes a space as `_`, so a name with `_` could never be matched.
const lists = [
  { table: 'people', add: addPerson, save: savePerson },
  { table: 'tags', add: addTag, save: saveTag },
  { table: 'shops', add: addShop, save: saveShop },
  {
    table: 'events',
    add: addEvent,
    save: ({ id, name }: Named) => saveEvent({ id, name, startDate: null, endDate: null }),
  },
]

describe.each(lists)('a name in $table', ({ table, add, save }) => {
  it('is refused when it has an underscore, on adding', async () => {
    await expect(add('home_ag')).rejects.toThrow(IntegrityError)
    await expect(add('home_ag')).rejects.toThrow('cannot have _')
    expect(await tx.getAll(`SELECT id FROM ${table}`)).toEqual([])
  })

  it('is refused when it has an underscore, on saving', async () => {
    const row = await add('Home')

    await expect(save({ id: row.id, name: 'home_ag' })).rejects.toThrow('cannot have _')
    expect(await tx.getOptional(`SELECT name FROM ${table}`)).toEqual({ name: 'Home' })
  })
})

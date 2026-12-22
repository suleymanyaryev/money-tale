import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { addItem, saveItem } from './items'
import { runMigrations, type WriteTx } from './migrations'
import { addProduct, productsQuery } from './products'
import { testDb } from './test-db'
import { addUnit } from './units'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx
let powder: string

beforeEach(async () => {
  tx = testDb()
  await runMigrations(tx)
  const item = await addItem('Washing powder')
  powder = item.id
})

const listed = () => {
  const { sql, parameters } = productsQuery.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

describe('adding a product', () => {
  it('stores it under its item and returns the row', async () => {
    const row = await addProduct({ name: ' Persil 3kg ', itemId: powder })

    expect(row.created_at).toBe(row.updated_at)
    expect(await tx.getOptional('SELECT * FROM products WHERE id = ?', [row.id])).toEqual(row)
    expect(await listed()).toEqual([
      {
        id: row.id,
        name: 'Persil 3kg',
        itemId: powder,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
      },
    ])
  })

  it('takes a usual unit and size', async () => {
    const pack = await addUnit('pack')
    const usual = { unitId: pack.id, sizeQuantity: 3000, sizeUnitId: 'kg' }
    await addProduct({ name: 'Persil 3kg', itemId: powder, ...usual })

    expect(await listed()).toMatchObject([usual])
  })

  it.each([
    [{ unitId: 'gone' }, 'The unit no longer exists.'],
    [{ unitId: 'kg', sizeQuantity: 3000, sizeUnitId: 'kg' }, 'A size needs a counted unit'],
    [{ sizeQuantity: 3000, sizeUnitId: 'kg' }, 'A size needs a counted unit'],
    [{ unitId: 'kg', sizeQuantity: 3000 }, 'A size needs both its number and its unit.'],
  ])('refuses the usual unit and size %j', async (usual, reason) => {
    await expect(addProduct({ name: 'Persil 3kg', itemId: powder, ...usual })).rejects.toThrow(
      reason,
    )
    expect(await listed()).toEqual([])
  })

  it('refuses an empty name and an item that is gone', async () => {
    await expect(addProduct({ name: ' ', itemId: powder })).rejects.toThrow(
      'A product needs a name',
    )
    await expect(addProduct({ name: 'Persil', itemId: 'gone' })).rejects.toThrow(IntegrityError)
    expect(await listed()).toEqual([])
  })

  it('refuses a name that a product or an item has, whatever its letter case', async () => {
    await addProduct({ name: 'Persil 3kg', itemId: powder })

    const again = addProduct({ name: 'PERSIL 3KG', itemId: powder })
    await expect(again).rejects.toThrow(NameTakenError)
    await expect(again).rejects.toThrow('Another product already has this name.')
    await expect(addProduct({ name: 'washing POWDER', itemId: powder })).rejects.toThrow(
      'An item already has this name.',
    )
    expect(await listed()).toHaveLength(1)
  })
})

describe('an item name that a product has', () => {
  it('is refused, whatever its letter case', async () => {
    await addProduct({ name: 'Persil 3kg', itemId: powder })

    await expect(addItem('persil 3KG')).rejects.toThrow(NameTakenError)
    await expect(addItem('persil 3KG')).rejects.toThrow('A product already has this name.')
    await expect(saveItem({ id: powder, name: 'persil 3kg', parentId: null })).rejects.toThrow(
      'A product already has this name.',
    )
  })
})

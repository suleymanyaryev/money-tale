import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { addItem, deleteItem, mergeItem, restoreItem, saveItem } from './items'
import { runMigrations, type WriteTx } from './migrations'
import {
  addProduct,
  deleteProduct,
  mergeProduct,
  productsQuery,
  productsUsesQuery,
  restoreProduct,
  saveProduct,
} from './products'
import { testDb } from './test-db'
import { addUnit, deleteUnit } from './units'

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
    [{ unitId: 'kg', sizeQuantity: 3000, sizeUnitId: 'kg' }, 'only a counted unit has a size'],
    [{ sizeQuantity: 3000, sizeUnitId: 'kg' }, 'only a counted unit has a size'],
    [{ unitId: 'kg', sizeQuantity: 3000 }, 'the size needs its own unit, such as (40 item)'],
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

const pack3kg = async () => {
  const pack = await addUnit('pack')
  return { unitId: pack.id, sizeQuantity: 3000, sizeUnitId: 'kg' }
}

const addTransaction = async (itemId: string, productId: string | null = null) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, note, to_finish, created_at, updated_at, item_id, product_id, quantity, unit_id) VALUES (?, '2026-12-18', 'w', -100, 1, '', 0, 'then', 'then', ?, ?, 2000, 'kg')",
    [id, itemId, productId],
  )
  return id
}

const transactions = async () => {
  const rows = await tx.getAll<{ id: string; item_id: string; product_id: string | null }>(
    'SELECT id, item_id, product_id FROM transactions',
  )
  return Object.fromEntries(rows.map((row) => [row.id, [row.item_id, row.product_id]]))
}

const stored = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM products WHERE id = ?', [id])

describe('the number of transactions', () => {
  it('is given for each product', async () => {
    const persil = await addProduct({ name: 'Persil', itemId: powder })
    await addProduct({ name: 'Ariel', itemId: powder })
    await addTransaction(powder, persil.id)
    await addTransaction(powder, persil.id)
    await addTransaction(powder)

    const { sql, parameters } = productsUsesQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toMatchObject([
      { name: 'Ariel', itemId: powder, uses: 0 },
      { name: 'Persil', itemId: powder, uses: 2 },
    ])
  })
})

describe('saving a product', () => {
  it('trims a new name and keeps the rest', async () => {
    const usual = await pack3kg()
    const { id } = await addProduct({ name: 'Persl', itemId: powder, ...usual })
    await saveProduct(id, { name: ' Persil ' })

    expect(await listed()).toEqual([{ id, name: 'Persil', itemId: powder, ...usual }])
  })

  it('may change only the letter case of its own name', async () => {
    const { id } = await addProduct({ name: 'persil', itemId: powder })
    await saveProduct(id, { name: 'Persil' })
    expect(await listed()).toMatchObject([{ name: 'Persil' }])
  })

  it('refuses an empty name and a name in use', async () => {
    await addProduct({ name: 'Ariel', itemId: powder })
    const { id } = await addProduct({ name: 'Persil', itemId: powder })

    await expect(saveProduct(id, { name: ' ' })).rejects.toThrow('A product needs a name')
    await expect(saveProduct(id, { name: 'ARIEL' })).rejects.toThrow(
      'Another product already has this name.',
    )
    await expect(saveProduct(id, { name: 'washing powder' })).rejects.toThrow(
      'An item already has this name.',
    )
    expect(await stored(id)).toMatchObject({ name: 'Persil' })
  })

  it('changes the usual unit and size, and no transaction', async () => {
    const { id } = await addProduct({ name: 'Persil', itemId: powder })
    await addTransaction(powder, id)
    const before = await tx.getAll('SELECT * FROM transactions')
    const usual = await pack3kg()

    await saveProduct(id, usual)
    expect(await listed()).toMatchObject([usual])
    await saveProduct(id, { unitId: null, sizeQuantity: null, sizeUnitId: null })
    expect(await listed()).toMatchObject([{ unitId: null, sizeQuantity: null, sizeUnitId: null }])
    expect(await tx.getAll('SELECT * FROM transactions')).toEqual(before)
  })

  it('takes units made just before, which stay when the save is refused', async () => {
    const { id } = await addProduct({ name: 'Eggs 30', itemId: powder })
    const box = await addUnit('box')
    const egg = await addUnit('egg')
    const usual = { unitId: box.id, sizeQuantity: 30_000, sizeUnitId: egg.id }
    await expect(saveProduct(id, { ...usual, sizeQuantity: 0 })).rejects.toThrow(
      'must be above zero',
    )
    expect(await listed()).toMatchObject([{ unitId: null, sizeQuantity: null, sizeUnitId: null }])

    await saveProduct(id, usual)
    expect(await listed()).toMatchObject([usual])
  })

  it('refuses a size on a measure, a unit that is gone and a product that is gone', async () => {
    const { id } = await addProduct({ name: 'Persil', itemId: powder })
    await expect(
      saveProduct(id, { unitId: 'kg', sizeQuantity: 3000, sizeUnitId: 'kg' }),
    ).rejects.toThrow('only a counted unit has a size')
    await expect(saveProduct(id, { unitId: 'gone' })).rejects.toThrow('The unit no longer exists.')
    await expect(saveProduct('gone', { name: 'x' })).rejects.toThrow(
      'The product no longer exists.',
    )
  })
})

describe('moving a product to another item', () => {
  it('gives every transaction of it the new item, and its undo the old one', async () => {
    const soap = await addItem('Soap')
    const persil = await addProduct({ name: 'Persil', itemId: powder })
    const ariel = await addProduct({ name: 'Ariel', itemId: powder })
    const first = await addTransaction(powder, persil.id)
    const second = await addTransaction(powder, persil.id)
    const bare = await addTransaction(powder)
    const other = await addTransaction(powder, ariel.id)
    const already = await addTransaction(soap.id)
    const before = await transactions()

    await saveProduct(persil.id, { itemId: soap.id })
    expect(await stored(persil.id)).toMatchObject({ item_id: soap.id })
    expect(await transactions()).toEqual({
      [first]: [soap.id, persil.id],
      [second]: [soap.id, persil.id],
      [bare]: [powder, null],
      [other]: [powder, ariel.id],
      [already]: [soap.id, null],
    })

    await saveProduct(persil.id, { itemId: powder })
    expect(await transactions()).toEqual(before)
  })

  it('refuses an item that is gone', async () => {
    const { id } = await addProduct({ name: 'Persil', itemId: powder })
    await expect(saveProduct(id, { itemId: 'gone' })).rejects.toThrow('The item no longer exists.')
    expect(await stored(id)).toMatchObject({ item_id: powder })
  })
})

describe('merging a product', () => {
  it('gives its transactions the kept product and its item, and the undo puts them back', async () => {
    const soap = await addItem('Soap')
    const kept = await addProduct({ name: 'Persil', itemId: soap.id })
    const merged = await addProduct({ name: 'Persl', itemId: powder, ...(await pack3kg()) })
    const moved = await addTransaction(powder, merged.id)
    const own = await addTransaction(soap.id, kept.id)

    const { row, move } = await mergeProduct(merged.id, kept.id)
    expect(row).toEqual(merged)
    expect(await stored(merged.id)).toBeNull()
    expect(await transactions()).toEqual({
      [moved]: [soap.id, kept.id],
      [own]: [soap.id, kept.id],
    })

    const later = await addTransaction(soap.id, kept.id)
    await restoreProduct(row, move)
    expect(await stored(merged.id)).toEqual(merged)
    expect(await transactions()).toEqual({
      [moved]: [powder, merged.id],
      [own]: [soap.id, kept.id],
      [later]: [soap.id, kept.id],
    })
  })

  it('refuses a product into itself or one that is gone', async () => {
    const { id } = await addProduct({ name: 'Persil', itemId: powder })
    await expect(mergeProduct(id, id)).rejects.toThrow('cannot be merged into itself')
    await expect(mergeProduct(id, 'gone')).rejects.toThrow('no longer exists')
    expect(await listed()).toHaveLength(1)
  })
})

describe('deleting a product', () => {
  it('removes it, and the undo puts the same row back', async () => {
    const persil = await addProduct({ name: 'Persil', itemId: powder, ...(await pack3kg()) })
    const row = await deleteProduct(persil.id)
    expect(await listed()).toEqual([])
    await restoreProduct(row)
    expect(await stored(persil.id)).toEqual(persil)
  })

  it('is refused while a transaction uses it', async () => {
    const { id } = await addProduct({ name: 'Persil', itemId: powder })
    await addTransaction(powder, id)
    await expect(deleteProduct(id)).rejects.toThrow(
      '“Persil” has transactions. Merge it into another product first.',
    )
    expect(await listed()).toHaveLength(1)
  })

  it('cannot be undone when the name is used again, or the item or a unit is gone', async () => {
    const usual = await pack3kg()
    const persil = await addProduct({ name: 'Persil', itemId: powder, ...usual })
    const row = await deleteProduct(persil.id)
    const again = await addProduct({ name: 'PERSIL', itemId: powder })
    await expect(restoreProduct(row)).rejects.toThrow(NameTakenError)
    await deleteProduct(again.id)

    await deleteUnit(usual.unitId)
    await expect(restoreProduct(row)).rejects.toThrow('The unit no longer exists.')
    await deleteItem(powder)
    await expect(restoreProduct(row)).rejects.toThrow('The item no longer exists.')
  })
})

describe('an item with products', () => {
  it('is not deleted', async () => {
    await addProduct({ name: 'Persil', itemId: powder })
    await expect(deleteItem(powder)).rejects.toThrow(
      '“Washing powder” has products. Move or merge them first.',
    )
    expect(await tx.getOptional('SELECT id FROM items WHERE id = ?', [powder])).not.toBeNull()
  })

  it('moves them when it is merged, and its undo moves them back', async () => {
    const soap = await addItem('Soap')
    const persil = await addProduct({ name: 'Persil', itemId: powder })
    const dove = await addProduct({ name: 'Dove', itemId: soap.id })
    const bought = await addTransaction(powder, persil.id)
    const bare = await addTransaction(powder)
    const own = await addTransaction(soap.id, dove.id)
    const before = await transactions()

    const { row, move } = await mergeItem(powder, soap.id)
    expect(await stored(persil.id)).toMatchObject({ item_id: soap.id })
    expect(await transactions()).toEqual({
      [bought]: [soap.id, persil.id],
      [bare]: [soap.id, null],
      [own]: [soap.id, dove.id],
    })

    await restoreItem(row, move)
    expect(await stored(persil.id)).toMatchObject({ item_id: powder })
    expect(await stored(dove.id)).toMatchObject({ item_id: soap.id })
    expect(await transactions()).toEqual(before)
  })

  it('leaves a product that was moved to a third item since, with its transactions', async () => {
    const soap = await addItem('Soap')
    const bleach = await addItem('Bleach')
    const persil = await addProduct({ name: 'Persil', itemId: powder })
    const domestos = await addProduct({ name: 'Domestos', itemId: powder })
    const washed = await addTransaction(powder, persil.id)
    const cleaned = await addTransaction(powder, domestos.id)
    const { row, move } = await mergeItem(powder, soap.id)
    await saveProduct(domestos.id, { itemId: bleach.id })

    await restoreItem(row, move)
    expect(await stored(persil.id)).toMatchObject({ item_id: powder })
    expect(await stored(domestos.id)).toMatchObject({ item_id: bleach.id })
    expect(await transactions()).toEqual({
      [washed]: [powder, persil.id],
      [cleaned]: [bleach.id, domestos.id],
    })
  })
})

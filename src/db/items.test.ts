import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addItem, deleteItem, itemUsesQuery, mergeItem, restoreItem, saveItem } from './items'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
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

  it('refuses _ in a new name, as the other lists do', async () => {
    await expect(addItem('olive_oil')).rejects.toThrow(
      'An item name cannot have _ in it. Use a space.',
    )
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

const addChild = async (name: string, parentId: string) => {
  const { id } = await addItem(name)
  await saveItem({ id, name, parentId })
  return id
}

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM items WHERE id = ?', [id])

const addTransaction = (itemId: string | null) => {
  const id = crypto.randomUUID()
  return tx
    .execute(
      "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, '2026-12-18', 'w', 100, 1, NULL, ?, '', 0, 'now', 'now')",
      [id, itemId],
    )
    .then(() => id)
}

const itemsOfTransactions = async () => {
  const rows = await tx.getAll<{ id: string; item_id: string | null }>(
    'SELECT id, item_id FROM transactions',
  )
  return Object.fromEntries(rows.map((row) => [row.id, row.item_id]))
}

describe('changing an item', () => {
  it('renames it and keeps its id, parent and creation time', async () => {
    const parent = await addItem('Cheese')
    const child = await addChild('Labneh', parent.id)
    const before = await read(child)

    await saveItem({ id: child, name: ' Labneh cheese ', parentId: parent.id })
    const after = await read(child)
    expect(after).toMatchObject({ name: 'Labneh cheese', parent_id: parent.id })
    expect(after?.created_at).toBe(before?.created_at)
  })

  it('lets an item keep its name with another letter case', async () => {
    const { id } = await addItem('potato')
    await saveItem({ id, name: 'Potato', parentId: null })
    expect(await read(id)).toMatchObject({ name: 'Potato' })
  })

  it('refuses an empty name', async () => {
    const { id } = await addItem('Potato')
    await expect(saveItem({ id, name: '  ', parentId: null })).rejects.toThrow('needs a name')
    expect(await read(id)).toMatchObject({ name: 'Potato' })
  })

  it('refuses _ in a name, with the words of adding', async () => {
    const { id } = await addItem('Bread')
    await expect(saveItem({ id, name: 'white_bread', parentId: null })).rejects.toThrow(
      'An item name cannot have _ in it. Use a space.',
    )
    expect(await read(id)).toMatchObject({ name: 'Bread' })
  })

  it('refuses a stored name that has _, also when only the parent changes', async () => {
    const parent = await addItem('Cheese')
    const { id } = await addItem('Bread')
    await tx.execute("UPDATE items SET name = 'white_bread' WHERE id = ?", [id])

    await expect(saveItem({ id, name: 'white_bread', parentId: parent.id })).rejects.toThrow(
      'An item name cannot have _ in it. Use a space.',
    )
    expect(await read(id)).toMatchObject({ name: 'white_bread', parent_id: null })
  })

  it('refuses a name another item has, in any case and alphabet', async () => {
    await addItem('Картошка')
    const { id } = await addItem('Potato')
    await expect(saveItem({ id, name: 'КАРТОШКА', parentId: null })).rejects.toThrow(NameTakenError)
    await expect(saveItem({ id, name: 'КАРТОШКА', parentId: null })).rejects.toThrow(
      'Another item already has this name.',
    )
  })

  it('refuses an item that is gone', async () => {
    await expect(saveItem({ id: 'gone', name: 'x', parentId: null })).rejects.toThrow(
      'no longer exists',
    )
  })
})

const addWith = (name: string, parentId: string | null = null) => saveItem({ name, parentId })

describe('saving an item that has no id', () => {
  it('adds it at the top level and returns its id', async () => {
    const id = await addWith(' Beverage ')
    expect(await stored()).toEqual([
      expect.objectContaining({ id, name: 'Beverage', parent_id: null }),
    ])
  })

  it('adds it under its parent in one write', async () => {
    const beverage = await addWith('Beverage')
    const cola = await read(await addWith('Cola', beverage))

    expect(cola).toMatchObject({ name: 'Cola', parent_id: beverage })
    // No second write, which would change `updated_at`.
    expect(cola?.updated_at).toBe(cola?.created_at)
  })

  it.each(['cola', 'COLA'])('refuses %j when an item Cola exists', async (name) => {
    await addWith('Cola')
    await expect(addWith(name)).rejects.toThrow(
      new NameTakenError('Another item already has this name.'),
    )
    expect(await stored()).toHaveLength(1)
  })

  it.each(['Pepsi', 'PEPSI'])('refuses %j when a product Pepsi exists', async (name) => {
    await tx.execute("INSERT INTO products (id, name, item_id) VALUES ('p', 'Pepsi', 'cola')")
    await expect(addWith(name)).rejects.toThrow(
      new NameTakenError('A product already has this name.'),
    )
    expect(await stored()).toEqual([])
  })

  it('refuses an empty name and one with _', async () => {
    await expect(addWith('  ')).rejects.toThrow('needs a name')
    await expect(addWith('olive_oil')).rejects.toThrow('cannot have _ in it')
    expect(await stored()).toEqual([])
  })

  it('refuses a parent that is gone and one that is itself a child', async () => {
    const cola = await addWith('Cola', await addWith('Beverage'))
    await expect(addWith('Pepsi', 'gone')).rejects.toThrow('The parent no longer exists')
    await expect(addWith('Pepsi', cola)).rejects.toThrow('itself under another')
    expect(await stored()).toHaveLength(2)
  })
})

describe('putting an item under a parent', () => {
  it('moves it under a top-level item and back to the top level', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addItem('Labneh')

    await saveItem({ id: labneh.id, name: 'Labneh', parentId: cheese.id })
    expect(await read(labneh.id)).toMatchObject({ parent_id: cheese.id })
    await saveItem({ id: labneh.id, name: 'Labneh', parentId: null })
    expect(await read(labneh.id)).toMatchObject({ parent_id: null })
  })

  it('refuses the item itself as its parent', async () => {
    const { id } = await addItem('Cheese')
    await expect(saveItem({ id, name: 'Cheese', parentId: id })).rejects.toThrow(
      'cannot be its own parent',
    )
  })

  it('refuses a parent that is gone and one that is itself a child', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addChild('Labneh', cheese.id)
    const feta = await addItem('Feta')
    await expect(saveItem({ id: feta.id, name: 'Feta', parentId: 'gone' })).rejects.toThrow(
      'The parent no longer exists',
    )
    await expect(saveItem({ id: feta.id, name: 'Feta', parentId: labneh })).rejects.toThrow(
      'itself under another',
    )
  })

  it('refuses a parent for an item with children', async () => {
    const cheese = await addItem('Cheese')
    await addChild('Labneh', cheese.id)
    const dairy = await addItem('Dairy')
    await expect(saveItem({ id: cheese.id, name: 'Cheese', parentId: dairy.id })).rejects.toThrow(
      'has items under it',
    )
  })

  it('still renames an item with children that keeps no parent', async () => {
    const cheese = await addItem('Cheese')
    await addChild('Labneh', cheese.id)
    await saveItem({ id: cheese.id, name: 'Cheeses', parentId: null })
    expect(await read(cheese.id)).toMatchObject({ name: 'Cheeses' })
  })
})

describe('merging an item', () => {
  it('removes the first, leaves the kept one as it was and returns the removed row', async () => {
    const potato = await addItem('Potato')
    const potatoes = await addItem('Potatoes')
    const keptBefore = await read(potato.id)

    const { row, move } = await mergeItem(potatoes.id, potato.id)
    expect(row).toEqual(potatoes)
    expect(move.transactionIds).toEqual([])
    expect(await read(potatoes.id)).toBeNull()
    expect(await read(potato.id)).toEqual(keptBefore)
  })

  it('moves every transaction of the removed item and returns their ids', async () => {
    const potato = await addItem('Potato')
    const potatoes = await addItem('Potatoes')
    const a = await addTransaction(potatoes.id)
    const b = await addTransaction(potatoes.id)
    const own = await addTransaction(potato.id)
    const none = await addTransaction(null)

    const { move } = await mergeItem(potatoes.id, potato.id)
    expect(move.transactionIds).toHaveLength(2)
    expect(move.transactionIds).toEqual(expect.arrayContaining([a, b]))
    expect(await itemsOfTransactions()).toEqual({
      [a]: potato.id,
      [b]: potato.id,
      [own]: potato.id,
      [none]: null,
    })
  })

  it('merges across levels', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addChild('Labneh', cheese.id)
    await expect(mergeItem(labneh, cheese.id)).resolves.toBeDefined()
  })

  it('refuses an item into itself', async () => {
    const { id } = await addItem('Potato')
    await expect(mergeItem(id, id)).rejects.toThrow('cannot be merged into itself')
  })

  it('refuses an item with children, and says to move or merge them first', async () => {
    const cheese = await addItem('Cheese')
    await addChild('Labneh', cheese.id)
    const other = await addItem('Dairy')
    await expect(mergeItem(cheese.id, other.id)).rejects.toThrow(
      'Move or merge its children first.',
    )
    expect(await read(cheese.id)).not.toBeNull()
  })

  it('refuses an item that is gone on either side', async () => {
    const { id } = await addItem('Potato')
    await expect(mergeItem('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergeItem(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the row back and moves exactly the same transactions back', async () => {
    const potato = await addItem('Potato')
    const potatoes = await addItem('Potatoes')
    const moved = await addTransaction(potatoes.id)
    const own = await addTransaction(potato.id)
    const { row, move } = await mergeItem(potatoes.id, potato.id)
    // Entered after the merge, so it belongs to the kept item.
    const later = await addTransaction(potato.id)

    await restoreItem(row, move)
    expect(await read(potatoes.id)).toEqual(potatoes)
    expect(await itemsOfTransactions()).toEqual({
      [moved]: potatoes.id,
      [own]: potato.id,
      [later]: potato.id,
    })
  })

  it('leaves a transaction that was given a third item since', async () => {
    const potato = await addItem('Potato')
    const potatoes = await addItem('Potatoes')
    const onion = await addItem('Onion')
    const moved = await addTransaction(potatoes.id)
    const changed = await addTransaction(potatoes.id)
    const { row, move } = await mergeItem(potatoes.id, potato.id)
    await tx.execute('UPDATE transactions SET item_id = ? WHERE id = ?', [onion.id, changed])

    await restoreItem(row, move)
    expect(await itemsOfTransactions()).toEqual({ [moved]: potatoes.id, [changed]: onion.id })
  })

  it('puts a merged child back under its parent', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addChild('Labneh', cheese.id)
    const dairy = await addItem('Dairy')
    const before = await read(labneh)
    const { row, move } = await mergeItem(labneh, dairy.id)
    await restoreItem(row, move)
    expect(await read(labneh)).toEqual(before)
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const potato = await addItem('Potato')
    const potatoes = await addItem('Potatoes')
    const moved = await addTransaction(potatoes.id)
    const { row, move } = await mergeItem(potatoes.id, potato.id)
    await addItem('POTATOES')

    await expect(restoreItem(row, move)).rejects.toThrow(NameTakenError)
    expect(await itemsOfTransactions()).toEqual({ [moved]: potato.id })
  })

  it('is refused when the parent is gone or is a child now', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addChild('Labneh', cheese.id)
    const dairy = await addItem('Dairy')
    const { row } = await mergeItem(labneh, dairy.id)
    await deleteItem(cheese.id)
    await expect(restoreItem(row)).rejects.toThrow('The parent no longer exists')

    const top = await addItem('Top')
    const parent = await addItem('Parent')
    const child = await addChild('Child', parent.id)
    const removed = await mergeItem(child, dairy.id)
    await saveItem({ id: parent.id, name: 'Parent', parentId: top.id })
    await expect(restoreItem(removed.row)).rejects.toThrow('itself under another')
  })
})

describe('deleting an item', () => {
  it('removes it and returns the row', async () => {
    const potato = await addItem('Potato')
    expect(await deleteItem(potato.id)).toEqual(potato)
    expect(await read(potato.id)).toBeNull()
  })

  it('refuses an item a transaction uses', async () => {
    const { id } = await addItem('Potato')
    await addTransaction(id)
    await expect(deleteItem(id)).rejects.toThrow(
      'has transactions. Merge it into another item first.',
    )
    expect(await read(id)).not.toBeNull()
  })

  it('refuses an item with children', async () => {
    const cheese = await addItem('Cheese')
    await addChild('Labneh', cheese.id)
    await expect(deleteItem(cheese.id)).rejects.toThrow('Move or delete its children first.')
    expect(await read(cheese.id)).not.toBeNull()
  })

  it('deletes a child', async () => {
    const cheese = await addItem('Cheese')
    const labneh = await addChild('Labneh', cheese.id)
    await expect(deleteItem(labneh)).resolves.toBeDefined()
  })

  it('refuses an item that is gone', async () => {
    await expect(deleteItem('gone')).rejects.toThrow('no longer exists')
  })

  it('is undone with the same row back', async () => {
    const potato = await addItem('Potato')
    await restoreItem(await deleteItem(potato.id))
    expect(await read(potato.id)).toEqual(potato)
  })
})

const usesOf = (id: string) => {
  const { sql, parameters } = itemUsesQuery(id).compile()
  return tx.getAll(sql, [...parameters])
}

describe('the uses of one item', () => {
  it('tells its transactions and its products from those of other items', async () => {
    const potato = await addItem('Potato')
    const apple = await addItem('Apple')
    await addTransaction(apple.id)
    await tx.execute("INSERT INTO products (id, item_id, name) VALUES ('lays', ?, 'Lays')", [
      apple.id,
    ])

    expect(await usesOf(potato.id)).toEqual([{ hasTransactions: 0, hasProducts: 0 }])
    expect(await usesOf(apple.id)).toEqual([{ hasTransactions: 1, hasProducts: 1 }])
  })
})

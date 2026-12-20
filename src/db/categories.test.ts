import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  deleteCategory,
  mergeCategory,
  restoreCategory,
  saveCategory,
  type CategoryDraft,
} from './categories'
import { IntegrityError, NameTakenError } from './integrity'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

interface Row {
  id: string
  name: string
  kind: string
  parent_id: string | null
  icon: string
  color: string | null
  archived: number
}

const read = async (id: string) => {
  const rows = await tx.getAll<Row>(
    'SELECT id, name, kind, parent_id, icon, color, archived FROM categories WHERE id = ?',
    [id],
  )
  return rows[0]!
}

const draft = (name: string, extra: Partial<CategoryDraft> = {}): CategoryDraft => ({
  name,
  parentId: null,
  kind: 'expense',
  icon: 'tag',
  color: 'slate',
  ...extra,
})

const add = async (name: string, extra: Partial<CategoryDraft> = {}) => {
  const { id } = await saveCategory(draft(name, extra))
  return id
}

const archive = (id: string) => tx.execute('UPDATE categories SET archived = 1 WHERE id = ?', [id])

beforeEach(() => {
  tx = testDb()
})

describe('adding a top-level category', () => {
  it('stores the name, kind, icon and colour, and says which id and kind it got', async () => {
    const saved = await saveCategory(
      draft('Pets', { kind: 'income', icon: 'heart', color: 'pink' }),
    )
    expect(saved.kind).toBe('income')
    expect(await read(saved.id)).toEqual({
      id: saved.id,
      name: 'Pets',
      kind: 'income',
      parent_id: null,
      icon: 'heart',
      color: 'pink',
      archived: 0,
    })
  })

  it('trims the name', async () => {
    const id = await add('  Pets \n')
    expect(await read(id)).toMatchObject({ name: 'Pets' })
  })

  it.each(['', ' ', '\t\n'])('refuses the empty name %j', async (name) => {
    await expect(saveCategory(draft(name))).rejects.toThrow(IntegrityError)
    await expect(saveCategory(draft(name))).rejects.toThrow('A category needs a name')
  })

  it('refuses a name used by another top-level category of the same kind, in any case', async () => {
    await add('Такси')
    await expect(saveCategory(draft('Такси'))).rejects.toThrow(NameTakenError)
    await expect(saveCategory(draft('такси'))).rejects.toThrow(NameTakenError)
    await expect(saveCategory(draft('ТАКСИ'))).rejects.toThrow(NameTakenError)
  })

  it('allows the same name for the other kind', async () => {
    await add('Gifts')
    await expect(saveCategory(draft('Gifts', { kind: 'income' }))).resolves.toBeDefined()
  })

  it('allows a name that a child of some group has', async () => {
    const food = await add('Food')
    await add('Other', { parentId: food })
    await expect(saveCategory(draft('Other'))).resolves.toBeDefined()
  })

  it('refuses a name used by an archived category, and says so', async () => {
    const old = await add('Old')
    await archive(old)
    const refused = saveCategory(draft('old'))
    await expect(refused).rejects.toThrow(NameTakenError)
    await expect(refused).rejects.toThrow(/archived/i)
  })

  it('does not say archived for a name used by an active category', async () => {
    await add('Pets')
    await expect(saveCategory(draft('pets'))).rejects.not.toThrow(/archived/i)
  })
})

describe('adding a child', () => {
  it('takes the kind of its parent whatever was passed, and has no colour', async () => {
    const salary = await add('Income', { kind: 'income', color: 'teal' })
    const saved = await saveCategory(draft('Bonus', { parentId: salary, kind: 'expense' }))
    expect(saved.kind).toBe('income')
    expect(await read(saved.id)).toMatchObject({
      kind: 'income',
      parent_id: salary,
      color: null,
    })
  })

  it('refuses a parent that does not exist', async () => {
    await expect(saveCategory(draft('Bread', { parentId: 'gone' }))).rejects.toThrow(IntegrityError)
  })

  it('refuses a parent that is a child', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    await expect(saveCategory(draft('Rye', { parentId: bread }))).rejects.toThrow(
      'under a category that is itself under another',
    )
  })

  it('refuses an archived parent', async () => {
    const food = await add('Food')
    await archive(food)
    await expect(saveCategory(draft('Bread', { parentId: food }))).rejects.toThrow(/archived/)
  })

  it('refuses a name used under the same parent, in any case and alphabet', async () => {
    const food = await add('Еда')
    await add('Хлеб', { parentId: food })
    await expect(saveCategory(draft('хлеб', { parentId: food }))).rejects.toThrow(NameTakenError)
    await expect(saveCategory(draft('ХЛЕБ', { parentId: food }))).rejects.toThrow(NameTakenError)
  })

  it('allows the same name under two parents', async () => {
    const food = await add('Food')
    const home = await add('Home')
    await add('Other', { parentId: food })
    await expect(saveCategory(draft('Other', { parentId: home }))).resolves.toBeDefined()
  })

  it('refuses a name used by an archived child of the same parent, and says so', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    await archive(bread)
    await expect(saveCategory(draft('Bread', { parentId: food }))).rejects.toThrow(/archived/i)
  })

  it('allows the name of a top-level category', async () => {
    const food = await add('Food')
    await add('Home')
    await expect(saveCategory(draft('Home', { parentId: food }))).resolves.toBeDefined()
  })
})

describe('changing a category', () => {
  it('changes the name, icon and colour of a top-level category and keeps its place', async () => {
    const id = await add('Food', { color: 'green' })
    const saved = await saveCategory(
      draft('Groceries', { id, icon: 'apple', color: 'red', kind: 'income' }),
    )
    expect(saved).toEqual({ id, kind: 'expense' })
    expect(await read(id)).toMatchObject({
      name: 'Groceries',
      icon: 'apple',
      color: 'red',
      kind: 'expense',
      parent_id: null,
    })
  })

  it('changes the name and icon of a child and keeps it without a colour', async () => {
    const food = await add('Food')
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Rye', { id, icon: 'croissant', color: 'red', parentId: food }))
    expect(await read(id)).toMatchObject({
      name: 'Rye',
      icon: 'croissant',
      color: null,
      parent_id: food,
    })
  })

  it('lets a category keep its name with another case', async () => {
    const id = await add('Food')
    await saveCategory(draft('FOOD', { id }))
    expect(await read(id)).toMatchObject({ name: 'FOOD' })
  })

  it('refuses a name used in the same place and an empty one', async () => {
    await add('Food')
    const id = await add('Home')
    await expect(saveCategory(draft('food', { id }))).rejects.toThrow(NameTakenError)
    await expect(saveCategory(draft(' ', { id }))).rejects.toThrow('A category needs a name')
  })

  it('compares a child only with its siblings', async () => {
    const food = await add('Food')
    const home = await add('Home')
    await add('Other', { parentId: food })
    const id = await add('Misc', { parentId: home })
    await expect(saveCategory(draft('Other', { id, parentId: home }))).resolves.toBeDefined()
    expect(await read(id)).toMatchObject({ name: 'Other' })
  })

  it('refuses a category that is gone', async () => {
    await expect(saveCategory(draft('Food', { id: 'gone' }))).rejects.toThrow('no longer exists')
  })

  it('refuses an archived category until it is brought back', async () => {
    const id = await add('Old')
    await archive(id)
    await expect(saveCategory(draft('New', { id }))).rejects.toThrow('Bring it back first')
  })
})

const deletedChild = async () => {
  const food = await add('Food')
  const row = await deleteCategory(await add('Bread', { parentId: food }))
  return { food, row }
}

const readAll = (id: string) =>
  tx.getAll<Row & { created_at: string; updated_at: string }>(
    'SELECT * FROM categories WHERE id = ?',
    [id],
  )

describe('merging a category', () => {
  it('removes the first and leaves the kept one as it was, returning the removed row', async () => {
    const food = await add('Food', { color: 'green' })
    const eating = await add('Eating out', { color: 'red' })
    const [keptBefore] = await readAll(food)
    const [removedBefore] = await readAll(eating)

    expect(await mergeCategory(eating, food)).toEqual(removedBefore)
    expect(await readAll(eating)).toEqual([])
    expect(await readAll(food)).toEqual([keptBefore])
  })

  it('merges across levels, either way', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    const snacks = await add('Snacks')
    await expect(mergeCategory(bread, snacks)).resolves.toBeDefined()
    const rye = await add('Rye', { parentId: food })
    await expect(mergeCategory(snacks, rye)).resolves.toBeDefined()
  })

  it('refuses another kind', async () => {
    const food = await add('Food')
    const salary = await add('Salary', { kind: 'income' })
    await expect(mergeCategory(food, salary)).rejects.toThrow('same kind')
    expect(await readAll(food)).toHaveLength(1)
  })

  it('refuses a category into itself', async () => {
    const food = await add('Food')
    await expect(mergeCategory(food, food)).rejects.toThrow('into itself')
  })

  it('refuses an archived category on either side', async () => {
    const old = await add('Old')
    const food = await add('Food')
    await archive(old)
    await expect(mergeCategory(food, old)).rejects.toThrow(/archived/)
    await expect(mergeCategory(old, food)).rejects.toThrow(/archived/)
  })

  it('refuses a category with children, also archived ones, and says to move or merge them first', async () => {
    const food = await add('Food')
    const home = await add('Home')
    const bread = await add('Bread', { parentId: food })
    await expect(mergeCategory(food, home)).rejects.toThrow('Move or merge its children first.')
    await archive(bread)
    await expect(mergeCategory(food, home)).rejects.toThrow('children')
    expect(await readAll(food)).toHaveLength(1)
  })

  it('refuses a category that is gone', async () => {
    const food = await add('Food')
    await expect(mergeCategory('gone', food)).rejects.toThrow('no longer exists')
    await expect(mergeCategory(food, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('deleting a category', () => {
  it('removes it and returns the row', async () => {
    const id = await add('Food', { color: 'green' })
    const [before] = await readAll(id)
    expect(await deleteCategory(id)).toEqual(before)
    expect(await readAll(id)).toEqual([])
  })

  it('refuses a category with children, also archived ones', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    await expect(deleteCategory(food)).rejects.toThrow('Move or delete its children first.')
    await archive(bread)
    await expect(deleteCategory(food)).rejects.toThrow('children')
    expect(await readAll(food)).toHaveLength(1)
  })

  it('deletes a child and an archived category', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    await archive(bread)
    await expect(deleteCategory(bread)).resolves.toBeDefined()
  })

  it('refuses a category that is gone', async () => {
    await expect(deleteCategory('gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a delete or a merge', () => {
  it('puts the same row back with its id, times and colour', async () => {
    const id = await add('Food', { color: 'green', icon: 'apple' })
    await tx.execute("UPDATE categories SET created_at = '2026-01-01', updated_at = '2026-02-02'")
    const [before] = await readAll(id)
    const row = await deleteCategory(id)
    await restoreCategory(row)
    expect(await readAll(id)).toEqual([before])
  })

  it('puts a merged child back under its parent', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    const home = await add('Home')
    const [before] = await readAll(bread)
    const row = await mergeCategory(bread, home)
    await restoreCategory(row)
    expect(await readAll(bread)).toEqual([before])
  })

  it('puts back an archived category', async () => {
    const id = await add('Old')
    await archive(id)
    const [before] = await readAll(id)
    await restoreCategory(await deleteCategory(id))
    expect(await readAll(id)).toEqual([before])
  })

  it('is refused when the name is used again in the same place, in any case', async () => {
    const id = await add('Taxi')
    const row = await deleteCategory(id)
    await add('TAXI')
    await expect(restoreCategory(row)).rejects.toThrow(NameTakenError)
    expect(await readAll(id)).toEqual([])
  })

  it('is refused when an archived category now has the name', async () => {
    const row = await deleteCategory(await add('Taxi'))
    await archive(await add('Taxi'))
    await expect(restoreCategory(row)).rejects.toThrow(NameTakenError)
  })

  it('puts back a name that only another parent uses', async () => {
    const food = await add('Food')
    const home = await add('Home')
    const row = await deleteCategory(await add('Other', { parentId: food }))
    await add('Other', { parentId: home })
    await expect(restoreCategory(row)).resolves.toBeUndefined()
  })

  describe('of a child, is refused when the parent', () => {
    it('is gone', async () => {
      const { food, row } = await deletedChild()
      await deleteCategory(food)
      await expect(restoreCategory(row)).rejects.toThrow('no longer exists')
    })

    it('is archived', async () => {
      const { food, row } = await deletedChild()
      await archive(food)
      await expect(restoreCategory(row)).rejects.toThrow(/archived/)
    })

    it('is no longer top-level', async () => {
      const { food, row } = await deletedChild()
      await tx.execute('UPDATE categories SET parent_id = ? WHERE id = ?', [
        await add('Home'),
        food,
      ])
      await expect(restoreCategory(row)).rejects.toThrow('itself under another')
    })

    it('is of another kind now', async () => {
      const { food, row } = await deletedChild()
      await tx.execute("UPDATE categories SET kind = 'income' WHERE id = ?", [food])
      await expect(restoreCategory(row)).rejects.toThrow('another kind')
    })
  })
})

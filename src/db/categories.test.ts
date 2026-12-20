import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  archiveCategory,
  bringCategoryBack,
  saveCategory,
  unarchiveCategories,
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
    const saved = await saveCategory(draft('Groceries', { id, icon: 'apple', color: 'red' }))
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

const archivedFlags = async (...ids: string[]) => {
  const rows = await Promise.all(ids.map((id) => read(id)))
  return rows.map(({ archived }) => archived)
}

/** Food with the children Bread and Fruit, and Dairy that was archived on its own before. */
const foodGroup = async () => {
  const food = await add('Food')
  const bread = await add('Bread', { parentId: food })
  const fruit = await add('Fruit', { parentId: food })
  const dairy = await add('Dairy', { parentId: food })
  await archive(dairy)
  return { food, bread, fruit, dairy }
}

describe('archiving a category', () => {
  it('archives a group with its active children, and says which rows it changed', async () => {
    const { food, bread, fruit, dairy } = await foodGroup()
    const changed = await archiveCategory(food)
    expect(changed).toHaveLength(3)
    expect(changed).toEqual(expect.arrayContaining([food, bread, fruit]))
    expect(await archivedFlags(food, bread, fruit, dairy)).toEqual([1, 1, 1, 1])
  })

  it('archives a child alone', async () => {
    const { food, bread, fruit } = await foodGroup()
    expect(await archiveCategory(bread)).toEqual([bread])
    expect(await archivedFlags(food, bread, fruit)).toEqual([0, 1, 0])
  })

  it('is undone for exactly the rows it changed, so a child archived earlier stays archived', async () => {
    const { food, bread, fruit, dairy } = await foodGroup()
    const changed = await archiveCategory(food)
    await unarchiveCategories(changed)
    expect(await archivedFlags(food, bread, fruit, dairy)).toEqual([0, 0, 0, 1])
  })

  it('refuses a category that is gone', async () => {
    await expect(archiveCategory('gone')).rejects.toThrow('no longer exists')
  })
})

describe('bringing a category back', () => {
  it('brings back a group with all its children, also one archived earlier on its own', async () => {
    const { food, bread, fruit, dairy } = await foodGroup()
    await archiveCategory(food)
    await bringCategoryBack(food)
    expect(await archivedFlags(food, bread, fruit, dairy)).toEqual([0, 0, 0, 0])
  })

  it('brings back a child whose parent is active', async () => {
    const { bread, dairy } = await foodGroup()
    await bringCategoryBack(dairy)
    expect(await archivedFlags(bread, dairy)).toEqual([0, 0])
  })

  it('refuses a child whose parent is archived, and names the parent', async () => {
    const { food, bread } = await foodGroup()
    await archiveCategory(food)
    await expect(bringCategoryBack(bread)).rejects.toThrow('“Food” is archived')
    expect(await archivedFlags(bread)).toEqual([1])
  })

  it('refuses a category that is gone', async () => {
    await expect(bringCategoryBack('gone')).rejects.toThrow('no longer exists')
  })
})

describe('moving a category', () => {
  it('moves a child to another parent of the same kind', async () => {
    const food = await add('Food', { color: 'green' })
    const home = await add('Home', { color: 'amber' })
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, parentId: home }))
    expect(await read(id)).toMatchObject({ parent_id: home, kind: 'expense', color: null })
  })

  it('moves a child to the top level and gives it the colour it was shown in', async () => {
    const food = await add('Food', { color: 'green' })
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, color: 'green' }))
    expect(await read(id)).toMatchObject({ parent_id: null, kind: 'expense', color: 'green' })
  })

  it('gives a child that becomes top-level the colour picked in the same save', async () => {
    const food = await add('Food', { color: 'green' })
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, color: 'red' }))
    expect(await read(id)).toMatchObject({ parent_id: null, color: 'red' })
  })

  it('keeps the kind of a child that becomes top-level, whatever was passed', async () => {
    const income = await add('Income', { kind: 'income', color: 'teal' })
    const id = await add('Salary', { parentId: income })
    await saveCategory(draft('Salary', { id, kind: 'expense', color: 'teal' }))
    expect(await read(id)).toMatchObject({ parent_id: null, kind: 'income' })
  })

  it('puts a childless top-level category under a parent and drops its colour', async () => {
    const food = await add('Food')
    const id = await add('Bread', { color: 'red' })
    await saveCategory(draft('Bread', { id, parentId: food }))
    expect(await read(id)).toMatchObject({ parent_id: food, kind: 'expense', color: null })
  })

  it('refuses a parent of the other kind', async () => {
    const income = await add('Income', { kind: 'income' })
    const id = await add('Bread')
    await expect(saveCategory(draft('Bread', { id, parentId: income }))).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(id)).toMatchObject({ parent_id: null })
  })

  it('refuses to move a child under a parent of the other kind', async () => {
    const food = await add('Food')
    const income = await add('Income', { kind: 'income' })
    const id = await add('Bread', { parentId: food })
    await expect(saveCategory(draft('Bread', { id, parentId: income }))).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(id)).toMatchObject({ parent_id: food })
  })

  it('refuses a parent that is a child', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    const id = await add('Rye')
    await expect(saveCategory(draft('Rye', { id, parentId: bread }))).rejects.toThrow(
      'under a category that is itself under another',
    )
  })

  it('refuses an archived parent', async () => {
    const food = await add('Food')
    await archive(food)
    const id = await add('Bread')
    await expect(saveCategory(draft('Bread', { id, parentId: food }))).rejects.toThrow(/archived/)
  })

  it('refuses the category itself as its parent', async () => {
    const id = await add('Food')
    await expect(saveCategory(draft('Food', { id, parentId: id }))).rejects.toThrow(
      'cannot be its own parent',
    )
  })

  it('refuses any parent for a category with children, archived ones included', async () => {
    const food = await add('Food')
    const home = await add('Home')
    const bread = await add('Bread', { parentId: food })
    await archive(bread)
    await expect(saveCategory(draft('Food', { id: food, parentId: home }))).rejects.toThrow(
      'has categories under it',
    )
    expect(await read(food)).toMatchObject({ parent_id: null })
  })

  it('refuses a name used in the new place', async () => {
    const food = await add('Food')
    const home = await add('Home')
    await add('Other', { parentId: home })
    const id = await add('other', { parentId: food })
    await expect(saveCategory(draft('other', { id, parentId: home }))).rejects.toThrow(
      NameTakenError,
    )
  })

  it('refuses a name used at the top level when moving there', async () => {
    const food = await add('Food')
    await add('Bread')
    const id = await add('bread', { parentId: food })
    await expect(saveCategory(draft('bread', { id }))).rejects.toThrow(NameTakenError)
  })

  it('refuses a name used by an archived category in the new place, and says so', async () => {
    const food = await add('Food')
    const home = await add('Home')
    const old = await add('Bread', { parentId: home })
    await archive(old)
    const id = await add('Bread', { parentId: food })
    await expect(saveCategory(draft('Bread', { id, parentId: home }))).rejects.toThrow(/archived/)
  })
})

describe('changing the kind of a category', () => {
  it('changes the kind of a top-level category and of all its children, archived ones too', async () => {
    const food = await add('Food', { color: 'green' })
    const bread = await add('Bread', { parentId: food })
    const old = await add('Old', { parentId: food })
    await archive(old)
    const other = await add('Other')

    const saved = await saveCategory(draft('Food', { id: food, kind: 'income', color: 'green' }))
    expect(saved).toEqual({ id: food, kind: 'income' })
    expect(await read(food)).toMatchObject({ kind: 'income' })
    expect(await read(bread)).toMatchObject({ kind: 'income', parent_id: food })
    expect(await read(old)).toMatchObject({ kind: 'income', archived: 1 })
    expect(await read(other)).toMatchObject({ kind: 'expense' })
  })

  it('refuses a new kind when another top-level category of it has the name', async () => {
    await add('Gifts', { kind: 'income' })
    const id = await add('Gifts')
    await expect(saveCategory(draft('Gifts', { id, kind: 'income' }))).rejects.toThrow(
      NameTakenError,
    )
  })

  it('does not change the kind of a child that stays a child', async () => {
    const food = await add('Food')
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, parentId: food, kind: 'income' }))
    expect(await read(id)).toMatchObject({ kind: 'expense' })
  })
})

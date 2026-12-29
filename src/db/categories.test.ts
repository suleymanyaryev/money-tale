import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  archiveCategory,
  bringCategoryBack,
  categoriesQuery,
  deleteCategory,
  mergeCategory,
  restoreCategory,
  saveCategory,
  unarchiveCategories,
  type CategoryDraft,
  categoryUsesQuery,
} from './categories'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { runMigrations } from './migrations'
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

describe('reading categories', () => {
  it('gives the parent of each as parentId', async () => {
    const food = await add('Food')
    const bread = await add('Bread', { parentId: food })
    const { sql, parameters } = categoriesQuery.compile()

    const rows = await tx.getAll<{ id: string; parentId: string | null }>(sql, [...parameters])

    expect(rows.map(({ id, parentId }) => ({ id, parentId }))).toEqual(
      expect.arrayContaining([
        { id: food, parentId: null },
        { id: bread, parentId: food },
      ]),
    )
  })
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
    const salary = await add('Earnings', { kind: 'income', color: 'teal' })
    const saved = await saveCategory(draft('Bonus', { parentId: salary, kind: 'expense' }))
    expect(saved.kind).toBe('income')
    expect(await read(saved.id)).toMatchObject({
      kind: 'income',
      parent_id: salary,
      color: null,
    })
  })

  it('refuses a parent that does not exist, and says it is the parent', async () => {
    await expect(saveCategory(draft('Bread', { parentId: 'gone' }))).rejects.toThrow(
      'The parent no longer exists',
    )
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

  it('is not undone for a child whose parent has been archived since', async () => {
    const { food, bread } = await foodGroup()
    const changed = await archiveCategory(bread)
    await archive(food)
    await expect(unarchiveCategories(changed)).rejects.toThrow('“Food” is archived')
    expect(await archivedFlags(bread)).toEqual([1])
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

  it('moves a child to the top level and gives it the colour its old parent had', async () => {
    const food = await add('Food', { color: 'green' })
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, color: null }))
    expect(await read(id)).toMatchObject({ parent_id: null, kind: 'expense', color: 'green' })
  })

  it('gives a child that becomes top-level the colour picked in the same save', async () => {
    const food = await add('Food', { color: 'green' })
    const id = await add('Bread', { parentId: food })
    await saveCategory(draft('Bread', { id, color: 'red' }))
    expect(await read(id)).toMatchObject({ parent_id: null, color: 'red' })
  })

  it('keeps the kind of a child that becomes top-level, whatever was passed', async () => {
    const income = await add('Earnings', { kind: 'income', color: 'teal' })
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
    const income = await add('Earnings', { kind: 'income' })
    const id = await add('Bread')
    await expect(saveCategory(draft('Bread', { id, parentId: income }))).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(id)).toMatchObject({ parent_id: null })
  })

  it('refuses to move a child under a parent of the other kind', async () => {
    const food = await add('Food')
    const income = await add('Earnings', { kind: 'income' })
    const id = await add('Bread', { parentId: food })
    await expect(saveCategory(draft('Bread', { id, parentId: income }))).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(id)).toMatchObject({ parent_id: food })
  })

  it('refuses a parent that is gone, and says it is the parent', async () => {
    const id = await add('Bread')
    await expect(saveCategory(draft('Bread', { id, parentId: 'gone' }))).rejects.toThrow(
      'The parent no longer exists',
    )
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

describe('changing the kind of a category with transactions', () => {
  it('is refused when the category has transactions', async () => {
    await addWallet()
    const food = await add('Food', { color: 'green' })
    await addTransaction(food)
    const failure = saveCategory(draft('Food', { id: food, kind: 'income', color: 'green' }))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('has transactions')
    expect(await read(food)).toMatchObject({ kind: 'expense' })
  })

  it('is refused when a child has transactions', async () => {
    await addWallet()
    const food = await add('Food', { color: 'green' })
    const bread = await add('Bread', { parentId: food })
    await addTransaction(bread)
    await expect(
      saveCategory(draft('Food', { id: food, kind: 'income', color: 'green' })),
    ).rejects.toThrow('has transactions')
    expect(await read(bread)).toMatchObject({ kind: 'expense' })
  })

  it('still saves the name and icon of a category that keeps its kind', async () => {
    await addWallet()
    const food = await add('Food', { color: 'green' })
    await addTransaction(food)
    await saveCategory(draft('Eating', { id: food, color: 'green' }))
    expect(await read(food)).toMatchObject({ name: 'Eating' })
  })

  it('is allowed while only another category has transactions', async () => {
    await addWallet()
    const food = await add('Food', { color: 'green' })
    await addTransaction(await add('Other'))
    await saveCategory(draft('Food', { id: food, kind: 'income', color: 'green' }))
    expect(await read(food)).toMatchObject({ kind: 'income' })
  })
})

describe('archiving a category with transactions', () => {
  it('is allowed, and the transactions keep it', async () => {
    await addWallet()
    const food = await add('Food')
    await addTransaction(food)
    await archiveCategory(food)
    expect(await read(food)).toMatchObject({ archived: 1 })
    const [stored] = await categoryOfTransactions()
    expect(stored?.category_id).toBe(food)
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

const deletedChild = async () => {
  const food = await add('Food')
  const row = await deleteCategory(await add('Bread', { parentId: food }))
  return { food, row }
}

const addTransaction = (categoryId: string) => {
  const id = crypto.randomUUID()
  return tx
    .execute(
      "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, '2026-12-18', 'w', -100, 1, ?, NULL, '', 0, 'now', 'now')",
      [id, categoryId],
    )
    .then(() => id)
}

const addWallet = () =>
  tx.execute(
    "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'TMT', 0, 0, 0, 'now', 'now')",
  )

const categoryOfTransactions = () =>
  tx.getAll<{ id: string; category_id: string }>(
    'SELECT id, category_id FROM transactions ORDER BY id',
  )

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

    const { row } = await mergeCategory(eating, food)
    expect(row).toEqual(removedBefore)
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

describe('merging a category with transactions', () => {
  it('moves every transaction to the kept one and returns their ids', async () => {
    await addWallet()
    const food = await add('Food')
    const eating = await add('Eating out')
    const a = await addTransaction(eating)
    const b = await addTransaction(eating)
    await addTransaction(food)
    const { move } = await mergeCategory(eating, food)
    expect(move.transactionIds).toHaveLength(2)
    expect(move.transactionIds).toEqual(expect.arrayContaining([a, b]))
    const stored = await categoryOfTransactions()
    expect(stored.every((row) => row.category_id === food)).toBe(true)
  })

  it('returns no ids when nothing was in the category', async () => {
    const food = await add('Food')
    const eating = await add('Eating out')
    const { move } = await mergeCategory(eating, food)
    expect(move.transactionIds).toEqual([])
  })

  it('undoes by moving exactly the same transactions back, not the kept ones own', async () => {
    await addWallet()
    const food = await add('Food')
    const eating = await add('Eating out')
    const moved = await addTransaction(eating)
    const own = await addTransaction(food)
    const { row, move } = await mergeCategory(eating, food)
    // Entered after the merge, so it belongs to the kept category.
    const later = await addTransaction(food)

    await restoreCategory(row, move)
    const stored = await categoryOfTransactions()
    const categories = Object.fromEntries(stored.map((r) => [r.id, r.category_id]))
    expect(categories).toEqual({ [moved]: eating, [own]: food, [later]: food })
  })

  it('leaves a transaction that was given a third category since', async () => {
    await addWallet()
    const food = await add('Food')
    const home = await add('Home')
    const eating = await add('Eating out')
    const moved = await addTransaction(eating)
    const changed = await addTransaction(eating)
    const { row, move } = await mergeCategory(eating, food)
    await tx.execute('UPDATE transactions SET category_id = ? WHERE id = ?', [home, changed])

    await restoreCategory(row, move)
    const stored = await categoryOfTransactions()
    const categories = Object.fromEntries(stored.map((r) => [r.id, r.category_id]))
    expect(categories).toEqual({ [moved]: eating, [changed]: home })
  })

  it('does not move transactions back when the undo is refused', async () => {
    await addWallet()
    const food = await add('Food')
    const eating = await add('Eating out')
    const moved = await addTransaction(eating)
    const { row, move } = await mergeCategory(eating, food)
    await add('Eating out')
    await expect(restoreCategory(row, move)).rejects.toThrow(NameTakenError)
    const [stored] = await categoryOfTransactions()
    expect(stored).toEqual({ id: moved, category_id: food })
  })
})

describe('deleting a category', () => {
  it('refuses a category with transactions', async () => {
    await addWallet()
    const id = await add('Food')
    await addTransaction(id)
    await expect(deleteCategory(id)).rejects.toThrow('has transactions')
    expect(await readAll(id)).toHaveLength(1)
  })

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
    const { row, move } = await mergeCategory(bread, home)
    await restoreCategory(row, move)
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
      await expect(restoreCategory(row)).rejects.toThrow('The parent no longer exists')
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

const builtIn = () =>
  tx.getAll("SELECT * FROM categories WHERE id IN ('transfer', 'commission', 'debt', 'correction')")

describe('the built-in categories', () => {
  beforeEach(() => runMigrations(tx))

  it.each(['transfer', 'commission', 'debt', 'correction'])(
    'refuse every change of %s',
    async (id) => {
      const before = await builtIn()
      const pets = await add('Pets')
      const bonus = await add('Bonus', { kind: 'income' })
      const refused = [
        () => saveCategory(draft('Renamed', { id })),
        () => saveCategory(draft('Moved', { id, parentId: pets })),
        () => saveCategory(draft('Turned', { id, kind: 'income' })),
        () => saveCategory(draft('Child', { parentId: id })),
        () => saveCategory(draft('Pets', { id: pets, parentId: id })),
        () => mergeCategory(id, pets),
        () => mergeCategory(pets, id),
        () => mergeCategory(bonus, id),
        () => archiveCategory(id),
        () => deleteCategory(id),
      ]
      for (const change of refused) {
        const attempt = change()
        await expect(attempt).rejects.toThrow(IntegrityError)
        await expect(attempt).rejects.toThrow(/is built in/)
      }
      expect(await builtIn()).toEqual(before)
      expect(await read(pets)).toMatchObject({ name: 'Pets', parent_id: null })
    },
  )

  it.each(['Transfer', 'transfer', ' COMMISSION ', 'Debt', 'debt', 'CORRECTION'])(
    'keep the name %j from a category of the user, wherever it is',
    async (name) => {
      const pets = await add('Pets')
      const refused = [
        saveCategory(draft(name)),
        saveCategory(draft(name, { kind: 'income' })),
        saveCategory(draft(name, { parentId: pets })),
        saveCategory(draft(name, { id: pets })),
      ]
      for (const attempt of refused) {
        await expect(attempt).rejects.toThrow(NameTakenError)
        await expect(attempt).rejects.toThrow('A built-in category has this name. Use another.')
      }
    },
  )

  // A typed line tells categories of one name apart by a path, such as /Food/Other.
  it('keep / out of the name of a new category and of a renamed one', async () => {
    const pets = await add('Pets')
    for (const attempt of [
      saveCategory(draft('Rent/Utilities')),
      saveCategory(draft('Rent/Utilities', { parentId: pets })),
      saveCategory(draft('Rent/Utilities', { id: pets })),
    ]) {
      await expect(attempt).rejects.toThrow('A category name cannot have / in it.')
    }
  })

  // A top-level category of a shared name is typed by its kind, as /income/Other.
  it.each(['expense', 'Income', ' INCOME '])(
    'keep the name %j of a kind from a new category and from a renamed one',
    async (name) => {
      const pets = await add('Pets')
      for (const attempt of [
        saveCategory(draft(name)),
        saveCategory(draft(name, { kind: 'income' })),
        saveCategory(draft(name, { parentId: pets })),
        saveCategory(draft(name, { id: pets })),
      ]) {
        await expect(attempt).rejects.toThrow(
          'A category cannot be named Expense or Income. Use another.',
        )
      }
    },
  )

  it('allow a name that only holds the word of a kind', async () => {
    await expect(saveCategory(draft('Net income', { kind: 'income' }))).resolves.not.toThrow()
    await expect(saveCategory(draft('Expense claims', { kind: 'income' }))).resolves.not.toThrow()
  })

  it.each(['Commission', 'Debt', 'Correction'])(
    'leave a category that was named %s before them as it was, and free to change',
    async (name) => {
      const pets = await add('Pets')
      await tx.execute('UPDATE categories SET name = ? WHERE id = ?', [name, pets])

      await saveCategory(draft(name, { id: pets, icon: 'heart' }))
      expect(await read(pets)).toMatchObject({ name, icon: 'heart' })

      await restoreCategory(await deleteCategory(pets))
      expect(await read(pets)).toMatchObject({ name })
    },
  )
})

const usesOf = (id: string) => {
  const { sql, parameters } = categoryUsesQuery(id).compile()
  return tx.getAll(sql, [...parameters])
}

describe('the uses of one category', () => {
  it('tells its transactions from those of other categories', async () => {
    await addWallet()
    const food = await add('Food')
    const home = await add('Home')
    await addTransaction(food)

    expect(await usesOf(home)).toEqual([{ hasTransactions: 0 }])
    expect(await usesOf(food)).toEqual([{ hasTransactions: 1 }])
  })
})

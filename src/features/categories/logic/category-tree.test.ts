import { describe, expect, it } from 'vitest'
import { categoryTree, whyNotDelete, type CategoryRow } from './category-tree'

let next = 0
const top = (name: string, color: CategoryRow['color'], extra: Partial<CategoryRow> = {}) =>
  ({
    id: name,
    name,
    kind: 'expense',
    parentId: null,
    icon: 'tag',
    color,
    archived: 0,
    ...extra,
  }) satisfies CategoryRow
const child = (name: string, parent: string, extra: Partial<CategoryRow> = {}) =>
  top(name, null, { id: `${parent}/${name}${next++}`, parentId: parent, ...extra })

const names = (rows: { name: string }[]) => rows.map(({ name }) => name)

describe('categoryTree', () => {
  it('puts each parent before its children, and sorts both by name', () => {
    const rows = [
      child('Taxi', 'Transport'),
      top('Transport', 'indigo'),
      child('Bread', 'Food'),
      top('Food', 'green'),
      child('Apples', 'Food'),
      child('Tickets', 'Transport'),
    ]
    expect(names(categoryTree(rows, 'expense').shown)).toEqual([
      'Food',
      'Apples',
      'Bread',
      'Transport',
      'Taxi',
      'Tickets',
    ])
  })

  it('sorts without regard to case', () => {
    const rows = [
      top('bills', 'blue'),
      top('Food', 'green'),
      top('Atm', 'red'),
      top('home', 'amber'),
    ]
    expect(names(categoryTree(rows, 'expense').shown)).toEqual(['Atm', 'bills', 'Food', 'home'])
  })

  it('sorts Russian names, also in a different case', () => {
    const rows = [
      top('такси', 'blue'),
      top('Яблоко', 'red'),
      top('Еда', 'green'),
      top('Арбуз', 'pink'),
    ]
    expect(names(categoryTree(rows, 'expense').shown)).toEqual(['Арбуз', 'Еда', 'такси', 'Яблоко'])
  })

  it('sorts Turkmen names by the Turkmen alphabet', () => {
    // In Turkmen Ç follows C's place before D, and Ä follows E.
    const rows = [
      top('Ýag', 'blue'),
      top('Dükan', 'red'),
      top('Ähli', 'green'),
      top('Çörek', 'pink'),
      top('Zeytun', 'amber'),
    ]
    expect(names(categoryTree(rows, 'expense').shown)).toEqual([
      'Çörek',
      'Dükan',
      'Ähli',
      'Ýag',
      'Zeytun',
    ])
  })

  it('shows a child in the colour of its parent', () => {
    const rows = [top('Food', 'green'), child('Bread', 'Food')]
    expect(categoryTree(rows, 'expense').shown.map(({ color }) => color)).toEqual([
      'green',
      'green',
    ])
  })

  it('keeps only the categories of the kind', () => {
    const rows = [
      top('Food', 'green'),
      top('Income', 'teal', { kind: 'income' }),
      child('Salary', 'Income', { kind: 'income' }),
    ]
    expect(names(categoryTree(rows, 'income').shown)).toEqual(['Income', 'Salary'])
    expect(names(categoryTree(rows, 'expense').shown)).toEqual(['Food'])
  })

  it('moves archived categories to their own list, a child after its parent', () => {
    const rows = [
      top('Home', 'amber'),
      top('Food', 'green', { archived: 1 }),
      child('Bread', 'Food', { archived: 1 }),
      child('Repairs', 'Home', { archived: 1 }),
    ]
    const { shown, archived } = categoryTree(rows, 'expense')
    expect(names(shown)).toEqual(['Home'])
    expect(names(archived)).toEqual(['Food', 'Bread', 'Repairs'])
    expect(archived.map(({ color }) => color)).toEqual(['green', 'green', 'amber'])
  })

  it('is empty when the kind has no categories', () => {
    expect(categoryTree([], 'income')).toEqual({ shown: [], archived: [] })
  })
})

describe('why a category cannot be deleted', () => {
  const food = top('Food', 'green')
  const bread = child('Bread', 'Food')
  const why = (category: CategoryRow, hasTransactions: number) =>
    whyNotDelete(category, [food, bread], { hasTransactions })

  it('names the categories under it first, also archived ones, then its transactions', () => {
    expect(why(food, 1)).toBe('Cannot be deleted while it has categories under it.')
    expect(whyNotDelete(food, [food, { ...bread, archived: 1 }], { hasTransactions: 0 })).toBe(
      'Cannot be deleted while it has categories under it.',
    )
    expect(why(bread, 1)).toBe(
      'Cannot be deleted while it has transactions. Merge it into another category.',
    )
  })

  it('gives no reason for a category that nothing uses, also one under another', () => {
    expect(why(bread, 0)).toBeUndefined()
    expect(whyNotDelete(food, [food], { hasTransactions: 0 })).toBeUndefined()
  })
})

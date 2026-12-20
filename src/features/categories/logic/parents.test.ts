import { describe, expect, it } from 'vitest'
import { newCategoryParent, parentChoices } from './parents'
import type { CategoryRow } from './category-tree'

const row = (id: string, name: string, extra: Partial<CategoryRow> = {}): CategoryRow => ({
  id,
  name,
  kind: 'expense',
  parent_id: null,
  icon: 'tag',
  color: 'green',
  archived: 0,
  ...extra,
})

const rows = [
  row('home', 'Home'),
  row('food', 'Food'),
  row('bread', 'Bread', { parent_id: 'food', color: null }),
  row('old', 'Old', { archived: 1 }),
  row('income', 'Income', { kind: 'income' }),
  row('bonus', 'Bonus', { kind: 'income', parent_id: 'income', color: null }),
]

describe('the parents offered', () => {
  it('are the active top-level categories of each kind, sorted by name, for a new category', () => {
    expect(parentChoices(rows)).toEqual([
      {
        kind: 'expense',
        parents: [expect.objectContaining({ id: 'food' }), expect.objectContaining({ id: 'home' })],
      },
      { kind: 'income', parents: [expect.objectContaining({ id: 'income' })] },
    ])
  })

  it('are of one kind only, without the category itself, when asked', () => {
    const [group, ...others] = parentChoices(rows, { kind: 'expense', exceptId: 'food' })
    expect(others).toEqual([])
    expect(group?.parents.map(({ id }) => id)).toEqual(['home'])
  })

  it('leave out a kind that has none', () => {
    expect(parentChoices([row('bread', 'Bread', { parent_id: 'food', color: null })])).toEqual([])
  })
})

describe('where a new category starts', () => {
  it('stays in the group of the new form that is already open', () => {
    expect(newCategoryParent(rows, 'new', 'food')).toBe('food')
    expect(newCategoryParent(rows, 'new', undefined)).toBeUndefined()
  })

  it('is in the chosen category when that is a top-level one', () => {
    expect(newCategoryParent(rows, 'food', undefined)).toBe('food')
  })

  it('is in the parent of the chosen category when that is a child', () => {
    expect(newCategoryParent(rows, 'bread', undefined)).toBe('food')
  })

  it.each([undefined, 'new', 'gone'])('is the top level when %s is chosen', (chosen) => {
    expect(newCategoryParent(rows, chosen, undefined)).toBeUndefined()
  })

  it('is the top level when the chosen category is archived', () => {
    expect(newCategoryParent(rows, 'old', undefined)).toBeUndefined()
  })
})

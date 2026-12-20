import { describe, expect, it } from 'vitest'
import type { CategoryRow } from './category-tree'
import { mergeChoices } from './merge-choices'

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
  row('apples', 'Apples', { parent_id: 'food', color: null }),
  row('old', 'Old', { archived: 1 }),
  row('income', 'Income', { kind: 'income' }),
  row('salary', 'Salary', { kind: 'income', parent_id: 'income', color: null }),
]

describe('the categories offered to merge into', () => {
  it('are the active ones of the same kind on both levels, in the order of the list, named with their parent', () => {
    expect(mergeChoices(rows, 'bread')).toEqual([
      { id: 'food', label: 'Food' },
      { id: 'apples', label: 'Food / Apples' },
      { id: 'home', label: 'Home' },
    ])
  })

  it('leave out the other kind, archived categories and the category itself', () => {
    const ids = mergeChoices(rows, 'food').map(({ id }) => id)
    expect(ids).toEqual(['apples', 'bread', 'home'])
    expect(mergeChoices(rows, 'salary')).toEqual([{ id: 'income', label: 'Income' }])
  })
})

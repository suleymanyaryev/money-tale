import { describe, expect, it } from 'vitest'
import {
  itemTree,
  mergeChoices,
  newItemParent,
  parentChoices,
  shownItem,
  whyNotDelete,
  type ItemRow,
} from './item-tree'

const item = (id: string, name: string, parentId: string | null = null): ItemRow => ({
  id,
  name,
  parentId,
})

const rows = [
  item('potato', 'potato'),
  item('labneh', 'Labneh cheese', 'cheese'),
  item('cheese', 'Cheese'),
  item('feta', 'feta', 'cheese'),
  item('apple', 'Apple'),
]

describe('the item tree', () => {
  it('lists parents sorted by name without regard to case, each followed by its children', () => {
    expect(itemTree(rows).map(({ name }) => name)).toEqual([
      'Apple',
      'Cheese',
      'feta',
      'Labneh cheese',
      'potato',
    ])
  })

  it('sorts Turkmen and Russian names in their alphabet', () => {
    const names = ['Zeytun', 'Çörek', 'Çay', 'Яблоко', 'Dolma'].map((name) => item(name, name))
    expect(itemTree(names).map(({ name }) => name)).toEqual([
      'Çay',
      'Çörek',
      'Dolma',
      'Zeytun',
      'Яблоко',
    ])
  })
})

describe('the choices for a parent', () => {
  it('are the top-level items, sorted, without the item itself', () => {
    expect(parentChoices(rows, 'apple').map(({ name }) => name)).toEqual(['Cheese', 'potato'])
  })

  it('are every top-level item for a new item', () => {
    expect(parentChoices(rows).map(({ name }) => name)).toEqual(['Apple', 'Cheese', 'potato'])
  })
})

describe('the parent a new item starts with', () => {
  it.each([
    ['the parent of a chosen child', 'labneh', 'cheese'],
    ['a chosen item that has children', 'cheese', 'cheese'],
    ['none for a chosen top-level item with no children', 'potato', undefined],
    ['none while nothing is chosen', undefined, undefined],
    ['none for an item that is gone', 'gone', undefined],
  ])('is %s', (_, chosenId, parent) => {
    // The parent of an earlier new form no longer counts.
    expect(newItemParent(rows, shownItem(rows, chosenId, undefined), 'apple')).toBe(parent)
  })

  it.each(['cheese', undefined])('stays %s while the new form is open', (openParent) => {
    expect(newItemParent(rows, 'new', openParent)).toBe(openParent)
  })
})

describe('what the pane shows', () => {
  it('is the chosen item, also one just added once the list has it', () => {
    expect(shownItem(rows, 'apple', undefined)).toEqual(item('apple', 'Apple'))
    expect(shownItem(rows, 'apple', 'apple')).toEqual(item('apple', 'Apple'))
  })

  it('is the form of a new item, also until the list has the one just added', () => {
    expect(shownItem(rows, 'new', undefined)).toBe('new')
    expect(shownItem(rows, 'cola', 'cola')).toBe('new')
  })

  it('is nothing while none is chosen, and for an item deleted in another tab', () => {
    expect(shownItem(rows, undefined, undefined)).toBeUndefined()
    expect(shownItem(rows, 'gone', undefined)).toBeUndefined()
  })
})

describe('the choices for a merge', () => {
  it('are every other item in tree order, a child named after its parent', () => {
    expect(mergeChoices(rows, 'potato')).toEqual([
      { id: 'apple', label: 'Apple' },
      { id: 'cheese', label: 'Cheese' },
      { id: 'feta', label: 'Cheese / feta' },
      { id: 'labneh', label: 'Cheese / Labneh cheese' },
    ])
  })
})

const why = (id: string, hasTransactions: number, hasProducts: number) =>
  whyNotDelete(item(id, id), rows, { hasTransactions, hasProducts })

describe('why an item cannot be deleted', () => {
  it('names the items under it first, then its transactions, then its products', () => {
    expect(why('cheese', 1, 1)).toBe('Cannot be deleted while it has items under it.')
    expect(why('apple', 1, 1)).toBe(
      'Cannot be deleted while it has transactions. Merge it into another item.',
    )
    expect(why('apple', 0, 1)).toBe(
      'Cannot be deleted while it has products. Move or merge them first.',
    )
  })

  it('gives no reason for an item that nothing uses, also one under another', () => {
    expect(why('apple', 0, 0)).toBeUndefined()
    expect(why('feta', 0, 0)).toBeUndefined()
  })
})

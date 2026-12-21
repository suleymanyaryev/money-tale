import { describe, expect, it } from 'vitest'
import { itemTree, mergeChoices, parentChoices, type ItemRow } from './item-tree'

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

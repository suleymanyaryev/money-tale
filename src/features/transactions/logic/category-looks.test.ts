import { describe, expect, it } from 'vitest'
import { categoryLooks } from './category-looks'

describe('category looks', () => {
  it('gives a top-level category its own colour and a child its parent’s', () => {
    const looks = categoryLooks([
      { id: 'a', name: 'Transport', parent_id: null, icon: 'car', color: 'blue' },
      { id: 'b', name: 'Taxi', parent_id: 'a', icon: 'bus', color: null },
    ])

    expect(looks.get('a')).toEqual({ name: 'Transport', icon: 'car', color: 'blue' })
    expect(looks.get('b')).toEqual({ name: 'Taxi', icon: 'bus', color: 'blue' })
    expect(looks.get('missing')).toBeUndefined()
  })

  it('names the parent of a child whose name others share', () => {
    const looks = categoryLooks([
      { id: 'food', name: 'Food', parent_id: null, icon: 'car', color: 'green' },
      {
        id: 'top',
        name: 'Other',
        parent_id: null,
        icon: 'car',
        color: 'blue',
        path: 'expense/Other',
      },
      {
        id: 'child',
        name: 'Other',
        parent_id: 'food',
        icon: 'bus',
        color: null,
        path: 'Food/Other',
      },
    ])

    expect(looks.get('child')).toEqual({
      name: 'Other',
      parent: 'Food',
      icon: 'bus',
      color: 'green',
    })
    expect(looks.get('top')).toEqual({ name: 'Other', icon: 'car', color: 'blue' })
    expect(looks.get('food')).toEqual({ name: 'Food', icon: 'car', color: 'green' })
  })
})

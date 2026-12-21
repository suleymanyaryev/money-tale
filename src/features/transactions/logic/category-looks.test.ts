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
})

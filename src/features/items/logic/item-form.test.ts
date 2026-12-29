import { describe, expect, it } from 'vitest'
import { checkItemForm } from './item-form'

describe('checking the item form', () => {
  it('trims the name and turns no parent into null', () => {
    expect(checkItemForm({ name: '  Potato ', parentId: '' })).toEqual({
      ok: true,
      draft: { name: 'Potato', parentId: null },
    })
  })

  it('keeps a parent', () => {
    expect(checkItemForm({ name: 'Labneh', parentId: 'cheese' })).toEqual({
      ok: true,
      draft: { name: 'Labneh', parentId: 'cheese' },
    })
  })

  it.each(['', ' '.repeat(3)])('asks for a name when it is %j', (name) => {
    expect(checkItemForm({ name, parentId: '' })).toEqual({
      ok: false,
      errors: { name: 'Type a name.' },
    })
  })

  it('refuses _ in a name', () => {
    expect(checkItemForm({ name: 'white_bread', parentId: '' })).toEqual({
      ok: false,
      errors: { name: 'An item name cannot have _ in it. Use a space.' },
    })
  })
})

import { describe, expect, it } from 'vitest'
import { checkCategoryForm, type CategoryValues } from './category-form'

const values = (extra: Partial<CategoryValues> = {}): CategoryValues => ({
  name: 'Pets',
  parentId: '',
  kind: 'expense',
  icon: 'tag',
  color: 'slate',
  ...extra,
})

describe('the category form check', () => {
  it('accepts a name, trims it and turns no parent into null', () => {
    expect(checkCategoryForm(values({ name: '  Pets ' }))).toEqual({
      ok: true,
      draft: { name: 'Pets', parentId: null, kind: 'expense', icon: 'tag', color: 'slate' },
    })
  })

  it('keeps the parent that was chosen', () => {
    const result = checkCategoryForm(values({ parentId: 'food' }))
    expect(result).toMatchObject({ ok: true, draft: { parentId: 'food' } })
  })

  it.each(['', ' ', '\t\n'])(
    'refuses the empty name %j, with the reason for the name field',
    (name) => {
      expect(checkCategoryForm(values({ name }))).toEqual({
        ok: false,
        errors: { name: 'Type a name.' },
      })
    },
  )
})

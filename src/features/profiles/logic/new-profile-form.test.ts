import { describe, expect, it } from 'vitest'
import { checkNewProfileForm } from './new-profile-form'

describe('checkNewProfileForm', () => {
  it('takes the name without its outer spaces', () => {
    expect(checkNewProfileForm({ name: '  Real money ' }, ['Main'])).toEqual({
      ok: true,
      draft: { name: 'Real money' },
    })
  })

  it.each(['', ' '.repeat(3)])('refuses the name "%s"', (name) => {
    expect(checkNewProfileForm({ name }, [])).toEqual({
      ok: false,
      errors: { name: 'Give the profile a name' },
    })
  })

  it.each(['Main', 'main', 'MAIN', 'main ', '  Main'])(
    'refuses "%s" while another profile is named "Main"',
    (name) => {
      expect(checkNewProfileForm({ name }, ['Real', 'Main'])).toEqual({
        ok: false,
        errors: { name: 'There is already a profile with this name' },
      })
    },
  )

  it('takes a name that only holds another one', () => {
    expect(checkNewProfileForm({ name: 'Main 2' }, ['Main'])).toEqual({
      ok: true,
      draft: { name: 'Main 2' },
    })
  })
})

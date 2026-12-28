import { describe, expect, it } from 'vitest'
import { checkNewProfileForm } from './new-profile-form'

const named = (name: string) => ({ name, noPassword: true, password: '', again: '' })
const protectedBy = (password: string, again = password) => ({
  name: 'Real',
  noPassword: false,
  password,
  again,
})

describe('checkNewProfileForm', () => {
  it('takes the name without its outer spaces', () => {
    expect(checkNewProfileForm(named('  Real money '), ['Main'])).toEqual({
      ok: true,
      draft: { name: 'Real money' },
    })
  })

  it.each(['', ' '.repeat(3)])('refuses the name "%s"', (name) => {
    expect(checkNewProfileForm(named(name), [])).toEqual({
      ok: false,
      errors: { name: 'Give the profile a name' },
    })
  })

  it.each(['Main', 'main', 'MAIN', 'main ', '  Main'])(
    'refuses "%s" while another profile is named "Main"',
    (name) => {
      expect(checkNewProfileForm(named(name), ['Real', 'Main'])).toEqual({
        ok: false,
        errors: { name: 'There is already a profile with this name' },
      })
    },
  )

  it('takes a name that only holds another one', () => {
    expect(checkNewProfileForm(named('Main 2'), ['Main'])).toEqual({
      ok: true,
      draft: { name: 'Main 2' },
    })
  })
})

describe('checkNewProfileForm with a password', () => {
  it.each(['a', ' ', ' open sesame '])('takes "%s" as it is typed', (password) => {
    expect(checkNewProfileForm(protectedBy(password), [])).toEqual({
      ok: true,
      draft: { name: 'Real', password },
    })
  })

  it('leaves out what was typed before the box was ticked', () => {
    expect(checkNewProfileForm({ ...protectedBy('a', 'b'), noPassword: true }, [])).toEqual({
      ok: true,
      draft: { name: 'Real' },
    })
  })

  it.each(['', 'a'])('asks for a password while the first field is empty', (again) => {
    expect(checkNewProfileForm(protectedBy('', again), [])).toEqual({
      ok: false,
      errors: { password: 'Type a password, or tick “No password”' },
    })
  })

  it.each(['', 'A', 'a '])('refuses "a" typed again as "%s"', (again) => {
    expect(checkNewProfileForm(protectedBy('a', again), [])).toEqual({
      ok: false,
      errors: { again: 'The passwords differ' },
    })
  })

  it('takes a letter typed as one character the first time and as two the second', () => {
    const asTwo = 'ň'.normalize('NFD')

    expect(checkNewProfileForm(protectedBy('ň', asTwo), [])).toMatchObject({ ok: true })
  })

  it('says what is wrong with the name and the password at once', () => {
    expect(checkNewProfileForm({ ...protectedBy(''), name: '' }, [])).toEqual({
      ok: false,
      errors: {
        name: 'Give the profile a name',
        password: 'Type a password, or tick “No password”',
      },
    })
  })
})

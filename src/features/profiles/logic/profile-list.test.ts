import { describe, expect, it } from 'vitest'
import { checkNewProfileForm } from './new-profile-form'
import { addProfile, listToStart, markOpened, otherNames, renameProfile } from './profile-list'

const main = { id: 'main', name: 'Main', file: 'money-tale.db' }

describe('listToStart', () => {
  it('writes "Main" for the data entered before profiles existed, in the file that holds it', () => {
    expect(listToStart(undefined, true)).toEqual({ profiles: [main] })
  })

  it('writes nothing with no list and no earlier data', () => {
    expect(listToStart(undefined, false)).toBeUndefined()
  })

  it('leaves an empty list empty, so that a deleted "Main" does not come back', () => {
    expect(listToStart({ profiles: [] }, true)).toEqual({ profiles: [] })
  })
})

describe('addProfile', () => {
  it('starts a list with a profile whose file is named after its id', () => {
    expect(addProfile(undefined, 'abc', 'Real')).toEqual({
      profiles: [{ id: 'abc', name: 'Real', file: 'abc.db' }],
    })
  })

  it('adds after the profiles that are there', () => {
    expect(addProfile({ profiles: [main], lastOpened: 'main' }, 'abc', 'Real')).toEqual({
      profiles: [main, { id: 'abc', name: 'Real', file: 'abc.db' }],
      lastOpened: 'main',
    })
  })
})

describe('renameProfile', () => {
  it('changes only the name, so that "Main" keeps its file', () => {
    const real = { id: 'abc', name: 'Real', file: 'abc.db' }
    expect(renameProfile({ profiles: [main, real], lastOpened: 'abc' }, 'main', 'Home')).toEqual({
      profiles: [{ id: 'main', name: 'Home', file: 'money-tale.db' }, real],
      lastOpened: 'abc',
    })
  })
})

describe('markOpened', () => {
  it('remembers the profile that was opened last', () => {
    expect(markOpened({ profiles: [main] }, 'main')).toEqual({
      profiles: [main],
      lastOpened: 'main',
    })
  })
})

describe('the names that a rename may not take', () => {
  const profiles = [main, { id: 'abc', name: 'Real', file: 'abc.db' }]
  const rename = (name: string) => checkNewProfileForm({ name }, otherNames(profiles, 'main'))

  it.each(['Main', 'MAIN', ' main '])('accepts its own name, typed as "%s"', (name) => {
    expect(rename(name)).toEqual({ ok: true, draft: { name: name.trim() } })
  })

  it('refuses the name of another profile', () => {
    expect(rename('real')).toEqual({
      ok: false,
      errors: { name: 'There is already a profile with this name' },
    })
  })
})

import { describe, expect, it } from 'vitest'
import { checkProfileName } from './new-profile-form'
import {
  addProfile,
  listToStart,
  markExited,
  markOpened,
  otherNames,
  profileStillOpen,
  removeProfile,
  renameProfile,
  rowAfter,
} from './profile-list'

const main = { id: 'main', name: 'Main', file: 'money-tale.db' }
const real = { id: 'real', name: 'Real', file: 'real.db' }
const testing = { id: 'testing', name: 'Testing', file: 'testing.db' }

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

  it('keeps what a password leaves to be kept', () => {
    const lock = { version: 1 as const, salt: '00', check: '11' }
    expect(addProfile(undefined, 'abc', 'Real', lock).profiles).toEqual([
      { id: 'abc', name: 'Real', file: 'abc.db', password: lock },
    ])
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

describe('renameProfile with a password and an exit behind it', () => {
  it('keeps both, so that the profile stays protected and no old tab comes back', () => {
    const password = { version: 1 as const, salt: '00', check: '11' }
    const real = { id: 'abc', name: 'Real', file: 'abc.db', password, stamp: 'first' }

    expect(renameProfile({ profiles: [real] }, 'abc', 'Home').profiles).toEqual([
      { ...real, name: 'Home' },
    ])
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

describe('removeProfile', () => {
  it('takes that row and no other off the list', () => {
    expect(removeProfile({ profiles: [main, real, testing], lastOpened: 'main' }, 'real')).toEqual({
      profiles: [main, testing],
      lastOpened: 'main',
    })
  })

  it('forgets that the removed one was opened last', () => {
    expect(removeProfile({ profiles: [main, real], lastOpened: 'real' }, 'real')).toEqual({
      profiles: [main],
    })
  })

  it('leaves an empty list, not none, so that "Main" does not come back', () => {
    const list = removeProfile({ profiles: [main], lastOpened: 'main' }, 'main')

    expect(list).toEqual({ profiles: [] })
    expect(listToStart(list, true)).toEqual({ profiles: [] })
  })
})

describe('rowAfter', () => {
  it('is the row below, or the one above for the last row', () => {
    expect(rowAfter([main, real, testing], 'main')).toEqual(real)
    expect(rowAfter([main, real, testing], 'real')).toEqual(testing)
    expect(rowAfter([main, real, testing], 'testing')).toEqual(real)
  })

  it('is none for the only row', () => {
    expect(rowAfter([main], 'main')).toBeUndefined()
  })
})

describe('profileStillOpen', () => {
  const real = { id: 'abc', name: 'Real', file: 'abc.db' }
  const list = { profiles: [main, real] }
  const tab = { id: 'abc', file: 'abc.db' }

  it('is the profile the tab has open', () => {
    expect(profileStillOpen(list, tab)).toEqual(real)
  })

  it('is none for a tab with none open, or for one that is no longer in the list', () => {
    expect(profileStillOpen(list, undefined)).toBeUndefined()
    expect(profileStillOpen({ profiles: [main] }, tab)).toBeUndefined()
    expect(profileStillOpen(undefined, tab)).toBeUndefined()
  })

  it('is none once the profile was exited, also for a tab that did not hear of it', () => {
    expect(profileStillOpen(markExited(list, 'abc', 'first'), tab)).toBeUndefined()
  })

  it('is the profile again for a tab that opened it after that, until the next exit', () => {
    const exited = markExited(list, 'abc', 'first')
    const openedAfter = { ...tab, stamp: 'first' }

    expect(profileStillOpen(exited, openedAfter)?.id).toBe('abc')
    expect(profileStillOpen(markExited(exited, 'abc', 'second'), openedAfter)).toBeUndefined()
  })

  it('stays for a tab of a profile that was not exited', () => {
    expect(profileStillOpen(markExited(list, 'main', 'first'), tab)).toEqual(real)
  })
})

describe('the names that a rename may not take', () => {
  const profiles = [main, { id: 'abc', name: 'Real', file: 'abc.db' }]
  const rename = (name: string) => checkProfileName({ name }, otherNames(profiles, 'main'))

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

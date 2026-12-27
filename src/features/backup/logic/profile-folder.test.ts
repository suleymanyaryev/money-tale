import { describe, expect, it } from 'vitest'
import { folderBase, ownFolder } from './profile-folder'

describe('the folder name of a profile', () => {
  it.each([
    ['Main', 'Main'],
    ['Наличные ýüň', 'Наличные ýüň'],
    ['Home/work', 'Home-work'],
    ['/', '-'],
    ['../..', '-.-..'],
    ['.', '-'],
    ['..', '-.'],
    ['.hidden', '-hidden'],
    ['v1.2', 'v1.2'],
    ['My [old] * ? {a,b}', 'My [old] * ? {a,b}'],
  ])('writes %j as %j', (name, folder) => {
    expect(folderBase(name)).toBe(folder)
  })

  // macOS takes 255 bytes in a name, and a letter here takes up to 4.
  it('is short enough for the disk, also with a number after it', () => {
    expect(folderBase('a'.repeat(500))).toBe('a'.repeat(60))
    expect(folderBase('😀'.repeat(500))).toBe('😀'.repeat(60))
    expect(folderBase(`${'a'.repeat(59)} b`)).toBe('a'.repeat(59))
  })
})

describe('the folder that a profile took', () => {
  const taken = { profileName: 'Main', folder: 'Main 2' }
  const chosen = { ...taken, chosenFolder: '/Volumes/Disk' }

  it('stays its own while the name and the chosen folder are the same', () => {
    expect(ownFolder(taken, undefined, 'Main')).toBe('Main 2')
    expect(ownFolder(chosen, '/Volumes/Disk', 'Main')).toBe('Main 2')
  })

  it.each([
    ['it has none yet', undefined, undefined, 'Main'],
    ['it is renamed', taken, undefined, 'Wife'],
    ['only the capitals of its name changed', taken, undefined, 'main'],
    ['a folder is chosen', taken, '/Volumes/Disk', 'Main'],
    ['another folder is chosen', chosen, '/Volumes/Other', 'Main'],
  ])('is not when %s', (_, stored, chosenFolder, name) => {
    expect(ownFolder(stored, chosenFolder, name)).toBeUndefined()
  })
})

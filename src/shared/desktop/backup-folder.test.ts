import { BaseDirectory } from '@tauri-apps/api/path'
import { clearMocks } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import {
  backupFolderText,
  deleteFromBackupFolder,
  isInBackupFolder,
  listBackupFolder,
  makeProfileFolder,
  writeToBackupFolder,
} from './backup-folder'
import { mockBridge, type TextWrite } from './test-bridge'

const build = vi.hoisted(() => ({ isDevWindow: false }))
vi.mock('./is-desktop-app', () => ({
  get isDevWindow() {
    return build.isDevWindow
  },
}))

afterEach(() => {
  build.isDevWindow = false
  vi.restoreAllMocks()
  clearMocks()
})

const checkBase = (path: string, baseDir?: number) =>
  expect(baseDir).toBe(path.startsWith('/') ? undefined : BaseDirectory.Document)

const cutOff = 'a text that the disk has no room for'

function makeDirectory(folders: string[], isThere: (path: string) => boolean, payload: unknown) {
  const { path, options } = payload as {
    path: string
    options: { baseDir?: number; recursive?: boolean }
  }
  checkBase(path, options?.baseDir)
  if (isThere(path)) {
    if (options.recursive) {
      return
    }
    throw new Error('File exists (os error 17)')
  }
  if (!options.recursive && !folders.includes(path.slice(0, path.lastIndexOf('/')))) {
    throw new Error('No such file or directory (os error 2)')
  }
  folders.push(path)
}

/** Answers as the file plugin does. A path is in Documents, or is whole and starts with a slash. */
function mockDisk(folders: string[], files: Record<string, string>) {
  // As macOS does: a name is there whatever its capital letters, also as a file.
  const isThere = (path: string) =>
    [...folders, ...Object.keys(files)].some((entry) => entry.toLowerCase() === path.toLowerCase())
  mockBridge((command, payload) => {
    if (command === 'plugin:fs|exists') {
      const { path, options } = payload as { path: string; options?: { baseDir?: number } }
      checkBase(path, options?.baseDir)
      return isThere(path)
    }
    if (command === 'plugin:fs|mkdir') {
      makeDirectory(folders, isThere, payload)
      return
    }
    if (command === 'plugin:fs|write_text_file') {
      const { path, options, text } = payload as TextWrite
      checkBase(path, options?.baseDir)
      if (!folders.includes(path.slice(0, path.lastIndexOf('/')))) {
        throw new Error('No such file or directory (os error 2)')
      }
      if (text === cutOff) {
        files[path] = text.slice(0, 3)
        throw new Error('No space left on device (os error 28)')
      }
      files[path] = text
      return
    }
    if (command === 'plugin:fs|rename') {
      const { oldPath, newPath, options } = payload as {
        oldPath: string
        newPath: string
        options?: { oldPathBaseDir?: number; newPathBaseDir?: number }
      }
      checkBase(oldPath, options?.oldPathBaseDir)
      checkBase(newPath, options?.newPathBaseDir)
      files[newPath] = files[oldPath]!
      delete files[oldPath]
      return
    }
    if (command === 'plugin:fs|read_dir') {
      const { path, options } = payload as { path: string; options?: { baseDir?: number } }
      checkBase(path, options?.baseDir)
      return [...folders, ...Object.keys(files)]
        .filter((entry) => entry.slice(0, entry.lastIndexOf('/')) === path)
        .map((entry) => ({
          name: entry.slice(path.length + 1),
          isFile: !folders.includes(entry),
          isDirectory: folders.includes(entry),
          isSymlink: false,
        }))
    }
    if (command === 'plugin:fs|remove') {
      const { path, options } = payload as { path: string; options?: { baseDir?: number } }
      checkBase(path, options?.baseDir)
      delete files[path]
      return
    }
    throw new Error(`Not expected: ${command}`)
  })
}

const main = 'MoneyTale/Main'

it('replaces the file of that name in the folder of the profile', async () => {
  const files = { [`${main}/day.json`]: 'morning', 'MoneyTale/day.json': 'from before profiles' }
  mockDisk(['MoneyTale', main], files)

  await writeToBackupFolder(undefined, 'Main', 'day.json', 'ýüň, Наличные')

  expect(files).toEqual({
    [`${main}/day.json`]: 'ýüň, Наличные',
    'MoneyTale/day.json': 'from before profiles',
  })
})

it('keeps the file of that name when the new one is cut off, and replaces it the next time', async () => {
  const files: Record<string, string> = { [`${main}/day.json`]: 'morning' }
  mockDisk(['MoneyTale', main], files)

  await expect(writeToBackupFolder(undefined, 'Main', 'day.json', cutOff)).rejects.toThrow(
    'No space left',
  )
  expect(files[`${main}/day.json`]).toBe('morning')

  await writeToBackupFolder(undefined, 'Main', 'day.json', 'evening')
  expect(files).toEqual({ [`${main}/day.json`]: 'evening' })
})

it.each([
  ['a folder of that name', ['MoneyTale', main], {}],
  ['a folder of that name in other capitals', ['MoneyTale', 'MoneyTale/MAIN'], {}],
  ['a file of that name', ['MoneyTale'], { [main]: 'notes' }],
])('finds %s there', async (_, folders: string[], files: Record<string, string>) => {
  mockDisk(folders, files)

  expect(await isInBackupFolder(undefined, 'Main')).toBe(true)
  expect(await isInBackupFolder(undefined, 'Main 2')).toBe(false)
})

it.each([
  ['the folder in Documents is there', ['MoneyTale'], false],
  ['the folder in Documents is missing and may be made', [], true],
  ['the folder in Documents is there and may be made', ['MoneyTale'], true],
])('makes the folder of a profile when %s', async (_, folders: string[], makeBackupFolder) => {
  mockDisk(folders, {})

  await makeProfileFolder(undefined, 'Main', { makeBackupFolder })

  expect(folders).toEqual(['MoneyTale', main])
})

it('leaves the folder of a profile that is there already', async () => {
  const folders = ['MoneyTale', main]
  mockDisk(folders, {})

  await makeProfileFolder(undefined, 'Main', { makeBackupFolder: false })

  expect(folders).toEqual(['MoneyTale', main])
})

it.each([
  ['the folder in Documents', undefined],
  ['a chosen folder', '/Volumes/Disk/Gone'],
])('fails, and makes nothing, when %s is missing', async (_, chosenFolder) => {
  const folders: string[] = []
  mockDisk(folders, {})

  await expect(
    makeProfileFolder(chosenFolder, 'Main', { makeBackupFolder: false }),
  ).rejects.toThrow('No such file')
  expect(folders).toEqual([])
})

it('keeps the files of the dev window apart from the real ones', async () => {
  build.isDevWindow = true
  const files = { [`${main}/day.json`]: 'real' }
  mockDisk(['MoneyTale', main], files)

  await makeProfileFolder(undefined, 'Main', { makeBackupFolder: true })
  await writeToBackupFolder(undefined, 'Main', 'day.json', 'test data')

  expect(files).toEqual({
    [`${main}/day.json`]: 'real',
    'MoneyTale-dev/Main/day.json': 'test data',
  })
})

it('lists the files of the folder of the profile, without the folders in it', async () => {
  mockDisk(['MoneyTale', main, `${main}/money-tale-2026-11-01.json`, 'MoneyTale/Wife'], {
    [`${main}/day.json`]: 'text',
    [`${main}/notes.txt`]: 'text',
    'MoneyTale/Wife/other.json': 'text',
    'MoneyTale/top.json': 'text',
  })

  expect(await listBackupFolder(undefined, 'Main')).toEqual(['day.json', 'notes.txt'])
})

it('deletes the file of that name in the folder of the profile only', async () => {
  const files = { [`${main}/day.json`]: 'text', 'MoneyTale/Wife/day.json': 'text' }
  mockDisk(['MoneyTale', main, 'MoneyTale/Wife'], files)

  await deleteFromBackupFolder(undefined, 'Main', 'day.json')

  expect(files).toEqual({ 'MoneyTale/Wife/day.json': 'text' })
})

it('makes, writes, lists and deletes in the chosen folder only', async () => {
  const disk = '/Volumes/Диск/My [old] backups'
  const folders = ['MoneyTale', disk]
  const files = { [`${main}/day.json`]: 'old' }
  mockDisk(folders, files)

  await makeProfileFolder(disk, 'Main', { makeBackupFolder: false })
  expect(await isInBackupFolder(disk, 'Main')).toBe(true)
  await writeToBackupFolder(disk, 'Main', 'yesterday.json', 'text')
  await writeToBackupFolder(disk, 'Main', 'day.json', 'new')
  expect(await listBackupFolder(disk, 'Main')).toEqual(['yesterday.json', 'day.json'])
  await deleteFromBackupFolder(disk, 'Main', 'yesterday.json')

  expect(folders).toEqual(['MoneyTale', disk, `${disk}/Main`])
  expect(files).toEqual({ [`${main}/day.json`]: 'old', [`${disk}/Main/day.json`]: 'new' })
})

it('names the folder that the files go into', () => {
  expect(backupFolderText(undefined, 'Main')).toBe('Documents/MoneyTale/Main')
  expect(backupFolderText('/Volumes/Disk/Backups', 'Main 2')).toBe('/Volumes/Disk/Backups/Main 2')

  build.isDevWindow = true
  expect(backupFolderText(undefined, 'Main')).toBe('Documents/MoneyTale-dev/Main')
})

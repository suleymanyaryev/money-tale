import { BaseDirectory } from '@tauri-apps/api/path'
import { clearMocks } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import {
  backupFolderText,
  deleteFromBackupFolder,
  listBackupFolder,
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

/** Answers as the file plugin does. A path is in Documents, or is whole and starts with a slash. */
function mockDisk(folders: string[], files: Record<string, string>) {
  mockBridge((command, payload) => {
    if (command === 'plugin:fs|mkdir') {
      const { path, options } = payload as {
        path: string
        options: { baseDir?: number; recursive?: boolean }
      }
      checkBase(path, options?.baseDir)
      if (folders.includes(path) && !options.recursive) {
        throw new Error('File exists (os error 17)')
      }
      folders.push(path)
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
        .filter((entry) => entry.startsWith(`${path}/`))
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

it('replaces the file of that name in Documents/MoneyTale', async () => {
  const files = { 'MoneyTale/day.json': 'morning' }
  mockDisk(['MoneyTale'], files)

  await writeToBackupFolder(undefined, 'day.json', 'ýüň, Наличные', { makeFolder: false })

  expect(files).toEqual({ 'MoneyTale/day.json': 'ýüň, Наличные' })
})

it('keeps the file of that name when the new one is cut off, and replaces it the next time', async () => {
  const files: Record<string, string> = { 'MoneyTale/day.json': 'morning' }
  mockDisk(['MoneyTale'], files)

  await expect(
    writeToBackupFolder(undefined, 'day.json', cutOff, { makeFolder: false }),
  ).rejects.toThrow('No space left')
  expect(files['MoneyTale/day.json']).toBe('morning')

  await writeToBackupFolder(undefined, 'day.json', 'evening', { makeFolder: false })
  expect(files).toEqual({ 'MoneyTale/day.json': 'evening' })
})

it.each([
  ['is missing', []],
  ['is there', ['MoneyTale']],
])('writes when the folder may be made and %s', async (_, folders: string[]) => {
  const files = {}
  mockDisk(folders, files)

  await writeToBackupFolder(undefined, 'day.json', 'text', { makeFolder: true })

  expect(files).toEqual({ 'MoneyTale/day.json': 'text' })
})

it('keeps the files of the dev window apart from the real ones', async () => {
  build.isDevWindow = true
  const files = { 'MoneyTale/day.json': 'real' }
  mockDisk(['MoneyTale'], files)

  await writeToBackupFolder(undefined, 'day.json', 'test data', { makeFolder: true })

  expect(files).toEqual({ 'MoneyTale/day.json': 'real', 'MoneyTale-dev/day.json': 'test data' })
})

it('fails when the folder is missing and may not be made', async () => {
  const folders: string[] = []
  mockDisk(folders, {})

  await expect(
    writeToBackupFolder(undefined, 'day.json', 'text', { makeFolder: false }),
  ).rejects.toThrow('No such file')
  expect(folders).toEqual([])
})

it('lists the files of the folder, without the folders in it', async () => {
  mockDisk(['MoneyTale', 'MoneyTale/money-tale-2026-11-01.json'], {
    'MoneyTale/day.json': 'text',
    'MoneyTale/notes.txt': 'text',
    'other.txt': 'text',
  })

  expect(await listBackupFolder(undefined)).toEqual(['day.json', 'notes.txt'])
})

it('deletes the file of that name', async () => {
  const files = { 'MoneyTale/day.json': 'text', 'MoneyTale/notes.txt': 'text' }
  mockDisk(['MoneyTale'], files)

  await deleteFromBackupFolder(undefined, 'day.json')

  expect(files).toEqual({ 'MoneyTale/notes.txt': 'text' })
})

it('writes, lists and deletes in the chosen folder only', async () => {
  const disk = '/Volumes/Диск/My [old] backups'
  const files = { 'MoneyTale/day.json': 'old', [`${disk}/yesterday.json`]: 'text' }
  mockDisk(['MoneyTale', disk], files)

  await writeToBackupFolder(disk, 'day.json', 'new', { makeFolder: false })
  expect(await listBackupFolder(disk)).toEqual(['yesterday.json', 'day.json'])
  await deleteFromBackupFolder(disk, 'yesterday.json')

  expect(files).toEqual({ 'MoneyTale/day.json': 'old', [`${disk}/day.json`]: 'new' })
})

it('names the folder in use', () => {
  expect(backupFolderText(undefined)).toBe('Documents/MoneyTale')
  expect(backupFolderText('/Volumes/Disk/Backups')).toBe('/Volumes/Disk/Backups')

  build.isDevWindow = true
  expect(backupFolderText(undefined)).toBe('Documents/MoneyTale-dev')
})

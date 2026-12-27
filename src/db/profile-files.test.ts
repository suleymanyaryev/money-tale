import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { removeDatabaseFiles } from './profile-files'

/** The names in the root of the browser's file system, and how often each is still held. */
let files: Set<string>
let held: Map<string, number>

const root = {
  removeEntry(name: string) {
    const times = held.get(name) ?? 0
    if (times > 0) {
      held.set(name, times - 1)
      return Promise.reject(new DOMException('held', 'NoModificationAllowedError'))
    }
    return files.delete(name)
      ? Promise.resolve()
      : Promise.reject(new DOMException('gone', 'NotFoundError'))
  },
}

const others = ['money-tale.db-shm', 'other.db', 'other.db-journal', 'other.db-wal']

beforeEach(() => {
  files = new Set(['money-tale.db', 'money-tale.db-journal', 'money-tale.db-wal', ...others])
  held = new Map()
  vi.stubGlobal('navigator', { storage: { getDirectory: () => Promise.resolve(root) } })
})
afterEach(() => vi.unstubAllGlobals())

it('removes the three files of that database and nothing else', async () => {
  await removeDatabaseFiles('money-tale.db')

  expect([...files]).toEqual(others)
})

it('takes a file that is not there as removed', async () => {
  files.delete('money-tale.db-journal')

  await removeDatabaseFiles('money-tale.db')

  expect([...files]).toEqual(others)
})

it('tries a held file again, as a page that has just gone can hold it a moment', async () => {
  held.set('money-tale.db', 2)

  await removeDatabaseFiles('money-tale.db')

  expect([...files]).toEqual(others)
})

it('gives up on a file that stays held, having removed nothing', async () => {
  held.set('money-tale.db', Infinity)

  await expect(removeDatabaseFiles('money-tale.db', 100)).rejects.toThrow('held')

  expect(files.size).toBe(7)
})

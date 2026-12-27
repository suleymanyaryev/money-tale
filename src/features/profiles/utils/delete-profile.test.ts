import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deleteProfile } from './delete-profile'

// Neither Web Locks nor the browser's storage of files is there under test. The lock is granted
// once no tab holds the profile, and refused when one holds it too long.
const lock = vi.hoisted(() => ({
  held: false,
  whileNoTabHolds: vi.fn<(id: string, work: () => Promise<void>) => Promise<void>>(),
}))
vi.mock('./profile-lock', () => lock)
const removeDatabaseFiles = vi.hoisted(() => vi.fn<(file: string) => Promise<void>>())
vi.mock('@/db/profile-files', () => ({ removeDatabaseFiles }))

const main = { id: 'main', name: 'Main', file: 'money-tale.db' }
const real = { id: 'real', name: 'Real', file: 'real.db' }
const stored = () => JSON.parse(localStorage.getItem('profiles')!) as unknown
const store = (...profiles: object[]) =>
  localStorage.setItem('profiles', JSON.stringify({ profiles, lastOpened: 'real' }))

/** Another tab of the app, with what it has heard. */
let other: BroadcastChannel
let heard: unknown[]

beforeEach(() => {
  localStorage.clear()
  store(main, real)
  lock.whileNoTabHolds.mockReset().mockImplementation((_id, work) => work())
  removeDatabaseFiles.mockReset().mockResolvedValue()
  heard = []
  other = new BroadcastChannel('money-tale-exit')
  other.addEventListener('message', ({ data }) => {
    heard.push(data)
  })
})
afterEach(() => {
  other.close()
  vi.restoreAllMocks()
})

it('tells every tab to exit, then removes the files of that profile and its row', async () => {
  const closed = Promise.withResolvers<void>()
  lock.whileNoTabHolds.mockImplementation(async (_id, work) => {
    await closed.promise
    await work()
  })

  const deleted = deleteProfile('real')
  await vi.waitFor(() => expect(heard).toEqual(['real']))
  expect(removeDatabaseFiles).not.toHaveBeenCalled()
  expect(lock.whileNoTabHolds.mock.calls[0]![0]).toBe('real')

  closed.resolve()
  await expect(deleted).resolves.toBe(true)
  expect(removeDatabaseFiles.mock.calls).toEqual([['real.db']])
  expect(stored()).toEqual({ profiles: [main] })
})

it('keeps a profile that another tab has made while this one waited', async () => {
  const testing = { id: 'testing', name: 'Testing', file: 'testing.db' }
  removeDatabaseFiles.mockImplementation(() => {
    store(main, real, testing)
    return Promise.resolve()
  })

  await deleteProfile('real')

  expect(stored()).toEqual({ profiles: [main, testing] })
})

it.each([
  ['a tab does not let go of the profile', () => lock.whileNoTabHolds],
  ['a file stays held', () => removeDatabaseFiles],
])('keeps the row when %s', async (_, failing) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  failing().mockRejectedValue(new DOMException('held', 'TimeoutError'))

  await expect(deleteProfile('real')).resolves.toBe(false)

  // Stamped, as the tabs were told to exit it.
  const exited = { ...real, stamp: expect.any(String) as string }
  expect(stored()).toEqual({ profiles: [main, exited], lastOpened: 'real' })
})

it('removes no file for a profile that is no longer in the list', async () => {
  store(main)

  await expect(deleteProfile('real')).resolves.toBe(true)

  expect(removeDatabaseFiles).not.toHaveBeenCalled()
})

// The version from before profiles reloads on any message here.
function earlierTab() {
  const channel = new BroadcastChannel('money-tale-restore')
  const heard: unknown[] = []
  channel.addEventListener('message', ({ data }) => {
    heard.push(data)
  })
  return { channel, heard }
}

it('has the tabs from before profiles go before it removes the file they have open', async () => {
  const { channel, heard } = earlierTab()

  const deleted = deleteProfile('main')
  await vi.waitFor(() => expect(heard).toEqual([null]))
  // They get a moment to be gone.
  expect(removeDatabaseFiles).not.toHaveBeenCalled()

  await expect(deleted).resolves.toBe(true)
  expect(removeDatabaseFiles.mock.calls).toEqual([['money-tale.db']])
  channel.close()
})

it('leaves those tabs alone when the file is one they never had', async () => {
  const { channel, heard } = earlierTab()

  await deleteProfile('real')

  // A message would have come by now.
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(heard).toEqual([])
  channel.close()
})

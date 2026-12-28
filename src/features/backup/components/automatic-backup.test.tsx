import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  lastAutomaticBackupQuery,
  readAutomaticBackupState,
  readLastBackup,
  reminderQuery,
  restoreBackup,
  saveBackupFolder,
  saveLastAutomaticBackup,
  takeBackupData,
  watchForChanges,
} from '@/db/backup'
import { runMigrations, type WriteTx } from '@/db/migrations'
import { saveSetting } from '@/db/settings'
import { testDb } from '@/db/test-db'
import { deleteWallet, saveWallet } from '@/db/wallets'
import { exitProfile } from '@/features/profiles'
import { keyFromPassword } from '@/shared/password/password-key'
import { openProtectedBackup, readProtectedBackup } from '@/shared/password/protected-backup'
import { clearTabProfile, setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { UndoMessage } from '@/shared/undo/undo-message'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { backUpNow } from '../utils/back-up-now'
import { useAutomaticFailure } from '../stores/automatic-failure'
import { AutomaticBackup } from './automatic-backup'
import { AutomaticBackupFailure } from './automatic-backup-failure'
import { DueBackupReminder } from './due-backup-reminder'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
// The reminder's live query cannot run under test, so it is answered by hand.
const live = vi.hoisted(() => ({ rows: undefined as unknown[] | undefined }))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => live.rows }))
const build = vi.hoisted(() => ({ isDesktopApp: true }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
const saveTextFile = vi.hoisted(() => vi.fn<(name: string, text: string) => Promise<boolean>>())
vi.mock('@/shared/desktop/save-text-file', () => ({ saveTextFile }))
type Folder = string | undefined
type Write = (chosen: Folder, folder: string, name: string, text: string) => Promise<void>
const writeToBackupFolder = vi.hoisted(() => vi.fn<Write>())
const listBackupFolder = vi.hoisted(() =>
  vi.fn<(chosen: Folder, folder: string) => Promise<string[]>>(),
)
const deleteFromBackupFolder = vi.hoisted(() =>
  vi.fn<(chosen: Folder, folder: string, name: string) => Promise<void>>(),
)

/** The text of a file, or null for a folder, under its whole path. */
const disk = vi.hoisted(() => new Map<string, string | null>())
const inDocuments = 'Documents/MoneyTale'
// As macOS does: a name is there whatever its capital letters.
const isThere = (path: string) =>
  disk.keys().some((entry) => entry.toLowerCase() === path.toLowerCase())
const noSuchFile = () => Promise.reject(new Error('No such file or directory'))
function filesIn(folder: string) {
  return [...disk]
    .filter(([path, text]) => text !== null && path.slice(0, path.lastIndexOf('/')) === folder)
    .map(([path]) => path.slice(folder.length + 1))
}

vi.mock('@/shared/desktop/backup-folder', () => ({
  backupFolderText: (chosen: Folder, folder: string) => `${chosen ?? inDocuments}/${folder}`,
  isInBackupFolder: (chosen: Folder, name: string) =>
    Promise.resolve(isThere(`${chosen ?? inDocuments}/${name}`)),
  makeProfileFolder: (
    chosen: Folder,
    folder: string,
    { makeBackupFolder }: { makeBackupFolder: boolean },
  ) => {
    const around = chosen ?? inDocuments
    if (makeBackupFolder) {
      disk.set(around, null)
    }
    if (isThere(`${around}/${folder}`)) {
      return Promise.resolve()
    }
    if (!isThere(around)) {
      return noSuchFile()
    }
    disk.set(`${around}/${folder}`, null)
    return Promise.resolve()
  },
  writeToBackupFolder,
  listBackupFolder,
  deleteFromBackupFolder,
}))
const closing = vi.hoisted(() => ({ work: undefined as (() => Promise<void>) | undefined }))
vi.mock('@/shared/desktop/before-window-closes', () => ({
  beforeWindowCloses: (work: () => Promise<void>) => {
    closing.work = work
    return () => {
      closing.work = undefined
    }
  },
}))

const minute = 60_000
const evening = new Date(2026, 11, 20, 18, 4)

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)
/** Lets the writes to the database finish, which take no time on the clock. */
async function settle() {
  for (let turn = 0; turn < 20; turn++) {
    await wait(0)
  }
}
async function pass(ms: number) {
  await wait(ms)
  await settle()
}

let tx: WriteTx
const read = (query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll(sql, [...parameters])
}

async function enterWallet(name: string) {
  const id = await saveWallet({ name, currency: 'TMT', openingBalance: 500 })
  await settle()
  return id
}

const written = () => writeToBackupFolder.mock.calls.map((call) => call[2])
const firstTextWritten = () => writeToBackupFolder.mock.calls[0]![3]
function listProfiles(names: Record<string, string>) {
  const profiles = Object.entries(names).map(([id, name]) => ({ id, name, file: `${id}.db` }))
  localStorage.setItem('profiles', JSON.stringify({ profiles }))
}

async function freshDatabase() {
  tx = testDb()
  await runMigrations(tx)
  watchForChanges()
}

const walletsIn = (text: string) =>
  (JSON.parse(text) as { tables: { wallets: { name: string }[] } }).tables.wallets.map(
    ({ name }) => name,
  )

beforeEach(async () => {
  vi.useFakeTimers()
  vi.setSystemTime(evening)
  build.isDesktopApp = true
  listProfiles({ real: 'Main' })
  setTabProfile({ id: 'real', file: 'real.db' })
  disk.clear()
  closing.work = undefined
  writeToBackupFolder.mockReset().mockImplementation((chosen = inDocuments, folder, name, text) => {
    if (!isThere(`${chosen}/${folder}`)) {
      return noSuchFile()
    }
    disk.set(`${chosen}/${folder}/${name}`, text)
    return Promise.resolve()
  })
  listBackupFolder
    .mockReset()
    .mockImplementation((chosen = inDocuments, folder) =>
      Promise.resolve(filesIn(`${chosen}/${folder}`)),
    )
  deleteFromBackupFolder.mockReset().mockImplementation((chosen = inDocuments, folder, name) => {
    disk.delete(`${chosen}/${folder}/${name}`)
    return Promise.resolve()
  })
  saveTextFile.mockReset().mockResolvedValue(true)
  useUndoStore.setState({ message: undefined })
  useAutomaticFailure.setState(useAutomaticFailure.getInitialState())
  live.rows = undefined
  await freshDatabase()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the automatic backup, ten minutes after a change', () => {
  it('writes the text of a manual backup under the name of today', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    await pass(10 * minute - 1)
    expect(written()).toEqual([])
    await pass(1)

    expect(written()).toEqual(['money-tale-2026-12-20.json'])
    const automatic = firstTextWritten()
    vi.setSystemTime(new Date(evening.getTime() + 10 * minute))
    await backUpNow()
    expect(automatic).toBe(saveTextFile.mock.calls[0]![1])
    expect(walletsIn(automatic)).toEqual(['Cash'])
  })

  it('writes what the last run left, ten minutes after the start', async () => {
    await enterWallet('Cash')
    render(<AutomaticBackup />)
    await pass(10 * minute)

    expect(written()).toHaveLength(1)
  })

  it('waits again from every further change', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(9 * minute)
    await enterWallet('Card')
    await pass(9 * minute)
    expect(written()).toEqual([])

    await pass(minute)

    expect(written()).toHaveLength(1)
    expect(walletsIn(firstTextWritten())).toEqual(['Cash', 'Card'])
  })

  it('counts as the last backup, and turns both marks off', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)

    const madeAt = new Date(evening.getTime() + 10 * minute).toISOString()
    expect(await readAutomaticBackupState()).toEqual({
      changed: false,
      lastAutomaticBackupAt: madeAt,
      holdsData: true,
    })
    expect(await readLastBackup()).toBe(madeAt)
    expect(await takeBackupData()).toHaveProperty('wasChanged', false)
  })

  it('writes nothing for a device setting, or while the app is empty', async () => {
    render(<AutomaticBackup />)
    await saveSetting('theme', 'dark')
    await pass(10 * minute)
    const id = await enterWallet('Cash')
    await deleteWallet(id)
    await pass(10 * minute)

    expect(written()).toEqual([])
  })

  it('still writes after a manual backup', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await backUpNow()
    await pass(10 * minute)

    expect(written()).toHaveLength(1)
  })

  it('writes the restored data', async () => {
    await enterWallet('Restored')
    const { tables, databaseVersion } = await takeBackupData()
    await runMigrations(testDb())
    render(<AutomaticBackup />)

    await restoreBackup({ tables, databaseVersion, createdAt: evening.toISOString() })
    await pass(10 * minute)

    expect(walletsIn(firstTextWritten())).toEqual(['Restored'])
  })
})

describe('the automatic backup, while its file is being written', () => {
  let disk: PromiseWithResolvers<void>

  beforeEach(async () => {
    disk = Promise.withResolvers<void>()
    writeToBackupFolder.mockReturnValue(disk.promise)
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)
  })
  // The writes wait for each other, so one left hanging would hold up every later test.
  afterEach(async () => {
    disk.resolve()
    await settle()
  })

  // A force quit or a shutdown leaves the marks as they are now.
  it('is still due for the next start, and for the reminder', async () => {
    expect(written()).toHaveLength(1)
    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
    expect(await read(reminderQuery)).toMatchObject([{ changed: '1' }])

    disk.resolve()
    await settle()

    expect(await readAutomaticBackupState()).toHaveProperty('changed', false)
    expect(await read(reminderQuery)).toMatchObject([{ changed: '0' }])
  })

  it('stays due once written, when a change arrived in the meantime', async () => {
    await enterWallet('Card')

    disk.resolve()
    await settle()

    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
    expect(await read(reminderQuery)).toMatchObject([{ changed: '1' }])
  })
})

describe('the automatic backup, once a folder is chosen', () => {
  const october = Array.from(
    { length: 31 },
    (_, day) => `money-tale-2026-10-${String(day + 1).padStart(2, '0')}.json`,
  )

  it('goes there from the next one on, and leaves the files of the old folder', async () => {
    disk.set('/Volumes/Disk/First', null).set('/Volumes/Disk/Second', null)
    listBackupFolder.mockResolvedValue(october)
    render(<AutomaticBackup />)
    await saveBackupFolder('/Volumes/Disk/First')
    await enterWallet('Cash')
    await closing.work!()
    await saveBackupFolder('/Volumes/Disk/Second')
    await enterWallet('Card')
    await closing.work!()

    const chosen = ['/Volumes/Disk/First', '/Volumes/Disk/Second']
    expect(writeToBackupFolder.mock.calls.map(([folder]) => folder)).toEqual(chosen)
    expect(listBackupFolder.mock.calls).toEqual(chosen.map((folder) => [folder, 'Main']))
    expect(deleteFromBackupFolder.mock.calls).toEqual(
      chosen.map((folder) => [folder, 'Main', 'money-tale-2026-10-01.json']),
    )
  })
})

describe('the automatic backup, when the write fails', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    writeToBackupFolder.mockRejectedValue(new Error('No such file or directory'))
  })

  it.each([
    ['on', false, true],
    ['off', true, false],
  ])(
    'leaves its mark on and the mark of the reminder %s, with no time and no Undo message',
    async (_, backedUp, wasChanged) => {
      render(<AutomaticBackup />)
      await enterWallet('Cash')
      if (backedUp) {
        await backUpNow()
      }
      const lastBackup = await readLastBackup()
      await pass(10 * minute)

      expect(written()).toHaveLength(1)
      expect(await readAutomaticBackupState()).toEqual({
        changed: true,
        lastAutomaticBackupAt: undefined,
        holdsData: true,
      })
      expect(await readLastBackup()).toBe(lastBackup)
      expect(await takeBackupData()).toHaveProperty('wasChanged', wasChanged)
      expect(useUndoStore.getState().message).toBeUndefined()
    },
  )

  it('lets the window close, and writes at the next chance', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await closing.work!()
    writeToBackupFolder.mockResolvedValue()
    await closing.work!()

    expect(written()).toHaveLength(2)
    expect(await readAutomaticBackupState()).toHaveProperty('changed', false)
  })
})

const app = () => (
  <>
    <AutomaticBackup />
    <AutomaticBackupFailure />
  </>
)
const said = () => screen.queryAllByRole('status').map((message) => message.textContent)
const failedFor = (folder: string) =>
  `The automatic backup failed. Could not write to ${folder}.Close`

describe('the message of a failed automatic backup', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    writeToBackupFolder.mockRejectedValue(new Error('No such file or directory'))
  })

  it.each([
    ['the folder in Documents', undefined, 'Documents/MoneyTale/Main'],
    ['a chosen folder', '/Volumes/Disk/Backups', '/Volumes/Disk/Backups/Main'],
  ])('names the folder of the profile in %s', async (_, chosen, named) => {
    if (chosen) {
      await saveBackupFolder(chosen)
    }
    render(app())
    await enterWallet('Cash')
    expect(said()).toEqual([])

    await pass(10 * minute)

    expect(said()).toEqual([failedFor(named)])
  })

  it('comes once, also after it was closed, and again after the next start', async () => {
    const { unmount } = render(app())
    await enterWallet('Cash')
    await pass(10 * minute)
    // A second failure, in another folder, leaves the first message alone.
    await saveBackupFolder('/Volumes/Disk/Gone')
    await closing.work!()
    await settle()
    expect(said()).toEqual([failedFor('Documents/MoneyTale/Main')])

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await enterWallet('Card')
    await pass(10 * minute)
    // A missing chosen folder fails before there is anything to write.
    expect(written()).toHaveLength(1)
    expect(said()).toEqual([])

    unmount()
    // Held in memory only, so a new start has it as it began.
    useAutomaticFailure.setState(useAutomaticFailure.getInitialState())
    render(app())
    await pass(10 * minute)

    expect(said()).toEqual([failedFor('/Volumes/Disk/Gone/Main')])
  })

  it('is followed by another try ten minutes after the next change', async () => {
    render(app())
    await enterWallet('Cash')
    await pass(10 * minute)
    writeToBackupFolder.mockResolvedValue()

    await enterWallet('Card')
    await pass(10 * minute - 1)
    expect(written()).toHaveLength(1)
    await pass(1)

    expect(written()).toHaveLength(2)
    const madeAt = new Date(evening.getTime() + 20 * minute).toISOString()
    expect(await read(lastAutomaticBackupQuery)).toEqual([{ value: madeAt }])
  })

  it('comes when the write on closing fails, which does not keep the window open', async () => {
    render(app())
    await enterWallet('Cash')

    await expect(closing.work!()).resolves.toBeUndefined()
    await settle()

    expect(said()).toEqual([failedFor('Documents/MoneyTale/Main')])
  })

  it('leaves the Undo that is showing, which stays when it is closed', async () => {
    const undo = vi.fn(() => Promise.resolve())
    render(
      <>
        <UndoMessage />
        {app()}
      </>,
    )
    await enterWallet('Cash')
    act(() => showMessage('Wallet deleted.', undo))

    await act(() => closing.work!())

    expect(said()).toEqual([
      expect.stringContaining('Wallet deleted.'),
      failedFor('Documents/MoneyTale/Main'),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalledOnce()
  })

  it('is followed by the reminder once the backups have failed for longer than its days', async () => {
    writeToBackupFolder.mockResolvedValue()
    render(app())
    await enterWallet('Cash')
    await pass(10 * minute)
    writeToBackupFolder.mockRejectedValue(new Error('No such file or directory'))
    await enterWallet('Card')
    await pass(10 * minute)

    const reminderAfter = async (days: number) => {
      vi.setSystemTime(new Date(2026, 11, 20 + days, 12))
      await closing.work!()
      live.rows = await read(reminderQuery)
      const { unmount } = render(<DueBackupReminder />)
      const text = screen.queryByText(/^Last backup/)?.textContent
      unmount()
      return text
    }
    expect(await reminderAfter(7)).toBeUndefined()
    expect(await reminderAfter(8)).toBe('Last backup 8 days ago')
  })
})

describe('the automatic backup, in a folder with more than 30 backups', () => {
  let folder: string[]

  beforeEach(() => {
    folder = ['notes.txt', 'money-tale-2020-01-01-before-restore.json', ...november]
    writeToBackupFolder.mockImplementation((_, __, name) => {
      folder.push(name)
      return Promise.resolve()
    })
    listBackupFolder.mockImplementation(() => Promise.resolve([...folder]))
    deleteFromBackupFolder.mockImplementation((_, __, name) => {
      folder = folder.filter((kept) => kept !== name)
      return Promise.resolve()
    })
  })

  it('deletes the oldest once the new one is written, and nothing else', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await closing.work!()

    expect(folder).toEqual([
      'notes.txt',
      'money-tale-2020-01-01-before-restore.json',
      ...november.slice(1),
      'money-tale-2026-12-20.json',
    ])
  })

  it('deletes nothing when the write failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    folder.push('money-tale-2026-10-31.json')
    const before = [...folder]
    writeToBackupFolder.mockRejectedValue(new Error('No space left on device'))
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await closing.work!()

    expect(written()).toHaveLength(1)
    expect(folder).toEqual(before)
  })

  it.each([
    ['be listed', listBackupFolder],
    ['be deleted from', deleteFromBackupFolder],
  ])('counts, with no message, when the folder cannot %s', async (_, refused) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    refused.mockRejectedValue(new Error('Operation not permitted'))
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await closing.work!()

    expect(refused).toHaveBeenCalled()
    expect(await readAutomaticBackupState()).toEqual({
      changed: false,
      lastAutomaticBackupAt: evening.toISOString(),
      holdsData: true,
    })
    expect(useUndoStore.getState().message).toBeUndefined()
  })
})

const day = 'money-tale-2026-12-20.json'
const inFolder = (folder: string) => walletsIn(disk.get(`${folder}/${day}`)!)
const november = Array.from(
  { length: 30 },
  (_, index) => `money-tale-2026-11-${String(index + 1).padStart(2, '0')}.json`,
)

/** A start of the page with that profile open, which keeps what its database holds. */
function startAs(id: string) {
  cleanup()
  setTabProfile({ id, file: `${id}.db` })
  render(<AutomaticBackup />)
}
async function enterAndClose(wallet: string) {
  await enterWallet(wallet)
  await closing.work!()
}
/** Every entry inside the folder in Documents, or inside another. */
const entries = (around = inDocuments) =>
  [...disk.keys()]
    .filter((path) => path.startsWith(`${around}/`))
    .map((path) => path.slice(around.length + 1))

describe('the automatic backup, in the folder of each profile', () => {
  it('keeps the profiles apart on one day', async () => {
    listProfiles({ real: 'Main', wife: 'Wife' })
    startAs('real')
    await enterAndClose('Cash')
    await freshDatabase()
    startAs('wife')
    await enterAndClose('Card')

    expect(entries()).toEqual(['Main', `Main/${day}`, 'Wife', `Wife/${day}`])
    expect(inFolder(`${inDocuments}/Main`)).toEqual(['Cash'])
    expect(inFolder(`${inDocuments}/Wife`)).toEqual(['Card'])
  })

  it('keeps 30 files of each profile', async () => {
    listProfiles({ real: 'Main', wife: 'Wife' })
    startAs('real')
    await enterAndClose('Cash')
    disk.set(`${inDocuments}/Wife`, null)
    for (const name of november) {
      disk.set(`${inDocuments}/Main/${name}`, 'Main').set(`${inDocuments}/Wife/${name}`, 'Wife')
    }

    await enterAndClose('Card')

    expect(filesIn(`${inDocuments}/Main`).toSorted((a, b) => a.localeCompare(b))).toEqual([
      ...november.slice(1),
      day,
    ])
    expect(filesIn(`${inDocuments}/Wife`)).toEqual(november)
  })

  it.each([
    ['a folder of that name is there', [['Main', null]], 'Main 2'],
    ['a folder of that name in other capitals is there', [['MAIN', null]], 'Main 2'],
    ['a file has that name', [['Main', 'notes']], 'Main 2'],
    [
      'the first two names are taken',
      [
        ['Main', null],
        ['main 2', null],
      ],
      'Main 3',
    ],
  ] as const)('takes the next free name when %s', async (_, there, folder) => {
    disk.set(inDocuments, null)
    for (const [name, text] of there) {
      disk.set(`${inDocuments}/${name}`, text)
    }
    const before = new Map(disk)

    startAs('real')
    await enterAndClose('Cash')

    expect(inFolder(`${inDocuments}/${folder}`)).toEqual(['Cash'])
    expect([...disk].slice(0, before.size)).toEqual([...before])
    expect(disk.size).toBe(before.size + 2)
  })

  it('stays with the folder it took, on later runs and starts', async () => {
    disk.set(inDocuments, null).set(`${inDocuments}/Main`, null)
    startAs('real')
    await enterAndClose('Cash')
    await enterAndClose('Card')
    // The other folder of the name is gone, which frees the name.
    disk.delete(`${inDocuments}/Main`)
    startAs('real')
    await enterAndClose('Bank')

    expect(entries()).toEqual(['Main 2', `Main 2/${day}`])
    expect(inFolder(`${inDocuments}/Main 2`)).toEqual(['Cash', 'Card', 'Bank'])
  })

  it('takes one folder only, however often the write fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    writeToBackupFolder.mockRejectedValue(new Error('No space left on device'))
    startAs('real')
    await enterAndClose('Cash')
    await enterAndClose('Card')

    expect(entries()).toEqual(['Main'])
  })

  it('takes a folder of the new name after a rename, and leaves the old one', async () => {
    startAs('real')
    await enterAndClose('Cash')
    const old = disk.get(`${inDocuments}/Main/${day}`)

    listProfiles({ real: 'Wife' })
    startAs('real')
    await enterAndClose('Card')

    expect(entries()).toEqual(['Main', `Main/${day}`, 'Wife', `Wife/${day}`])
    expect(disk.get(`${inDocuments}/Main/${day}`)).toBe(old)
    expect(inFolder(`${inDocuments}/Wife`)).toEqual(['Cash', 'Card'])
  })

  it.each([
    ['Home/work', 'Home-work'],
    ['..', '-.'],
  ])('writes %j into %j', async (name, folder) => {
    listProfiles({ real: name })
    startAs('real')
    await enterAndClose('Cash')

    expect(entries()).toEqual([folder, `${folder}/${day}`])
  })

  it('makes its own folder for data from before profiles, and leaves the old files', async () => {
    disk.set(inDocuments, null).set(`${inDocuments}/${day}`, 'from before')
    await saveLastAutomaticBackup('2026-12-13T08:00:00.000Z')
    startAs('real')
    await enterAndClose('Cash')

    expect(entries()).toEqual([day, 'Main', `Main/${day}`])
    expect(disk.get(`${inDocuments}/${day}`)).toBe('from before')
  })

  it('makes its folder again when only that one is gone', async () => {
    startAs('real')
    await enterAndClose('Cash')
    disk.delete(`${inDocuments}/Main`)
    disk.delete(`${inDocuments}/Main/${day}`)

    await enterAndClose('Card')

    expect(entries()).toEqual(['Main', `Main/${day}`])
  })

  it('does not make the folder in Documents again once it has written there', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    startAs('real')
    await enterAndClose('Cash')
    disk.clear()

    await enterAndClose('Card')

    expect([...disk.keys()]).toEqual([])
    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
  })

  it('takes a folder by the same rule inside a chosen folder', async () => {
    const chosen = '/Volumes/Disk/Backups'
    startAs('real')
    await enterAndClose('Cash')
    disk.set(chosen, null).set(`${chosen}/Main`, null)

    await saveBackupFolder(chosen)
    await enterAndClose('Card')

    expect(entries(chosen)).toEqual(['Main', 'Main 2', `Main 2/${day}`])
    expect(inFolder(`${inDocuments}/Main`)).toEqual(['Cash'])
  })

  it('never makes a chosen folder that is missing, also before the first automatic backup', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await saveBackupFolder('/Volumes/Disk/Gone')
    startAs('real')
    await enterAndClose('Cash')

    expect([...disk.keys()]).toEqual([])
    expect(written()).toEqual([])
  })

  it('stays with its folder after a restore', async () => {
    startAs('real')
    await enterAndClose('Cash')
    const { tables, databaseVersion } = await takeBackupData()

    await restoreBackup({ tables, databaseVersion, createdAt: evening.toISOString() })
    await settle()
    await closing.work!()

    expect(written()).toHaveLength(2)
    expect(entries()).toEqual(['Main', `Main/${day}`])
  })
})

describe('the automatic backup, when the window closes', () => {
  it('is written before the window goes, and only when something changed since', async () => {
    render(<AutomaticBackup />)
    await closing.work!()
    expect(written()).toEqual([])

    await enterWallet('Cash')
    await closing.work!()
    await closing.work!()

    expect(written()).toEqual(['money-tale-2026-12-20.json'])
  })

  it('waits for a write that has begun', async () => {
    const disk = Promise.withResolvers<void>()
    writeToBackupFolder.mockReturnValue(disk.promise)
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)

    const gone = vi.fn()
    const closed = closing.work!().then(gone)
    await settle()
    expect(gone).not.toHaveBeenCalled()

    disk.resolve()
    await closed
    expect(written()).toHaveLength(1)
  })
})

describe('the automatic backup of a profile with a password', () => {
  const salt = '000102030405060708090a0b0c0d0e0f'

  it('is a protected backup, ten minutes after a change and when the window closes', async () => {
    const key = await keyFromPassword('sesame', salt)
    setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt } })
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)
    await enterWallet('Card')
    await closing.work!()

    expect(written()).toHaveLength(2)
    const texts = writeToBackupFolder.mock.calls.map((call) => call[3])
    for (const text of texts) {
      expect(text).not.toContain('"Cash"')
      expect(readProtectedBackup(text)).toHaveProperty('salt', salt)
    }
    const file = readProtectedBackup(texts[1]!)
    const opened = await openProtectedBackup(
      file as Exclude<typeof file, string | undefined>,
      'sesame',
    )
    expect(walletsIn(opened!)).toEqual(['Cash', 'Card'])
  })
})

/** Of a protected backup with the password "sesame". */
async function walletsOfProtected(text: string) {
  const file = readProtectedBackup(text)
  const opened = await openProtectedBackup(
    file as Exclude<typeof file, string | undefined>,
    'sesame',
  )
  return walletsIn(opened!)
}

describe('the automatic backup, on Exit', () => {
  const leftFor = vi.fn<(address: string) => void>()
  const salt = '000102030405060708090a0b0c0d0e0f'
  let key: string

  beforeEach(async () => {
    leftFor.mockReset()
    // The desktop app leaves by `replace`, and the web app by `assign`.
    vi.stubGlobal('location', { assign: leftFor, replace: leftFor })
    key = await keyFromPassword('sesame', salt)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.hidden = false
  })

  const withPassword = () =>
    setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt } })

  it('writes the file of the profile after a change, and then leaves', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    await settle()

    expect(inFolder(`${inDocuments}/Main`)).toEqual(['Cash'])
    expect(leftFor).toHaveBeenCalledExactlyOnceWith('/')
  })

  it('writes a protected backup for a profile with a password, though the key goes at once', async () => {
    withPassword()
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    expect(document.body.hidden).toBe(true)
    expect(tabProfile()).toBeUndefined()
    await vi.waitFor(() => expect(leftFor).toHaveBeenCalledOnce())

    expect(firstTextWritten()).not.toContain('"Cash"')
    expect(await walletsOfProtected(firstTextWritten())).toEqual(['Cash'])
    expect(writeToBackupFolder.mock.calls[0]![1]).toBe('Main')
  })

  it('writes nothing when nothing changed since the last automatic backup', async () => {
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)

    exitProfile()
    await settle()

    expect(written()).toHaveLength(1)
    expect(leftFor).toHaveBeenCalledOnce()
  })

  it('leaves once the file is written, and not before', async () => {
    const disk = Promise.withResolvers<void>()
    writeToBackupFolder.mockReturnValue(disk.promise)
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    await pass(4000)
    expect(leftFor).not.toHaveBeenCalled()

    disk.resolve()
    await settle()
    expect(leftFor).toHaveBeenCalledOnce()
  })

  it('leaves after 5 seconds when the write hangs, and the backup is still due', async () => {
    const disk = Promise.withResolvers<void>()
    writeToBackupFolder.mockReturnValue(disk.promise)
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    await pass(5000)

    expect(leftFor).toHaveBeenCalledOnce()
    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
    // The writes wait for each other, so one left hanging would hold up every later test.
    disk.resolve()
    await settle()
  })

  it('leaves when the write fails, and the backup is still due', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    writeToBackupFolder.mockRejectedValue(new Error('No space left on device'))
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    await settle()

    expect(leftFor).toHaveBeenCalledOnce()
    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
  })

  it('protects the change made while a write was running, in the folder of the profile', async () => {
    withPassword()
    const disk = Promise.withResolvers<void>()
    const write = writeToBackupFolder.getMockImplementation()!
    writeToBackupFolder.mockImplementationOnce(async (...args) => {
      await disk.promise
      await write(...args)
    })
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)
    await enterWallet('Card')

    // Its turn comes after the running one, when the tab has long forgotten the profile.
    exitProfile()
    await settle()
    disk.resolve()
    await vi.waitFor(() => expect(leftFor).toHaveBeenCalledOnce())

    expect(written()).toHaveLength(2)
    const second = writeToBackupFolder.mock.calls[1]!
    expect(second[1]).toBe('Main')
    expect(second[3]).not.toContain('"Card"')
    expect(await walletsOfProtected(second[3])).toEqual(['Cash', 'Card'])
  })

  it('lets a window that is closed meanwhile go only once the file is written', async () => {
    const disk = Promise.withResolvers<void>()
    writeToBackupFolder.mockReturnValue(disk.promise)
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    exitProfile()

    const gone = vi.fn()
    const closed = closing.work!().then(gone)
    await settle()
    expect(gone).not.toHaveBeenCalled()

    disk.resolve()
    await closed
    expect(written()).toHaveLength(1)
  })

  it('is as before in the web app', async () => {
    build.isDesktopApp = false
    render(<AutomaticBackup />)
    await enterWallet('Cash')

    exitProfile()
    await settle()

    expect(written()).toEqual([])
    expect(leftFor).toHaveBeenCalledOnce()
  })
})

it('writes nothing once the tab no longer knows its profile, and stays due', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<AutomaticBackup />)
  await enterWallet('Cash')
  clearTabProfile()
  await pass(10 * minute)
  await closing.work!()

  expect(written()).toEqual([])
  expect(await readAutomaticBackupState()).toHaveProperty('changed', true)
})

it('does nothing in the web app', async () => {
  build.isDesktopApp = false
  render(<AutomaticBackup />)
  await enterWallet('Cash')
  await pass(10 * minute)

  expect(written()).toEqual([])
  expect(closing.work).toBeUndefined()
})

it('stops with the app', async () => {
  const { unmount } = render(<AutomaticBackup />)
  await enterWallet('Cash')
  unmount()
  await pass(10 * minute)

  expect(written()).toEqual([])
  expect(closing.work).toBeUndefined()
})

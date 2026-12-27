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
import { setTabProfile } from '@/shared/profile/tab-profile'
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
type Write = (
  folder: Folder,
  name: string,
  text: string,
  options: { makeFolder: boolean },
) => Promise<void>
const writeToBackupFolder = vi.hoisted(() => vi.fn<Write>())
const listBackupFolder = vi.hoisted(() => vi.fn<(folder: Folder) => Promise<string[]>>())
const deleteFromBackupFolder = vi.hoisted(() =>
  vi.fn<(folder: Folder, name: string) => Promise<void>>(),
)
vi.mock('@/shared/desktop/backup-folder', () => ({
  backupFolderText: (chosen = 'Documents/MoneyTale') => chosen,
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

const written = () => writeToBackupFolder.mock.calls.map(([, name]) => name)
const walletsIn = (text: string) =>
  (JSON.parse(text) as { tables: { wallets: { name: string }[] } }).tables.wallets.map(
    ({ name }) => name,
  )

beforeEach(async () => {
  vi.useFakeTimers()
  vi.setSystemTime(evening)
  build.isDesktopApp = true
  setTabProfile({ id: 'real', file: 'real.db' })
  closing.work = undefined
  writeToBackupFolder.mockReset().mockResolvedValue()
  listBackupFolder.mockReset().mockResolvedValue([])
  deleteFromBackupFolder.mockReset().mockResolvedValue()
  saveTextFile.mockReset().mockResolvedValue(true)
  useUndoStore.setState({ message: undefined })
  useAutomaticFailure.setState(useAutomaticFailure.getInitialState())
  live.rows = undefined
  tx = testDb()
  await runMigrations(tx)
  watchForChanges()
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
    const automatic = writeToBackupFolder.mock.calls[0]![2]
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
    expect(walletsIn(writeToBackupFolder.mock.calls[0]![2])).toEqual(['Cash', 'Card'])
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

    expect(walletsIn(writeToBackupFolder.mock.calls[0]![2])).toEqual(['Restored'])
  })

  it.each([
    ['may make the folder before the first one', undefined, true],
    ['does not make a folder that is gone later', '2026-12-13T08:00:00.000Z', false],
  ])('%s', async (_, lastBackupAt, makeFolder) => {
    if (lastBackupAt) {
      await saveLastAutomaticBackup(lastBackupAt)
    }
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await pass(10 * minute)

    expect(writeToBackupFolder.mock.calls[0]![3]).toEqual({ makeFolder })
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
    expect(listBackupFolder.mock.calls).toEqual(chosen.map((folder) => [folder]))
    expect(deleteFromBackupFolder.mock.calls).toEqual(
      chosen.map((folder) => [folder, 'money-tale-2026-10-01.json']),
    )
  })

  it('never makes that folder, also before the first automatic backup', async () => {
    await saveBackupFolder('/Volumes/Disk/Gone')
    render(<AutomaticBackup />)
    await enterWallet('Cash')
    await closing.work!()

    expect(writeToBackupFolder.mock.calls[0]![3]).toEqual({ makeFolder: false })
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
    ['the default folder', undefined, 'Documents/MoneyTale'],
    ['a chosen folder', '/Volumes/Disk/Backups', '/Volumes/Disk/Backups'],
  ])('names %s', async (_, chosen, named) => {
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
    expect(said()).toEqual([failedFor('Documents/MoneyTale')])

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await enterWallet('Card')
    await pass(10 * minute)
    expect(written()).toHaveLength(3)
    expect(said()).toEqual([])

    unmount()
    // Held in memory only, so a new start has it as it began.
    useAutomaticFailure.setState(useAutomaticFailure.getInitialState())
    render(app())
    await pass(10 * minute)

    expect(said()).toEqual([failedFor('/Volumes/Disk/Gone')])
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

    expect(said()).toEqual([failedFor('Documents/MoneyTale')])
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
      failedFor('Documents/MoneyTale'),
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
  const november = Array.from(
    { length: 30 },
    (_, day) => `money-tale-2026-11-${String(day + 1).padStart(2, '0')}.json`,
  )
  let folder: string[]

  beforeEach(() => {
    folder = ['notes.txt', 'money-tale-2020-01-01-before-restore.json', ...november]
    writeToBackupFolder.mockImplementation((_, name) => {
      folder.push(name)
      return Promise.resolve()
    })
    listBackupFolder.mockImplementation(() => Promise.resolve([...folder]))
    deleteFromBackupFolder.mockImplementation((_, name) => {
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

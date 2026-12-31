import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keyFromPassword } from '@/shared/password/password-key'
import { openProtectedBackup, readProtectedBackup } from '@/shared/password/protected-backup'
import { clearTabProfile, setTabProfile } from '@/shared/profile/tab-profile'
import { useUndoStore } from '@/shared/undo/undo-store'
import { BackupSettings } from './backup-settings'

// The database cannot start under test.
const stored = vi.hoisted(() => ({
  lastBackup: [] as { value: string }[],
  lastAutomaticBackup: [] as { value: string }[],
  days: [] as { value: string }[],
  folder: [] as { value: string }[],
  taken: [] as { value: string }[],
}))
const saveReminderDays = vi.hoisted(() => vi.fn<(days: string) => Promise<void>>())
const saveBackupFolder = vi.hoisted(() => vi.fn<(folder: string) => Promise<void>>())
const takeBackupData = vi.hoisted(() => vi.fn<() => Promise<unknown>>())
const saveLastBackup = vi.hoisted(() => vi.fn<(madeAt: string) => Promise<void>>())
const noteChange = vi.hoisted(() => vi.fn<() => Promise<void>>())
const downloadFile = vi.hoisted(() => vi.fn<(name: string, text: string, type: string) => void>())

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: keyof typeof stored) => stored[query],
}))
vi.mock('@/db/backup', () => ({
  lastBackupQuery: 'lastBackup',
  lastAutomaticBackupQuery: 'lastAutomaticBackup',
  reminderDaysQuery: 'days',
  backupFolderQuery: 'folder',
  takenFolderQuery: 'taken',
  saveBackupFolder,
  saveReminderDays,
  takeBackupData,
  saveLastBackup,
  noteChange,
}))
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
const saveTextFile = vi.hoisted(() => vi.fn<(name: string, text: string) => Promise<boolean>>())
vi.mock('@/shared/desktop/save-text-file', () => ({ saveTextFile }))
const there = vi.hoisted(() => new Set<string>())
vi.mock('@/shared/desktop/backup-folder', () => ({
  backupFolderText: (chosen = 'Documents/MoneyTale', folder = '') => `${chosen}/${folder}`,
  isInBackupFolder: (_: unknown, name: string) => Promise.resolve(there.has(name)),
}))
const chooseFolder = vi.hoisted(() => vi.fn<() => Promise<string | null>>())
vi.mock('@/shared/desktop/choose-folder', () => ({ chooseFolder }))
const chooseBackup = vi.hoisted(() => vi.fn<() => void>())
vi.mock('../utils/choose-backup', () => ({ chooseBackup }))

const tables = { wallets: [{ id: 'cash', name: 'Cash' }] }
const evening = new Date(2026, 11, 20, 18, 4)

beforeEach(() => {
  vi.setSystemTime(evening)
  setTabProfile({ id: 'real', file: 'real.db' })
  stored.lastBackup = []
  stored.lastAutomaticBackup = []
  stored.days = []
  stored.folder = []
  stored.taken = []
  there.clear()
  listProfile('Main')
  saveBackupFolder.mockReset().mockResolvedValue()
  chooseFolder.mockReset()
  saveReminderDays.mockReset().mockResolvedValue()
  takeBackupData.mockReset().mockResolvedValue({ databaseVersion: 5, tables })
  saveLastBackup.mockReset().mockResolvedValue()
  noteChange.mockReset().mockResolvedValue()
  downloadFile.mockReset()
  build.isDesktopApp = false
  saveTextFile.mockReset()
  useUndoStore.setState({ message: undefined })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function listProfile(name: string) {
  const profiles = [{ id: 'real', name, file: 'real.db' }]
  localStorage.setItem('profiles', JSON.stringify({ profiles }))
}

const row = (name: string) => screen.getByText(name).parentElement?.textContent.trim()
const backUp = () => fireEvent.click(screen.getByRole('button', { name: 'Back up now' }))

describe('the Backup group of Settings', () => {
  it('says that there was never a backup', () => {
    render(<BackupSettings />)
    expect(screen.getByText('Last backup').nextElementSibling?.textContent).toBe('Never')
  })

  it('shows when the last backup was made', () => {
    stored.lastBackup = [{ value: evening.toISOString() }]
    render(<BackupSettings />)
    expect(screen.getByText('20 December 2026 at 18:04')).toBeTruthy()
  })

  it('shows the last automatic backup in the desktop app only', () => {
    const { rerender } = render(<BackupSettings />)
    expect(screen.queryByText('Last automatic backup')).toBeNull()

    build.isDesktopApp = true
    rerender(<BackupSettings key="desktop" />)
    const row = () => screen.getByText('Last automatic backup').parentElement?.textContent
    expect(row()).toBe('Last automatic backupNever')

    stored.lastAutomaticBackup = [{ value: evening.toISOString() }]
    rerender(<BackupSettings key="later" />)
    expect(row()).toBe('Last automatic backup20 December 2026 at 18:04')
  })

  it('has each of its two buttons in a row: on the last backup, and on a row to restore', () => {
    render(<BackupSettings />)
    expect(row('Last backup')).toBe('Last backupNeverBack up now')
    expect(row('Restore')).toBe('RestoreRestore a backup')
  })

  it('asks for a backup file to restore', () => {
    render(<BackupSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Restore a backup' }))
    expect(chooseBackup).toHaveBeenCalledOnce()
  })

  it('downloads everything as a file named with today, and keeps the time it was made', async () => {
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(saveLastBackup).toHaveBeenCalledWith(evening.toISOString()))
    const [name, text, type] = downloadFile.mock.calls[0]!
    expect([name, type]).toEqual(['money-tale-2026-12-20.json', 'application/json'])
    expect(JSON.parse(text)).toEqual({
      format: 'money-tale-backup',
      databaseVersion: 5,
      appVersion: __APP_VERSION__,
      createdAt: evening.toISOString(),
      tables,
    })
  })

  it('protects the file of a profile with a password, with no question', async () => {
    const salt = '000102030405060708090a0b0c0d0e0f'
    const key = await keyFromPassword('sesame', salt)
    setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt } })
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(saveLastBackup).toHaveBeenCalledWith(evening.toISOString()))
    const [name, text] = downloadFile.mock.calls[0]!
    expect(name).toBe('money-tale-2026-12-20.json')
    expect(text).not.toContain('"Cash"')
    const file = readProtectedBackup(text)
    expect(file).toHaveProperty('salt', salt)
    const opened = await openProtectedBackup(
      file as Exclude<typeof file, string | undefined>,
      'sesame',
    )
    expect(JSON.parse(opened!)).toMatchObject({ format: 'money-tale-backup', tables })
  })

  // Another tab's exit clears what this tab holds, a moment before the page is left.
  it('downloads nothing once the tab no longer knows its profile', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    clearTabProfile()
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(downloadFile).not.toHaveBeenCalled()
  })

  it('says so when the data cannot be read, and counts no backup', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    takeBackupData.mockRejectedValue(new Error('locked'))
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(downloadFile).not.toHaveBeenCalled()
    expect(saveLastBackup).not.toHaveBeenCalled()
  })

  it.each([
    ['still noted', true, 1],
    ['not made up', false, 0],
  ])('leaves a change %s when the download cannot start', async (_, wasChanged, noted) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    takeBackupData.mockResolvedValue({ databaseVersion: 5, tables, wasChanged })
    downloadFile.mockImplementation(() => {
      throw new Error('blocked')
    })
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(noteChange).toHaveBeenCalledTimes(noted)
    expect(saveLastBackup).not.toHaveBeenCalled()
  })
})

describe('"Back up now" in the desktop app', () => {
  beforeEach(() => {
    build.isDesktopApp = true
  })

  it('saves the same file through the save window, and keeps the time it was made', async () => {
    const later = new Date(2026, 11, 20, 18, 9)
    saveTextFile.mockImplementation(() => {
      vi.setSystemTime(later)
      return Promise.resolve(true)
    })
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(saveLastBackup).toHaveBeenCalledWith(evening.toISOString()))
    const [name, text] = saveTextFile.mock.calls[0]!
    expect(name).toBe('money-tale-2026-12-20.json')
    expect(JSON.parse(text)).toEqual({
      format: 'money-tale-backup',
      databaseVersion: 5,
      appVersion: __APP_VERSION__,
      createdAt: evening.toISOString(),
      tables,
    })
    expect(downloadFile).not.toHaveBeenCalled()
    expect(noteChange).not.toHaveBeenCalled()
  })

  it('protects the file of a profile with a password, also when the profile is exited meanwhile', async () => {
    const salt = '000102030405060708090a0b0c0d0e0f'
    const key = await keyFromPassword('sesame', salt)
    setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt } })
    saveTextFile.mockResolvedValue(true)
    render(<BackupSettings />)
    backUp()
    // Exit clears what the tab holds at once, while a backup under way goes on.
    clearTabProfile()

    await waitFor(() => expect(saveLastBackup).toHaveBeenCalledWith(evening.toISOString()))
    const [, text] = saveTextFile.mock.calls[0]!
    expect(text).not.toContain('"Cash"')
    const file = readProtectedBackup(text)
    const opened = await openProtectedBackup(
      file as Exclude<typeof file, string | undefined>,
      'sesame',
    )
    expect(JSON.parse(opened!)).toMatchObject({ format: 'money-tale-backup', tables })
  })

  it('saves nothing once the tab no longer knows its profile', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    clearTabProfile()
    saveTextFile.mockResolvedValue(true)
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(saveTextFile).not.toHaveBeenCalled()
  })

  it.each([
    ['still noted', true, 1],
    ['not made up', false, 0],
  ])('leaves a change %s after Cancel, and says nothing', async (_, wasChanged, noted) => {
    takeBackupData.mockResolvedValue({ databaseVersion: 5, tables, wasChanged })
    saveTextFile.mockResolvedValue(false)
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(saveTextFile).toHaveBeenCalledOnce())
    // A message or a saved time would have come by now.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(noteChange).toHaveBeenCalledTimes(noted)
    expect(saveLastBackup).not.toHaveBeenCalled()
    expect(useUndoStore.getState().message).toBeUndefined()
  })

  it.each([
    ['still noted', true, 1],
    ['not made up', false, 0],
  ])('leaves a change %s when the file cannot be written', async (_, wasChanged, noted) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    takeBackupData.mockResolvedValue({ databaseVersion: 5, tables, wasChanged })
    saveTextFile.mockRejectedValue(new Error('No space left on device'))
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(noteChange).toHaveBeenCalledTimes(noted)
    expect(saveLastBackup).not.toHaveBeenCalled()
  })
})

const chooseAnother = () => fireEvent.click(screen.getByRole('button', { name: 'Choose folder' }))

const takenAs = (profileName: string, folder: string) => [
  { value: JSON.stringify({ profileName, folder }) },
]

describe('the folder of the automatic backup', () => {
  beforeEach(() => {
    build.isDesktopApp = true
  })

  it('is not in the web app', () => {
    build.isDesktopApp = false
    render(<BackupSettings />)
    expect(screen.queryByText('Automatic backup folder')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Choose folder' })).toBeNull()
  })

  const disk = '/Volumes/Disk/Backups'

  it.each([
    ['that of the profile in Documents/MoneyTale', [], [], [], 'Documents/MoneyTale/Main'],
    ['that of the profile in the chosen folder', [{ value: disk }], [], [], `${disk}/Main`],
    ['the next free one while its name is taken', [], [], ['Main'], 'Documents/MoneyTale/Main 2'],
    ['the one it took', [], takenAs('Main', 'Main 2'), ['Main 2'], 'Documents/MoneyTale/Main 2'],
    [
      'a new one after a rename',
      [],
      takenAs('Before', 'Before'),
      ['Before'],
      'Documents/MoneyTale/Main',
    ],
    [
      'a new one once another folder is chosen',
      [{ value: disk }],
      takenAs('Main', 'Main 2'),
      [],
      `${disk}/Main`,
    ],
  ])('is shown as %s', async (_, chosen, remembered, names, text) => {
    stored.folder = chosen
    stored.taken = remembered
    for (const name of names) {
      there.add(name)
    }
    render(<BackupSettings />)

    expect(screen.getByText('Automatic backup folder')).toBeTruthy()
    expect(await screen.findByText(text)).toBeTruthy()
  })

  it('is followed when the profile is renamed', async () => {
    render(<BackupSettings />)
    await screen.findByText('Documents/MoneyTale/Main')

    act(() => {
      listProfile('Home/work')
      dispatchEvent(new StorageEvent('storage'))
    })

    expect(await screen.findByText('Documents/MoneyTale/Home-work')).toBeTruthy()
  })

  it('is kept once it is chosen in the folder window', async () => {
    chooseFolder.mockResolvedValue('/Volumes/Disk/Backups')
    render(<BackupSettings />)
    chooseAnother()
    await waitFor(() => expect(saveBackupFolder.mock.calls).toEqual([['/Volumes/Disk/Backups']]))
  })

  it('stays as it was after Cancel, with no message', async () => {
    chooseFolder.mockResolvedValue(null)
    render(<BackupSettings />)
    chooseAnother()
    await waitFor(() => expect(chooseFolder).toHaveBeenCalledOnce())
    // A message or a saved folder would have come by now.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(saveBackupFolder).not.toHaveBeenCalled()
    expect(useUndoStore.getState().message).toBeUndefined()
  })
})

const daysField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Reminder days' })
const offBox = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Reminder off' })
const message = () => useUndoStore.getState().message?.text

describe('the reminder days', () => {
  it('are 7 until they are set', () => {
    render(<BackupSettings />)
    expect(daysField().value).toBe('7')
    expect(offBox().checked).toBe(false)
  })

  it.each([
    ['the field is left', (field: HTMLElement) => fireEvent.blur(field)],
    ['Enter is pressed', (field: HTMLElement) => fireEvent.keyDown(field, { key: 'Enter' })],
  ])('are saved once %s, and not while being typed', (_, finish) => {
    stored.days = [{ value: '14' }]
    render(<BackupSettings />)
    expect(daysField().value).toBe('14')

    fireEvent.change(daysField(), { target: { value: '3' } })
    fireEvent.change(daysField(), { target: { value: '30' } })
    expect(saveReminderDays).not.toHaveBeenCalled()
    expect(daysField().value).toBe('30')
    finish(daysField())

    expect(saveReminderDays.mock.calls).toEqual([['30']])
  })

  // What is typed on the way, such as the 3 before 30 is cleared or the 1 of 1.5, is never saved.
  it.each(['', '0', '-3', '1.5', 'week', '10000', '9'.repeat(400)])(
    'are not saved as %j, and the field takes the saved number back on leaving',
    (typed) => {
      stored.days = [{ value: '30' }]
      render(<BackupSettings />)

      fireEvent.change(daysField(), { target: { value: typed } })
      expect(daysField().value).toBe(typed)
      fireEvent.blur(daysField())

      expect(saveReminderDays).not.toHaveBeenCalled()
      expect(daysField().value).toBe('30')
    },
  )

  it('are turned off with one click', () => {
    render(<BackupSettings />)
    fireEvent.click(offBox())
    expect(saveReminderDays.mock.calls).toEqual([['off']])
  })

  it('come back as 7 when turned on again', () => {
    stored.days = [{ value: 'off' }]
    render(<BackupSettings />)
    expect(offBox().checked).toBe(true)
    expect([daysField().value, daysField().disabled]).toEqual(['', true])

    fireEvent.click(offBox())

    expect(saveReminderDays.mock.calls).toEqual([['7']])
  })

  describe('when they cannot be saved', () => {
    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      saveReminderDays.mockRejectedValue(new Error('disk full'))
    })
    afterEach(() => vi.restoreAllMocks())

    it.each([
      ['the field is left', (field: HTMLElement) => fireEvent.blur(field)],
      ['Enter is pressed', (field: HTMLElement) => fireEvent.keyDown(field, { key: 'Enter' })],
    ])('says so once %s, and shows the saved number again', async (_, finish) => {
      stored.days = [{ value: '30' }]
      render(<BackupSettings />)

      fireEvent.change(daysField(), { target: { value: '14' } })
      finish(daysField())

      await waitFor(() => expect(message()).toBe('Could not save the reminder.'))
      expect(daysField().value).toBe('30')
    })

    it.each([
      ['ticked', '30', false],
      ['cleared', 'off', true],
    ])('says so when Off is %s, and leaves the box as it was', async (_, saved, checked) => {
      stored.days = [{ value: saved }]
      render(<BackupSettings />)

      fireEvent.click(offBox())

      await waitFor(() => expect(message()).toBe('Could not save the reminder.'))
      expect(offBox().checked).toBe(checked)
    })
  })

  it('say nothing when they are saved', async () => {
    render(<BackupSettings />)
    fireEvent.change(daysField(), { target: { value: '14' } })
    fireEvent.blur(daysField())
    fireEvent.click(offBox())

    // A message would have come by now.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(useUndoStore.getState().message).toBeUndefined()
  })
})

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { BackupSettings } from './backup-settings'

// The database cannot start under test.
const stored = vi.hoisted(() => ({
  lastBackup: [] as { value: string }[],
  days: [] as { value: string }[],
}))
const saveReminderDays = vi.hoisted(() => vi.fn<(days: string) => Promise<void>>())
const takeBackupData = vi.hoisted(() => vi.fn<() => Promise<unknown>>())
const saveLastBackup = vi.hoisted(() => vi.fn<(madeAt: string) => Promise<void>>())
const noteChange = vi.hoisted(() => vi.fn<() => Promise<void>>())
const downloadFile = vi.hoisted(() => vi.fn<(name: string, text: string, type: string) => void>())

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: keyof typeof stored) => stored[query],
}))
vi.mock('@/db/backup', () => ({
  lastBackupQuery: 'lastBackup',
  reminderDaysQuery: 'days',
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
const chooseBackup = vi.hoisted(() => vi.fn<() => void>())
vi.mock('../utils/choose-backup', () => ({ chooseBackup }))

const tables = { wallets: [{ id: 'cash', name: 'Cash' }] }
const evening = new Date(2026, 11, 20, 18, 4)

beforeEach(() => {
  vi.setSystemTime(evening)
  stored.lastBackup = []
  stored.days = []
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

const backUp = () => fireEvent.click(screen.getByRole('button', { name: 'Back up now' }))

describe('the Backup group of Settings', () => {
  it('says that there was never a backup', () => {
    render(<BackupSettings />)
    expect(screen.getByText('Last backup').parentElement?.textContent).toBe('Last backupNever')
  })

  it('shows when the last backup was made', () => {
    stored.lastBackup = [{ value: evening.toISOString() }]
    render(<BackupSettings />)
    expect(screen.getByText('20 December 2026 at 18:04')).toBeTruthy()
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

const daysField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Reminder days' })
const offBox = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Reminder off' })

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
})

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { BackupSettings } from './backup-settings'

// The database cannot start under test.
const stored = vi.hoisted(() => ({ lastBackup: [] as { value: string }[] }))
const readBackupData = vi.hoisted(() => vi.fn<() => Promise<unknown>>())
const saveLastBackup = vi.hoisted(() => vi.fn<(madeAt: string) => Promise<void>>())
const downloadFile = vi.hoisted(() => vi.fn<(name: string, text: string, type: string) => void>())

vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.lastBackup }))
vi.mock('@/db/backup', () => ({ lastBackupQuery: {}, readBackupData, saveLastBackup }))
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
const chooseBackup = vi.hoisted(() => vi.fn<() => void>())
vi.mock('../utils/choose-backup', () => ({ chooseBackup }))

const tables = { wallets: [{ id: 'cash', name: 'Cash' }] }
const evening = new Date(2026, 11, 20, 18, 4)

beforeEach(() => {
  vi.setSystemTime(evening)
  stored.lastBackup = []
  readBackupData.mockReset().mockResolvedValue({ databaseVersion: 5, tables })
  saveLastBackup.mockReset().mockResolvedValue()
  downloadFile.mockReset()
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
    readBackupData.mockRejectedValue(new Error('locked'))
    render(<BackupSettings />)
    backUp()

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not back up.'))
    expect(downloadFile).not.toHaveBeenCalled()
    expect(saveLastBackup).not.toHaveBeenCalled()
  })
})

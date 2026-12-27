import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setTabProfile } from '@/shared/profile/tab-profile'
import { DueBackupReminder } from './due-backup-reminder'

// The database cannot start under test.
const stored = vi.hoisted(() => ({
  reminder: undefined as Record<string, string | number | null> | undefined,
}))
const takeBackupData = vi.hoisted(() => vi.fn<() => Promise<unknown>>())
const saveLastBackup = vi.hoisted(() => vi.fn<(madeAt: string) => Promise<void>>())
const downloadFile = vi.hoisted(() => vi.fn<(name: string) => void>())

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => stored.reminder && [stored.reminder],
}))
vi.mock('@/db/backup', () => ({ reminderQuery: {}, takeBackupData, saveLastBackup }))
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))

/** The local time on the device, as it is stored. */
const at = (day: number) => new Date(2026, 11, day, 12).toISOString()

const due = { days: null, changed: '1', lastBackupAt: at(1), createdAt: at(1), holdsData: 1 }

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 11, 20, 12))
  setTabProfile({ id: 'real', file: 'real.db' })
  stored.reminder = due
  takeBackupData.mockReset().mockResolvedValue({ databaseVersion: 5, tables: {} })
  saveLastBackup.mockReset().mockImplementation((madeAt) => {
    stored.reminder = { ...due, changed: '0', lastBackupAt: madeAt }
    return Promise.resolve()
  })
  downloadFile.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const button = () => screen.queryByRole('button', { name: 'Back up now' })

it('says how old the last backup is', () => {
  render(<DueBackupReminder />)
  expect(screen.getByText('Last backup 19 days ago')).toBeTruthy()
})

it('says so when there is no backup yet', () => {
  stored.reminder = { ...due, lastBackupAt: null }
  render(<DueBackupReminder />)
  expect(screen.getByText('No backup yet')).toBeTruthy()
})

it.each([
  ['the database has not answered', undefined],
  ['it is off', { ...due, days: 'off' }],
  ['nothing changed', { ...due, changed: '0' }],
  ['the app holds no data', { ...due, holdsData: 0 }],
  ['the last backup is recent enough', { ...due, lastBackupAt: at(13) }],
])('shows nothing when %s', (_, reminder) => {
  stored.reminder = reminder
  const { baseElement } = render(<DueBackupReminder />)
  // Not even an empty strip with its border.
  expect(baseElement.outerHTML).toBe('<body><div></div></body>')
})

it('comes when the day turns while the app stays open', () => {
  stored.reminder = { ...due, lastBackupAt: at(13) }
  render(<DueBackupReminder />)
  expect(button()).toBeNull()

  act(() => {
    vi.setSystemTime(new Date(2026, 11, 21, 0, 0, 30))
    vi.advanceTimersByTime(60_000)
  })

  expect(button()).toBeTruthy()
})

it('makes the backup and goes away', async () => {
  const { rerender } = render(<DueBackupReminder />)

  fireEvent.click(button()!)

  await waitFor(() => expect(saveLastBackup).toHaveBeenCalledOnce())
  expect(downloadFile.mock.calls[0]![0]).toBe('money-tale-2026-12-20.json')
  rerender(<DueBackupReminder />)
  expect(button()).toBeNull()
})

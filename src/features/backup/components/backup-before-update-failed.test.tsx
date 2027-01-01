import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BackupBeforeUpdateFailed } from './backup-before-update-failed'

const saveBackupFolder = vi.hoisted(() => vi.fn<(folder: string) => Promise<void>>())
vi.mock('@/db/backup', () => ({ saveBackupFolder }))
const chooseFolder = vi.hoisted(() => vi.fn<() => Promise<string | null>>())
vi.mock('@/shared/desktop/choose-folder', () => ({ chooseFolder }))
vi.mock('@/features/profiles', () => ({ exitProfile: () => {}, useExitKey: () => {} }))

const reload = vi.fn<() => void>()
/** Presses the button, and waits until what it started has ended. */
async function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
  await act(() => new Promise<void>((resolve) => setTimeout(resolve)))
}

beforeEach(() => {
  reload.mockReset()
  vi.stubGlobal('location', { reload })
  saveBackupFolder.mockReset().mockResolvedValue()
  chooseFolder.mockReset()
  render(<BackupBeforeUpdateFailed folder="/Volumes/Stick/Main" />)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('opens the profile again on "Try again", which saves the backup first', async () => {
  await press('Try again')

  expect(reload).toHaveBeenCalledOnce()
})

it('keeps the folder that was chosen, and then opens the profile again', async () => {
  chooseFolder.mockResolvedValue('/Users/me/Backups')

  await press('Choose another folder')

  expect(saveBackupFolder).toHaveBeenCalledWith('/Users/me/Backups')
  expect(reload).toHaveBeenCalledOnce()
})

it('stays when the folder window is closed with no choice', async () => {
  chooseFolder.mockResolvedValue(null)

  await press('Choose another folder')

  expect(saveBackupFolder).not.toHaveBeenCalled()
  expect(reload).not.toHaveBeenCalled()
})

it('says so when the folder could not be kept, and stays', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  chooseFolder.mockResolvedValue('/Users/me/Backups')
  saveBackupFolder.mockRejectedValue(new Error('disk full'))

  await press('Choose another folder')

  expect(screen.getByText('Could not choose the folder. Try again.')).toBeTruthy()
  expect(reload).not.toHaveBeenCalled()
})

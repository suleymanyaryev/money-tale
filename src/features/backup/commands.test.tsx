import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { allCommands, usableCommands, useCommandStore } from '@/shared/commands/commands'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { useBackupCommands } from './commands'

const backUpNow = vi.hoisted(() => vi.fn<() => Promise<void>>())
vi.mock('./utils/back-up-now', () => ({ backUpNow }))
const chooseBackup = vi.hoisted(() => vi.fn<() => void>())
vi.mock('./utils/choose-backup', () => ({ chooseBackup }))

afterEach(cleanup)

it.each([
  ['Back up now', backUpNow],
  ['Restore a backup', chooseBackup],
])('offers "%s", with no key of its own', (name, does) => {
  renderHook(() => useBackupCommands())
  const command = allCommands(useCommandStore.getState().groups).find(({ title }) => title === name)
  expect(command?.shortcut).toBeUndefined()

  command?.run()
  expect(does).toHaveBeenCalled()
})

it('leaves "Back up now" to the message while the message offers it', () => {
  renderHook(() => useBackupCommands())
  const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

  act(() => showMessage('No backup in the last day.', backUpNow, 'Back up now'))
  expect(titles()).toEqual(['Restore a backup'])

  act(() => useUndoStore.setState({ message: undefined }))
  expect(titles()).toContain('Back up now')
})

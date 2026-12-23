import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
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

import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useBackupCommands } from './commands'

const backUpNow = vi.hoisted(() => vi.fn<() => Promise<void>>())
vi.mock('./utils/back-up-now', () => ({ backUpNow }))

afterEach(cleanup)

it('offers "Back up now", with no key of its own', () => {
  renderHook(() => useBackupCommands())
  const command = allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'Back up now',
  )
  expect(command?.shortcut).toBeUndefined()

  command?.run()
  expect(backUpNow).toHaveBeenCalled()
})

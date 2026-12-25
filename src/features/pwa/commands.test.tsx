import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { usePwaCommands } from './commands'
import { useStorage } from './stores/storage'

const requestPersistentStorage = vi.hoisted(() => vi.fn())
vi.mock('./utils/storage', () => ({ requestPersistentStorage }))

afterEach(cleanup)

it.each([
  [undefined, false],
  [true, false],
  [false, true],
])(
  'asks again for storage on prefix a, when it is %s that the data is kept: %s',
  (persisted, usable) => {
    useStorage.setState({ persisted })
    renderHook(() => usePwaCommands())
    const [command] = allCommands(useCommandStore.getState().groups)
    expect(command).toMatchObject({ shortcut: 'prefix a', shortcutPage: '/settings', usable })
    command?.run()
    expect(requestPersistentStorage).toHaveBeenCalled()
  },
)

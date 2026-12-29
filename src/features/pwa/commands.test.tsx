import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { allCommands, usableCommands, useCommandStore } from '@/shared/commands/commands'
import { usePwaCommands } from './commands'
import { usePwa } from './stores/pwa'
import { useStorage } from './stores/storage'

const requestPersistentStorage = vi.hoisted(() => vi.fn())
vi.mock('./utils/storage', () => ({ requestPersistentStorage }))
const applyUpdate = vi.hoisted(() => vi.fn())
vi.mock('./utils/update', () => ({ applyUpdate }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))

afterEach(() => {
  cleanup()
  build.isDesktopApp = false
  usePwa.setState({ update: 'none' })
})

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

it.each([
  ['none', false],
  ['waiting', true],
  ['replaced', true],
] as const)('offers the update while one waits, so when it is %s: %s', (update, offered) => {
  usePwa.setState({ update })
  renderHook(() => usePwaCommands())
  const found = usableCommands(useCommandStore.getState().groups).find(({ id }) => id === 'update')
  expect(found !== undefined).toBe(offered)
  found?.run()
  expect(applyUpdate).toHaveBeenCalledTimes(offered ? 1 : 0)
  applyUpdate.mockClear()
})

it('has no command about storage or an update in the desktop app', () => {
  build.isDesktopApp = true
  useStorage.setState({ persisted: false })
  usePwa.setState({ update: 'waiting' })
  renderHook(() => usePwaCommands())
  expect(allCommands(useCommandStore.getState().groups)).toEqual([])
})

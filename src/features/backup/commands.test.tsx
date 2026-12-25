import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, usableCommands, useCommandStore } from '@/shared/commands/commands'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { useBackupCommands } from './commands'

const backUpNow = vi.hoisted(() => vi.fn<() => Promise<void>>())
vi.mock('./utils/back-up-now', () => ({ backUpNow }))
const chooseBackup = vi.hoisted(() => vi.fn<() => void>())
vi.mock('./utils/choose-backup', () => ({ chooseBackup }))

const route = vi.hoisted(() => ({ pathname: '/settings' }))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: route.pathname } }),
}))

beforeEach(() => {
  route.pathname = '/settings'
})
afterEach(cleanup)

it.each([
  ['Back up now', backUpNow, 'k'],
  ['Restore a backup', chooseBackup, 'r'],
])('offers "%s", with a key in Settings', (name, does, key) => {
  renderHook(() => useBackupCommands())
  const command = allCommands(useCommandStore.getState().groups).find(({ title }) => title === name)
  expect(command).toMatchObject({ shortcut: `prefix ${key}`, shortcutPage: '/settings' })

  command?.run()
  expect(does).toHaveBeenCalled()
})

const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

it('leaves "Back up now" to the message while the message offers it', () => {
  route.pathname = '/wallets'
  renderHook(() => useBackupCommands())

  act(() => showMessage('No backup in the last day.', backUpNow, 'Back up now'))
  expect(titles()).toEqual(['Restore a backup'])

  act(() => useUndoStore.setState({ message: undefined }))
  expect(titles()).toContain('Back up now')
})

it('keeps the key of the button in Settings while the message offers the same', () => {
  renderHook(() => useBackupCommands())
  act(() => showMessage('No backup in the last day.', backUpNow, 'Back up now'))
  expect(titles()).toContain('Back up now')
})

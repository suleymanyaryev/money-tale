import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import { useProfileChoiceCommands, useProfilesCommands } from './commands'

const exitProfile = vi.hoisted(() => vi.fn())
vi.mock('./utils/exit-profile', () => ({ exitProfile }))

afterEach(cleanup)

const offered = () => usableCommands(useCommandStore.getState().groups)

it('offers Exit profile in the shell', () => {
  renderHook(() => useProfilesCommands())
  const [exit] = offered()
  expect(exit).toMatchObject({ title: 'Exit profile', shortcut: 'prefix shift+q' })
  exit!.run()
  expect(exitProfile).toHaveBeenCalled()
})

it('offers New, Rename and Delete profile on their keys on the profile choice', () => {
  const handlers = { onNew: vi.fn(), onRename: vi.fn(), onDelete: vi.fn() }
  renderHook(() => useProfileChoiceCommands(handlers))
  expect(offered().map(({ title, shortcut }) => [title, shortcut])).toEqual([
    ['New profile', 'prefix n'],
    ['Rename profile', 'prefix e'],
    ['Delete profile', 'prefix x'],
  ])
  for (const command of offered()) {
    command.run()
  }
  for (const handler of Object.values(handlers)) {
    expect(handler).toHaveBeenCalledOnce()
  }
})

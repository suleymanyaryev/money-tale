import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import { useThemeCommands } from './commands'

const saveTheme = vi.hoisted(() => vi.fn())
vi.mock('./utils/save-theme', () => ({ saveTheme }))

afterEach(cleanup)

it.each([
  ['Use light theme', 'light'],
  ['Use dark theme', 'dark'],
  ['Follow system theme', 'system'],
])('offers "%s", which saves that theme', (title, theme) => {
  renderHook(() => useThemeCommands())
  usableCommands(useCommandStore.getState().groups)
    .find((command) => command.title === title)!
    .run()
  expect(saveTheme).toHaveBeenLastCalledWith(theme)
})

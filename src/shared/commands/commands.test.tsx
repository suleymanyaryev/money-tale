import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CommandPalette } from './command-palette'
import { useCommands, useCommandStore, useShortcutListener, type Command } from './commands'
import { matchesShortcut } from './shortcut'

const go = vi.fn()
const dark = vi.fn()
const commands: Command[] = [
  { id: 'go', title: 'Go to Transactions', shortcut: 't', run: go },
  { id: 'dark', title: 'Use dark theme', run: dark },
]

function Harness() {
  useCommands(commands)
  useShortcutListener('/')
  return (
    <>
      <input aria-label="Note" />
      <CommandPalette />
    </>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  useCommandStore.setState({ paletteOpen: false })
  render(<Harness />)
})
afterEach(cleanup)

const key = (key: string, code: string, extra = {}) => ({
  key,
  code,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  ...extra,
})

it('runs a shortcut, but not while typing', async () => {
  const user = userEvent.setup()
  await user.keyboard('t')
  expect(go).toHaveBeenCalledTimes(1)
  await user.type(screen.getByLabelText('Note'), 'tea at ten')
  expect(go).toHaveBeenCalledTimes(1)
})

it('opens, filters and runs commands by keyboard', async () => {
  const user = userEvent.setup()
  await user.keyboard('{Meta>}k{/Meta}')
  await user.type(await screen.findByRole('combobox'), 'theme dark')
  expect(screen.getAllByRole('option')).toHaveLength(1)
  await user.keyboard('{Enter}')
  expect(dark).toHaveBeenCalledTimes(1)
  expect(useCommandStore.getState().paletteOpen).toBe(false)
})

it('moves through the list with the arrows and wraps around', async () => {
  const user = userEvent.setup()
  await user.keyboard('{Control>}k{/Control}')
  await screen.findByRole('combobox')
  await user.keyboard('{ArrowUp}{Enter}')
  expect(dark).toHaveBeenCalledTimes(1)
})

it('matches letters by position on a Russian layout, and by letter on Latin ones', () => {
  expect(matchesShortcut(key('е', 'KeyT'), 't')).toBe(true)
  expect(matchesShortcut(key('л', 'KeyK', { metaKey: true }), 'mod+k')).toBe(true)
  expect(matchesShortcut(key('a', 'KeyQ'), 'a')).toBe(true)
  expect(matchesShortcut(key('a', 'KeyQ'), 'q')).toBe(false)
  expect(matchesShortcut(key('t', 'KeyT', { metaKey: true }), 't')).toBe(false)
})

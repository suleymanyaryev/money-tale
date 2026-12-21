import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CommandPalette } from './command-palette'
import { useCommands, useCommandStore, useShortcutListener, type Command } from './commands'
import { matchesShortcut } from './shortcut'

const go = vi.fn()
const dark = vi.fn()
const undo = vi.fn()
const commands: Command[] = [
  { id: 'go', title: 'Go to Transactions', shortcut: 'prefix t', run: go },
  { id: 'dark', title: 'Use dark theme', run: dark },
  { id: 'undo', title: 'Undo', shortcut: 'prefix u', usable: false, run: undo },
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
  useCommandStore.setState({ paletteOpen: false, armed: false })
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

it('runs a prefix shortcut from inside a field without typing into it', async () => {
  const user = userEvent.setup()
  const field = screen.getByLabelText<HTMLInputElement>('Note')
  await user.type(field, 'tea{Control>}b{/Control}t')
  expect(go).toHaveBeenCalledTimes(1)
  expect(field.value).toBe('tea')
})

it('types a letter into a field and runs nothing without the prefix', async () => {
  const user = userEvent.setup()
  const field = screen.getByLabelText<HTMLInputElement>('Note')
  await user.type(field, 'tea at ten')
  expect(go).not.toHaveBeenCalled()
  expect(field.value).toBe('tea at ten')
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

it('leaves a command that would do nothing now out of the palette, and its key does nothing', async () => {
  const user = userEvent.setup()
  await user.keyboard('{Control>}b{/Control}u')
  expect(undo).not.toHaveBeenCalled()

  await user.keyboard('{Control>}k{/Control}')
  await user.type(await screen.findByRole('combobox'), 'undo')
  expect(screen.queryAllByRole('option')).toHaveLength(0)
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

it('lists a prefix shortcut as the prefix and the key', async () => {
  const user = userEvent.setup()
  await user.keyboard('{Control>}k{/Control}')
  const option = await screen.findByRole('option', { name: /Go to Transactions/ })
  expect(option.textContent).toBe('Go to TransactionsCtrl+B T')
})

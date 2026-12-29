import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  onlyListed,
  useCommands,
  useCommandStore,
  useShortcutListener,
  type Command,
} from './commands'
import { KeyPill } from './key-pill'
import { useButtonCommand } from './use-button-command'

beforeEach(() => useCommandStore.setState({ groups: new Map(), armed: false }))
afterEach(cleanup)

const arm = (armed: boolean) => act(() => useCommandStore.setState({ armed }))

function WithPill({ commands, stays }: { commands: Command[]; stays?: boolean }) {
  useCommands(commands)
  return (
    <button type="button">
      Delete
      <KeyPill command="delete-wallet" keptWhileUnusable={stays} />
    </button>
  )
}

const command = (extra: Partial<Command>): Command => ({
  id: 'delete-wallet',
  title: 'Delete wallet',
  shortcut: 'prefix x',
  run: () => {},
  ...extra,
})

describe('the pill of a key', () => {
  it('shows the letter alone while armed, and leaves the name of the button', () => {
    const commands = [command({})]
    render(<WithPill commands={commands} />)
    expect(screen.queryByText('X')).toBeNull()
    arm(true)
    expect(screen.getByText('X')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy()
    arm(false)
    expect(screen.queryByText('X')).toBeNull()
  })

  it('does not show while the key would do nothing', () => {
    const commands = [command({ usable: false }), command({ id: 'other' })]
    render(<WithPill commands={commands} />)
    arm(true)
    expect(screen.queryByText('X')).toBeNull()
  })

  it('stays on a button that keeps its key while the command cannot run', () => {
    const commands = [command({ usable: false })]
    render(<WithPill commands={commands} stays />)
    arm(true)
    expect(screen.getByText('X')).toBeTruthy()
  })
})

const clear = { id: 'clear', title: 'Clear', shortcut: 'prefix z' } as const
const listed = [onlyListed(clear)]

function WithButton({ usable, onClick }: { usable: boolean; onClick: () => void }) {
  useCommands(listed)
  const ref = useButtonCommand<HTMLButtonElement>(clear, usable)
  useShortcutListener('/')
  return (
    <button ref={ref} type="button" onClick={onClick}>
      Clear
    </button>
  )
}

const press = () => {
  fireEvent.keyDown(document.body, { key: 'b', code: 'KeyB', ctrlKey: true })
  fireEvent.keyDown(document.body, { key: 'z', code: 'KeyZ' })
}

describe('the command of a button', () => {
  it('presses the button while it can be used, and only then', () => {
    const onClick = vi.fn()
    const { rerender } = render(<WithButton usable={false} onClick={onClick} />)
    press()
    expect(onClick).not.toHaveBeenCalled()
    rerender(<WithButton usable onClick={onClick} />)
    press()
    expect(onClick).toHaveBeenCalledOnce()
  })
})

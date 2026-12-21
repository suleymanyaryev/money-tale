import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allCommands,
  useCommands,
  useCommandStore,
  useShortcutListener,
  type Command,
} from './commands'

const first = vi.fn()
const second = vi.fn()
const modified = vi.fn()

const firstCommands: Command[] = [{ id: 'first', title: 'First', shortcut: 'g', run: first }]
const secondCommands: Command[] = [{ id: 'second', title: 'Second', shortcut: 'g', run: second }]
const modCommands: Command[] = [{ id: 'mod', title: 'Modified', shortcut: 'mod+s', run: modified }]

function Group({ commands }: { commands: Command[] }) {
  useCommands(commands)
  return null
}

function Listener({ page = '/' }: { page?: string }) {
  useShortcutListener(page)
  return null
}

/** Sends a key press to the window, as the browser does when nothing else handles it. */
function press(key: string, init: KeyboardEventInit = {}, target: EventTarget = globalThis) {
  const event = new KeyboardEvent('keydown', {
    key,
    code: `Key${key.toUpperCase()}`,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.clearAllMocks()
  useCommandStore.setState({ groups: new Map(), paletteOpen: false })
})
afterEach(cleanup)

describe('commands that share a shortcut', () => {
  it('runs only the one added last', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
        <Group commands={secondCommands} />
      </>,
    )
    press('g')
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('gives the shortcut back to the earlier command when the later one goes away', () => {
    const { rerender } = render(
      <>
        <Listener />
        <Group commands={firstCommands} />
        <Group commands={secondCommands} />
      </>,
    )
    rerender(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    press('g')
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
  })
})

describe('commands bound to a page', () => {
  const walletsCommands: Command[] = [
    { id: 'wallet', title: 'Wallet', shortcut: 'g', shortcutPage: '/wallets', run: first },
  ]
  const categoriesCommands: Command[] = [
    { id: 'category', title: 'Category', shortcut: 'g', shortcutPage: '/categories', run: second },
  ]
  const both = (
    <>
      <Group commands={walletsCommands} />
      <Group commands={categoriesCommands} />
    </>
  )

  it('lets two commands share a key, each running on its own page', () => {
    const { rerender } = render(
      <>
        <Listener page="/wallets" />
        {both}
      </>,
    )
    press('g')
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0])

    rerender(
      <>
        <Listener page="/categories" />
        {both}
      </>,
    )
    press('g')
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1])
  })

  it('does nothing and does not swallow the key on another page', () => {
    render(
      <>
        <Listener page="/settings" />
        {both}
      </>,
    )
    expect(press('g').defaultPrevented).toBe(false)
    expect(first).not.toHaveBeenCalled()
    expect(second).not.toHaveBeenCalled()
  })

  it('leaves the key to an unbound command added earlier when the bound one is on another page', () => {
    render(
      <>
        <Listener page="/settings" />
        <Group commands={firstCommands} />
        <Group commands={walletsCommands} />
      </>,
    )
    press('g')
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('still lists the commands with their shortcut', () => {
    render(both)
    expect(
      allCommands(useCommandStore.getState().groups).map(({ id, shortcut }) => [id, shortcut]),
    ).toEqual([
      ['wallet', 'g'],
      ['category', 'g'],
    ])
  })
})

describe('command groups', () => {
  it('lists commands of every mounted group, and forgets a group when it unmounts', () => {
    const { rerender } = render(
      <>
        <Group commands={firstCommands} />
        <Group commands={secondCommands} />
      </>,
    )
    expect(allCommands(useCommandStore.getState().groups).map(({ id }) => id)).toEqual([
      'first',
      'second',
    ])
    rerender(<Group commands={secondCommands} />)
    expect(allCommands(useCommandStore.getState().groups).map(({ id }) => id)).toEqual(['second'])
  })

  it('replaces a group instead of adding to it when its commands change', () => {
    const { rerender } = render(<Group commands={firstCommands} />)
    rerender(<Group commands={secondCommands} />)
    expect(allCommands(useCommandStore.getState().groups).map(({ id }) => id)).toEqual(['second'])
  })
})

describe('shortcut listener', () => {
  it('stops listening when it unmounts', () => {
    const { unmount } = render(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    unmount()
    press('g')
    expect(first).not.toHaveBeenCalled()
  })

  it('keeps the browser from also handling a key that ran a command', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    expect(press('g').defaultPrevented).toBe(true)
    expect(press('x').defaultPrevented).toBe(false)
  })

  it('leaves a key alone when something else already handled it', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    const event = new KeyboardEvent('keydown', { key: 'g', code: 'KeyG', cancelable: true })
    event.preventDefault()
    globalThis.dispatchEvent(event)
    expect(first).not.toHaveBeenCalled()
  })

  it('ignores a held key and keys of an input method', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    press('g', { repeat: true })
    press('g', { isComposing: true })
    expect(first).not.toHaveBeenCalled()
  })

  it('runs a mod shortcut even while typing, but not a plain one', () => {
    render(
      <>
        <Listener />
        <input aria-label="Note" />
        <Group commands={[...firstCommands, ...modCommands]} />
      </>,
    )
    const field = screen.getByLabelText('Note')
    press('g', {}, field)
    expect(first).not.toHaveBeenCalled()
    press('s', { ctrlKey: true }, field)
    expect(modified).toHaveBeenCalledTimes(1)
  })

  it('runs an Alt shortcut outside a field, but not while typing', () => {
    const moved = vi.fn()
    const altCommands: Command[] = [{ id: 'up', title: 'Up', shortcut: 'alt+arrowup', run: moved }]
    render(
      <>
        <Listener />
        <input aria-label="Note" />
        <Group commands={altCommands} />
      </>,
    )
    const alt = { altKey: true, code: 'ArrowUp' }
    press('ArrowUp', alt, screen.getByLabelText('Note'))
    expect(moved).not.toHaveBeenCalled()
    press('ArrowUp', alt)
    expect(moved).toHaveBeenCalledTimes(1)
  })

  it('runs an Alt shortcut inside a field when the command says so', () => {
    const stepped = vi.fn()
    const commands: Command[] = [
      { id: 'back', title: 'Back', shortcut: 'alt+[', worksWhileTyping: true, run: stepped },
    ]
    render(
      <>
        <Listener />
        <input aria-label="Note" />
        <Group commands={commands} />
      </>,
    )
    press('[', { altKey: true, code: 'BracketLeft' }, screen.getByLabelText('Note'))
    expect(stepped).toHaveBeenCalledTimes(1)
  })

  it('runs no shortcut while the palette is open, and Cmd+K toggles the palette', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
      </>,
    )
    press('k', { metaKey: true })
    expect(useCommandStore.getState().paletteOpen).toBe(true)
    press('g')
    expect(first).not.toHaveBeenCalled()
    press('k', { ctrlKey: true })
    expect(useCommandStore.getState().paletteOpen).toBe(false)
    press('g')
    expect(first).toHaveBeenCalledTimes(1)
  })
})

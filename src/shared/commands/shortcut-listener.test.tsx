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

const firstCommands: Command[] = [{ id: 'first', title: 'First', shortcut: 'prefix g', run: first }]
const secondCommands: Command[] = [
  { id: 'second', title: 'Second', shortcut: 'prefix g', run: second },
]
const modCommands: Command[] = [{ id: 'mod', title: 'Modified', shortcut: 'mod+s', run: modified }]

function Group({ commands }: { commands: Command[] }) {
  useCommands(commands)
  return null
}

function ListenerWithoutPalette() {
  useShortcutListener()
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

const armed = () => useCommandStore.getState().armed

/** Presses the prefix, then the key. */
function pressAfterPrefix(key: string, init: KeyboardEventInit = {}, target?: EventTarget) {
  press('b', { ctrlKey: true }, target)
  return press(key, init, target)
}

beforeEach(() => {
  vi.clearAllMocks()
  useCommandStore.setState({ groups: new Map(), paletteOpen: false, armed: false })
})
afterEach(cleanup)

describe('a screen with no palette', () => {
  it('leaves Cmd+K alone, and its prefix keys go on working after it', () => {
    render(
      <>
        <ListenerWithoutPalette />
        <Group commands={firstCommands} />
      </>,
    )

    expect(press('k', { ctrlKey: true }).defaultPrevented).toBe(false)
    pressAfterPrefix('k', { ctrlKey: true })
    expect(useCommandStore.getState().paletteOpen).toBe(false)

    pressAfterPrefix('g')
    expect(first).toHaveBeenCalledOnce()
  })
})

describe('the prefix', () => {
  const commands: Command[] = [{ id: 'go', title: 'Go', shortcut: 'prefix g', run: first }]

  it('arms the app, and the next key runs its command and disarms', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    expect(press('b', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(armed()).toBe(true)
    expect(press('g').defaultPrevented).toBe(true)
    expect(first).toHaveBeenCalledTimes(1)
    expect(armed()).toBe(false)
  })

  it('stays armed for as long as it takes', () => {
    vi.useFakeTimers()
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    press('b', { ctrlKey: true })
    vi.advanceTimersByTime(60_000)
    press('g')
    expect(first).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it.each([
    ['Esc', () => press('Escape', { code: 'Escape' })],
    ['a second prefix', () => press('b', { ctrlKey: true })],
    ['a key with no meaning', () => press('z')],
  ])('disarms on %s, and passes no key on', (_, disarm) => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    press('b', { ctrlKey: true })
    const keyPassedOn = vi.fn()
    globalThis.addEventListener('keydown', keyPassedOn)
    disarm()
    globalThis.removeEventListener('keydown', keyPassedOn)
    expect(keyPassedOn).not.toHaveBeenCalled()
    expect(armed()).toBe(false)
    press('g')
    expect(first).not.toHaveBeenCalled()
  })

  it('disarms when the window loses focus', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    press('b', { ctrlKey: true })
    globalThis.dispatchEvent(new FocusEvent('blur'))
    expect(armed()).toBe(false)
  })

  it('stays armed while a modifier is pressed alone, and while a key is held', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    press('b', { ctrlKey: true })
    press('b', { ctrlKey: true, repeat: true })
    for (const key of ['Shift', 'Control', 'Alt', 'Meta']) {
      expect(press(key, { code: `${key}Left` }).defaultPrevented).toBe(true)
    }
    press('g')
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('reads the second key with Ctrl still held', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    pressAfterPrefix('g', { ctrlKey: true })
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('runs the command on b without Ctrl, and only disarms on a second prefix', () => {
    render(
      <>
        <Listener />
        <Group commands={[{ id: 'fold', title: 'Fold', shortcut: 'prefix b', run: first }]} />
      </>,
    )
    pressAfterPrefix('b', { ctrlKey: true })
    expect(first).not.toHaveBeenCalled()
    expect(armed()).toBe(false)

    pressAfterPrefix('b')
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('reads the prefix and the second key by key position in a Russian layout', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    press('и', { ctrlKey: true, code: 'KeyB' })
    press('п', { code: 'KeyG' })
    expect(first).toHaveBeenCalledTimes(1)
  })

  it.each(['input', 'select'])('works from inside a %s, which sees neither key', (tag) => {
    render(
      <>
        <Listener />
        {tag === 'input' ? <input aria-label="Field" /> : <select aria-label="Field" />}
        <Group commands={commands} />
      </>,
    )
    const field = screen.getByLabelText('Field')
    const fieldSaw = vi.fn()
    field.addEventListener('keydown', fieldSaw)
    expect(pressAfterPrefix('g', {}, field).defaultPrevented).toBe(true)
    expect(fieldSaw).not.toHaveBeenCalled()
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('tells Tab from Shift+Tab, and still reads a letter typed with Shift', () => {
    const next = vi.fn()
    const previous = vi.fn()
    render(
      <>
        <Listener />
        <Group
          commands={[
            { id: 'previous', title: 'Previous', shortcut: 'prefix shift+tab', run: previous },
            { id: 'next', title: 'Next', shortcut: 'prefix tab', run: next },
            ...commands,
          ]}
        />
      </>,
    )
    pressAfterPrefix('Tab', { code: 'Tab' })
    expect([next.mock.calls.length, previous.mock.calls.length]).toEqual([1, 0])
    pressAfterPrefix('Tab', { code: 'Tab', shiftKey: true })
    expect([next.mock.calls.length, previous.mock.calls.length]).toEqual([1, 1])
    pressAfterPrefix('G', { shiftKey: true })
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('runs nothing for the key pressed without the prefix', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    expect(press('g').defaultPrevented).toBe(false)
    expect(first).not.toHaveBeenCalled()
  })

  it('does nothing while the palette is open', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    useCommandStore.setState({ paletteOpen: true })
    expect(press('b', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(armed()).toBe(false)
    press('g')
    expect(first).not.toHaveBeenCalled()
  })

  it('disarms and opens the palette on Cmd+K', () => {
    render(
      <>
        <Listener />
        <Group commands={commands} />
      </>,
    )
    pressAfterPrefix('k', { metaKey: true })
    expect(armed()).toBe(false)
    expect(useCommandStore.getState().paletteOpen).toBe(true)
  })
})

describe('commands that share a shortcut', () => {
  it('runs only the one added last', () => {
    render(
      <>
        <Listener />
        <Group commands={firstCommands} />
        <Group commands={secondCommands} />
      </>,
    )
    pressAfterPrefix('g')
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
    pressAfterPrefix('g')
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
  })
})

describe('commands bound to a page', () => {
  const walletsCommands: Command[] = [
    { id: 'wallet', title: 'Wallet', shortcut: 'prefix g', shortcutPage: '/wallets', run: first },
  ]
  const categoriesCommands: Command[] = [
    {
      id: 'category',
      title: 'Category',
      shortcut: 'prefix g',
      shortcutPage: '/categories',
      run: second,
    },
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
    pressAfterPrefix('g')
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 0])

    rerender(
      <>
        <Listener page="/categories" />
        {both}
      </>,
    )
    pressAfterPrefix('g')
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1])
  })

  it('does nothing on another page', () => {
    render(
      <>
        <Listener page="/settings" />
        {both}
      </>,
    )
    pressAfterPrefix('g')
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
    pressAfterPrefix('g')
    expect(first).toHaveBeenCalledTimes(1)
  })

  it('still lists the commands with their shortcut', () => {
    render(both)
    expect(
      allCommands(useCommandStore.getState().groups).map(({ id, shortcut }) => [id, shortcut]),
    ).toEqual([
      ['wallet', 'prefix g'],
      ['category', 'prefix g'],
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
    pressAfterPrefix('g')
    expect(first).not.toHaveBeenCalled()
  })

  it('keeps the browser from also handling a key that ran a command', () => {
    render(
      <>
        <Listener />
        <Group commands={modCommands} />
      </>,
    )
    expect(press('s', { metaKey: true }).defaultPrevented).toBe(true)
    expect(press('x').defaultPrevented).toBe(false)
  })

  it('leaves a key alone when something else already handled it', () => {
    render(
      <>
        <Listener />
        <Group commands={modCommands} />
      </>,
    )
    const event = new KeyboardEvent('keydown', {
      key: 's',
      code: 'KeyS',
      metaKey: true,
      cancelable: true,
    })
    event.preventDefault()
    globalThis.dispatchEvent(event)
    expect(modified).not.toHaveBeenCalled()
  })

  it('ignores a held key and keys of an input method', () => {
    render(
      <>
        <Listener />
        <Group commands={modCommands} />
      </>,
    )
    press('s', { metaKey: true, repeat: true })
    press('s', { metaKey: true, isComposing: true })
    expect(modified).not.toHaveBeenCalled()
  })

  it('runs a mod shortcut even while typing', () => {
    render(
      <>
        <Listener />
        <input aria-label="Note" />
        <Group commands={modCommands} />
      </>,
    )
    press('s', { ctrlKey: true }, screen.getByLabelText('Note'))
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
        <Group commands={modCommands} />
      </>,
    )
    press('k', { metaKey: true })
    expect(useCommandStore.getState().paletteOpen).toBe(true)
    press('s', { metaKey: true })
    expect(modified).not.toHaveBeenCalled()
    press('k', { ctrlKey: true })
    expect(useCommandStore.getState().paletteOpen).toBe(false)
    press('s', { metaKey: true })
    expect(modified).toHaveBeenCalledTimes(1)
  })
})

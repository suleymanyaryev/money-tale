import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allCommands,
  useCommandStore,
  usableCommands,
  useShortcutListener,
} from '@/shared/commands/commands'
import { placeMessageHere, showMessage, useUndoStore } from './undo-store'
import { UndoMessage } from './undo-message'

beforeEach(() => {
  vi.useFakeTimers()
  useUndoStore.setState({ message: undefined })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
const done = () => Promise.resolve()
const flush = () => act(done)
const status = () => screen.getByRole('status')

describe('the message', () => {
  it('is a status region that is there before the first message, so a screen reader reads it', () => {
    render(<UndoMessage />)
    expect(status().textContent).toBe('')

    act(() => showMessage('Deleted “Cash”.', done))
    expect(status().textContent).toContain('Deleted “Cash”.')
  })

  it('shows only the latest message', () => {
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.'))
    act(() => showMessage('Archived “Card”.'))
    expect(status().textContent).toContain('Archived “Card”.')
    expect(status().textContent).not.toContain('Cash')
  })

  it('offers no Undo when there is nothing to undo', () => {
    render(<UndoMessage />)
    act(() => showMessage('Not undone.'))
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('goes away after a few seconds', () => {
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.', done))
    wait(2000)
    expect(status().textContent).toContain('Deleted')
    wait(10_000)
    expect(status().textContent).toBe('')
  })

  it('restarts the time when a newer message comes', () => {
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.'))
    wait(4000)
    act(() => showMessage('Archived “Card”.'))
    wait(4000)
    expect(status().textContent).toContain('Archived')
  })

  it('stays while the keyboard focus is on Undo, and goes away after it leaves', () => {
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.', done))
    const undo = screen.getByRole('button', { name: 'Undo' })
    act(() => undo.focus())
    wait(30_000)
    expect(status().textContent).toContain('Deleted')

    act(() => undo.blur())
    wait(10_000)
    expect(status().textContent).toBe('')
  })
})

describe('Undo', () => {
  it('runs the action once and takes the message away', async () => {
    const undo = vi.fn(done)
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.', undo))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await flush()
    expect(undo).toHaveBeenCalledTimes(1)
    expect(status().textContent).toBe('')
  })

  it('leaves the message the action shows itself, for example when the undo was refused', async () => {
    render(<UndoMessage />)
    act(() =>
      showMessage('Deleted “Cash”.', () => {
        showMessage('Not undone. The name is used.')
        return done()
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await flush()
    expect(status().textContent).toContain('Not undone. The name is used.')
  })

  it('says so when the action fails', async () => {
    render(<UndoMessage />)
    act(() => showMessage('Deleted “Cash”.', () => Promise.reject(new Error('disk full'))))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await flush()
    expect(status().textContent).toContain('Could not undo')
  })

  it('is also a command in the palette while it can be done, and always listed for Settings', async () => {
    const undo = vi.fn(done)
    render(<UndoMessage />)
    const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)
    expect(titles()).not.toContain('Undo')
    expect(allCommands(useCommandStore.getState().groups)).toContainEqual(
      expect.objectContaining({ title: 'Undo', shortcut: 'prefix u' }),
    )

    act(() => showMessage('Deleted “Cash”.', undo))
    const command = usableCommands(useCommandStore.getState().groups).find(
      ({ title }) => title === 'Undo',
    )
    command?.run()
    await flush()
    expect(undo).toHaveBeenCalledTimes(1)
    expect(titles()).not.toContain('Undo')
  })
})

describe('an action with its own label', () => {
  it('names the button and the command, shows the key and does not take the focus', async () => {
    const take = vi.fn(done)
    render(<UndoMessage />)
    act(() => showMessage('1 USD = 19.5 TMT.', take, 'Make current'))

    const button = screen.getByRole('button', { name: /^Make current/ })
    expect(button.textContent).toMatch(/B U$/)
    expect(button.matches(':focus')).toBe(false)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    expect(usableCommands(useCommandStore.getState().groups)).toContainEqual(
      expect.objectContaining({ title: 'Make current', shortcut: 'prefix u' }),
    )

    fireEvent.click(button)
    await flush()
    expect(take).toHaveBeenCalledOnce()
    expect(status().textContent).toBe('')
  })

  it('goes with its message when the next one comes', () => {
    render(<UndoMessage />)
    act(() => showMessage('1 USD = 19.5 TMT.', done, 'Make current'))
    act(() => showMessage('Deleted “Cash”.', done))
    expect(screen.queryByRole('button', { name: /^Make current/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy()
  })
})

function WithListener() {
  useShortcutListener('/wallets')
  return <UndoMessage />
}
const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(globalThis.window, { key, code: `Key${key.toUpperCase()}`, ...init })

describe('undoing with a key', () => {
  it('undoes with prefix u on any page, and not with u alone', async () => {
    const undo = vi.fn(done)
    render(<WithListener />)
    act(() => showMessage('Deleted “Cash”.', undo))

    press('u')
    await flush()
    expect(undo).not.toHaveBeenCalled()

    press('b', { ctrlKey: true })
    press('u')
    await flush()
    expect(undo).toHaveBeenCalledOnce()
  })
})

describe('a message that takes no key', () => {
  it('leaves prefix u to Undo, and keeps its button and its command', async () => {
    const backUp = vi.fn(done)
    render(<WithListener />)
    act(() => showMessage('No backup.', backUp, 'Back up now', { noKey: true }))
    const commands = () => usableCommands(useCommandStore.getState().groups)

    // Its name is all it shows, with no key.
    expect(screen.getByRole('button', { name: 'Back up now' })).toBeTruthy()
    press('b', { ctrlKey: true })
    press('u')
    await flush()
    expect(backUp).not.toHaveBeenCalled()
    // The keyboard list of Settings has Undo throughout.
    expect(allCommands(useCommandStore.getState().groups)).toContainEqual(
      expect.objectContaining({ title: 'Undo', shortcut: 'prefix u' }),
    )
    expect(commands().map(({ title }) => title)).toEqual(['Back up now'])
    expect(commands()[0]!.shortcut).toBeUndefined()

    act(() => commands()[0]!.run())
    await flush()
    expect(backUp).toHaveBeenCalledOnce()
    expect(status().textContent).toBe('')
  })
})

describe('the place of the message', () => {
  it('is the element a page gives, and goes back to where it is when the page lets go', () => {
    const place = document.createElement('div')
    document.body.append(place)
    const { container } = render(<UndoMessage />)
    act(() => placeMessageHere(place))
    act(() => showMessage('Deleted “Cash”.'))

    expect(place.textContent).toContain('Deleted “Cash”.')
    expect(container.textContent).toBe('')

    act(() => placeMessageHere(null))
    expect(container.textContent).toContain('Deleted “Cash”.')
    place.remove()
  })
})

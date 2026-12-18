import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DatabaseGate } from './database-gate'

// The real database cannot start under test, so each test decides when and how opening ends.
const opening = vi.hoisted(() => ({
  open: vi.fn<() => Promise<void>>(),
}))
vi.mock('@/db/database', () => ({ openDatabase: opening.open }))

let attempt: PromiseWithResolvers<void>

/** Ends opening, and waits until the gate has reacted. */
const opened = () =>
  act(async () => {
    attempt.resolve()
    await attempt.promise
  })
const failed = (reason: unknown) =>
  act(async () => {
    attempt.reject(reason)
    await attempt.promise.catch(() => {})
  })

/** Lets time pass, and waits until the gate has reacted. */
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

const renderGate = () =>
  render(
    <DatabaseGate>
      <p>The app</p>
    </DatabaseGate>,
  )

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  attempt = Promise.withResolvers<void>()
  opening.open.mockReturnValue(attempt.promise)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('DatabaseGate', () => {
  it('shows nothing at first, so a fast start does not flash a message', async () => {
    const { container } = renderGate()
    expect(container.firstChild).toBeNull()
    await wait(599)
    expect(container.firstChild).toBeNull()
  })

  it('tells the user it is still opening when that takes a while', async () => {
    renderGate()
    await wait(600)
    expect(screen.getByRole('status').textContent).toContain('Opening your data')
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('shows the app once the database is open', async () => {
    renderGate()
    await opened()
    expect(screen.getByText('The app')).toBeTruthy()
  })

  it('replaces the waiting message with the app when a slow start finishes', async () => {
    renderGate()
    await wait(600)
    await opened()
    expect(screen.getByText('The app')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('opens the database only once', async () => {
    renderGate()
    await wait(5000)
    expect(opening.open).toHaveBeenCalledTimes(1)
  })

  it('says the data could not be opened, with the reason, and offers a reload', async () => {
    renderGate()
    await failed(new Error('Storage is blocked'))
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('Your data could not be opened')
    expect(alert.textContent).toContain('Nothing was deleted')
    expect(alert.textContent).toContain('Storage is blocked')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('shows a reason that is not an Error as text', async () => {
    renderGate()
    await failed('quota exceeded')
    expect(screen.getByRole('alert').textContent).toContain('quota exceeded')
  })

  it('logs the failure for a developer', async () => {
    const reason = new Error('boom')
    renderGate()
    await failed(reason)
    expect(console.error).toHaveBeenCalledWith('Could not open the database', reason)
  })

  it('does not show the waiting message after a failure that came before the delay', async () => {
    renderGate()
    await failed(new Error('early'))
    await wait(5000)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('alert')).toBeTruthy()
  })

  it('ignores the result when it is removed before the database answers', async () => {
    const { unmount, container } = renderGate()
    unmount()
    await opened()
    await wait(5000)
    expect(container.firstChild).toBeNull()
  })
})

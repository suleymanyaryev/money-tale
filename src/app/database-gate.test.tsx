import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DatabaseTooNewError } from '@/db/migrations'
import { backUpBeforeUpdate, BackupFolderError } from '@/features/backup'
import { DatabaseGate } from './database-gate'

const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))

// The real database cannot start under test, so each test decides when and how opening ends.
const opening = vi.hoisted(() => ({
  open: vi.fn<() => Promise<void>>(),
}))
vi.mock('@/db/database', () => ({ openDatabase: opening.open }))
const watching = vi.hoisted(() => ({ stop: vi.fn<() => void>(), start: vi.fn() }))
vi.mock('@/db/backup', () => ({ watchForChanges: watching.start }))
vi.mock('@/features/theme', () => ({ useApplyTheme: () => {} }))
const exitProfile = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/features/profiles/utils/exit-profile', () => ({ exitProfile, tellTabsToExit: () => {} }))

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
  build.isDesktopApp = false
  vi.useFakeTimers()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  attempt = Promise.withResolvers<void>()
  opening.open.mockReturnValue(attempt.promise)
  watching.stop.mockReset()
  watching.start.mockReset().mockReturnValue(watching.stop)
  exitProfile.mockClear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('DatabaseGate', () => {
  it('shows nothing at first, so a fast start does not flash a message', async () => {
    const { container } = renderGate()
    expect(container.textContent).toBe('')
    await wait(599)
    expect(container.textContent).toBe('')
  })

  it('tells the user it is still opening when that takes a while', async () => {
    renderGate()
    await wait(600)
    expect(screen.getByRole('status').textContent).toContain('Opening your data')
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('offers a way out of a profile that could not be opened', async () => {
    renderGate()
    await failed(new Error('disk full'))
    fireEvent.click(screen.getByRole('button', { name: 'Exit profile' }))
    expect(exitProfile).toHaveBeenCalledOnce()
  })

  it('leaves a profile that could not be opened with the prefix and Shift+Q', async () => {
    renderGate()
    await failed(new Error('disk full'))

    fireEvent.keyDown(document.body, { key: 'b', code: 'KeyB', ctrlKey: true })
    expect(screen.getByRole('button', { name: 'Exit profile' }).textContent).toContain('Shift+Q')
    fireEvent.keyDown(document.body, { key: 'Q', code: 'KeyQ', shiftKey: true })

    expect(exitProfile).toHaveBeenCalledOnce()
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

  it('watches for changes from the moment the database is open, until it is removed', async () => {
    const { unmount } = renderGate()
    await wait(600)
    expect(watching.start).not.toHaveBeenCalled()

    await opened()
    expect(watching.start).toHaveBeenCalledOnce()
    expect(watching.stop).not.toHaveBeenCalled()

    unmount()
    expect(watching.stop).toHaveBeenCalledOnce()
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

  it('says in the web app that a reload gets the version that saved the data', async () => {
    renderGate()
    await failed(new DatabaseTooNewError())
    expect(screen.getByRole('alert').textContent).toContain(
      'saved by a newer version of Money Tale. Reload to get that version.',
    )
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
  })

  it('says in the desktop app to install the newer version, and offers no reload, only Exit', async () => {
    build.isDesktopApp = true
    renderGate()
    await failed(new DatabaseTooNewError())
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('Nothing was deleted')
    expect(alert.textContent).toContain('saved by a newer version of Money Tale')
    expect(alert.textContent).toContain('Install the newer version of the app')
    expect(alert.textContent).not.toMatch(/reload/i)
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Exit profile',
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Exit profile' }))
    expect(exitProfile).toHaveBeenCalledOnce()
  })

  it('still offers a reload in the desktop app when opening failed for another reason', async () => {
    build.isDesktopApp = true
    renderGate()
    await failed(new Error('Storage is blocked'))
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
  })

  it('hands the backup before an update to the opening in the desktop app only', () => {
    renderGate()
    expect(opening.open).toHaveBeenLastCalledWith(undefined)
    cleanup()

    build.isDesktopApp = true
    renderGate()
    expect(opening.open).toHaveBeenLastCalledWith(backUpBeforeUpdate)
  })

  it('says where the backup before an update could not be saved, and that nothing was changed', async () => {
    build.isDesktopApp = true
    renderGate()
    await failed(new BackupFolderError('Documents/MoneyTale/Main', new Error('No such file')))

    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('The backup before the update could not be saved')
    expect(alert.textContent).toContain('Nothing was changed.')
    expect(alert.textContent).toContain('Could not write to Documents/MoneyTale/Main.')
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Try again',
      'Choose another folder',
      'Exit profile',
    ])
    expect(screen.queryByText('The app')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Exit profile' }))
    expect(exitProfile).toHaveBeenCalledOnce()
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
    expect(container.textContent).toBe('')
  })
})

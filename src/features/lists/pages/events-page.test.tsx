import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { useUndoStore } from '@/shared/undo/undo-store'
import type { Entry } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { EventsPage } from './events-page'
import { pick } from '@/shared/ui/test-pick'

const stored = vi.hoisted(() => ({ events: [] as unknown[] }))
// The tab row is links, which need a router.
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, tabIndex, children }: { to: string; tabIndex: number; children: ReactNode }) => (
    <a href={to} tabIndex={tabIndex}>
      {children}
    </a>
  ),
}))
// A tab page loads the database modules of every list, which need a database to load.
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { latestOf?: string }) =>
    query.latestOf === undefined ? stored.events : [],
}))
const saveEvent = vi.hoisted(() => vi.fn())
const mergeEvent = vi.hoisted(() => vi.fn())
const deleteEvent = vi.hoisted(() => vi.fn())
const restoreEvent = vi.hoisted(() => vi.fn())
vi.mock('@/db/events', () => ({
  eventsUsesQuery: {},
  latestTransactionsOfEventQuery: (latestOf: string) => ({ latestOf }),
  saveEvent,
  mergeEvent,
  deleteEvent,
  restoreEvent,
}))

const event = (
  id: string,
  name: string,
  uses: number,
  startDate: string | null = null,
  endDate: string | null = null,
): Entry => ({ id, name, uses, inHeader: 0, startDate, endDate })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 20, 12) })
  stored.events = [
    event('ram', 'Ramadan 2026', 3, '2026-02-18', '2026-03-19'),
    event('reno', 'Renovation', 1, '2026-11-02'),
    event('wed', 'Wedding', 0),
    event('trip', 'Trip', 2, null, '2026-05-10'),
  ]
  useChosenEntry.setState({ chosen: undefined })
  useUndoStore.setState({ message: undefined })
  saveEvent.mockReset().mockResolvedValue(undefined)
  mergeEvent.mockReset()
  deleteEvent.mockReset()
  restoreEvent.mockReset().mockResolvedValue(undefined)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const pane = () => screen.getByRole('region', { name: 'Event' })
const message = () => useUndoStore.getState().message
const choose = (user: ReturnType<typeof userEvent.setup>, label: string) =>
  user.click(screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*\d+$`) }))

it('shows each event as typed in the quick line, with the number of transactions', () => {
  render(<EventsPage />)
  const rows = screen
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
  expect(rows).toEqual(['^Ramadan_20263', '^Renovation1', '^Trip2', '^Wedding0'])
})

it('says "an event" where one is to be chosen', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<EventsPage />)
  expect(screen.getByText('Choose an event.')).toBeTruthy()

  await choose(user, '\\^Wedding')
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  expect(within(pane()).getByPlaceholderText('Choose an event')).toBeTruthy()
})

describe('the timeline', () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('says there are no dates, and the date fields are empty', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    expect(within(pane()).getByText('No dates. Add a start, an end, or both.')).toBeTruthy()
    expect(within(pane()).getByLabelText('Start')).toHaveProperty('value', '')
    expect(within(pane()).getByLabelText('End')).toHaveProperty('value', '')
  })

  it('runs a start with no end on to today', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Renovation')
    expect(within(pane()).getByText('2 Nov 2026 → goes on')).toBeTruthy()
    expect(within(pane()).getByLabelText('Start')).toHaveProperty('value', '2026-11-02')
  })

  it('shows an end with no start', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Trip')
    expect(within(pane()).getByText('no start → 10 May 2026')).toBeTruthy()
    expect(within(pane()).getByLabelText('End')).toHaveProperty('value', '2026-05-10')
  })

  it('shows both dates', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Ramadan_2026')
    expect(within(pane()).getByText('18 Feb 2026 → 19 Mar 2026')).toBeTruthy()
  })
})

describe('saving', () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('saves the name with each date on its own, an empty field as none', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Ramadan_2026')
    await user.clear(within(pane()).getByLabelText('Start'))
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(saveEvent).toHaveBeenCalledWith({
        id: 'ram',
        name: 'Ramadan 2026',
        startDate: null,
        endDate: '2026-03-19',
      }),
    )
  })

  it('sets a start on an event without dates', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.type(within(pane()).getByLabelText('Start'), '2026-12-01')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(saveEvent).toHaveBeenCalledWith({
        id: 'wed',
        name: 'Wedding',
        startDate: '2026-12-01',
        endDate: null,
      }),
    )
  })

  it('refuses an end before the start under the End field, and saves nothing', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Renovation')
    await user.type(within(pane()).getByLabelText('End'), '2026-10-01')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('The end cannot be before the start.')).toBeTruthy()
    expect(saveEvent).not.toHaveBeenCalled()
  })

  it('refuses a text that is not a date under its field, until a day is picked', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.type(within(pane()).getByLabelText('Start'), '18.12.2026{Enter}')
    expect(await screen.findByText('not a date, such as 2026-12-18')).toBeTruthy()
    expect(saveEvent).not.toHaveBeenCalled()

    await user.keyboard('{ArrowDown}')
    await user.click(await screen.findByRole('button', { name: /18 Dec 2026/ }))
    expect(screen.queryByText('not a date, such as 2026-12-18')).toBeNull()
    expect(within(pane()).getByLabelText('Start')).toHaveProperty('value', '2026-12-18')
  })

  it('does not offer the days before the start for the end', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Renovation')
    await user.type(within(pane()).getByLabelText('End'), '2026-11-05{ArrowDown}')
    expect(await screen.findByRole('button', { name: '1 Nov 2026' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(screen.getByRole('button', { name: '2 Nov 2026' })).toHaveProperty('disabled', false)
  })

  it('shows a refusal of the database as an alert', async () => {
    saveEvent.mockRejectedValue(new IntegrityError('The event no longer exists.'))
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The event no longer exists.')
  })
})

describe('merging and deleting', () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  it('merges into the kept event and offers Undo that moves the same transactions back', async () => {
    const row = { id: 'wed', name: 'Wedding', start_date: null, end_date: null }
    mergeEvent.mockResolvedValue({ row, moved: { transactions: ['t1', 't2'] } })
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
    await pick(user, within(pane()).getByLabelText('Merge into'), 'Renovation')
    await user.click(within(pane()).getByRole('button', { name: 'Merge into Renovation' }))

    expect(mergeEvent).toHaveBeenCalledWith('wed', 'reno')
    await waitFor(() => expect(useChosenEntry.getState().chosen).toBe('reno'))
    expect(message()?.text).toBe('“Wedding” merged into “Renovation”.')
    await message()?.action?.()
    expect(restoreEvent).toHaveBeenCalledWith(row, { transactions: ['t1', 't2'] })
  })

  it('deletes at once and offers Undo that puts the row back', async () => {
    const row = { id: 'wed', name: 'Wedding', start_date: null, end_date: null }
    deleteEvent.mockResolvedValue(row)
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(message()?.text).toBe('Event deleted.'))
    await message()?.action?.()
    expect(restoreEvent).toHaveBeenCalledWith(row)
  })

  it('does not offer Delete for an event with transactions, and says why', async () => {
    render(<EventsPage />)
    await choose(user, '\\^Trip')

    expect(within(pane()).queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(within(pane()).getByText('Cannot be deleted while it has transactions.')).toBeTruthy()
  })
})

const mergeButton = () => within(pane()).getByRole('button', { name: 'Merge' })
const mergeField = () => within(pane()).queryByLabelText('Merge into')

describe('"Merge into"', () => {
  it('closes on Cancel and gives the focus to Merge', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.click(mergeButton())
    expect(mergeField()).toHaveProperty('placeholder', 'Choose an event')
    await user.click(within(pane()).getByRole('button', { name: 'Cancel' }))

    expect(mergeField()).toBeNull()
    expect(mergeButton().matches(':focus')).toBe(true)
  })

  it('is closed when another row is chosen, and the arrows stay in the list', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<EventsPage />)
    await choose(user, '\\^Wedding')
    await user.click(mergeButton())
    await choose(user, '\\^Trip')
    expect(mergeField()).toBeNull()

    await user.keyboard('{ArrowDown}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Wedding')
    expect(mergeField()).toBeNull()
    expect(screen.getByRole('button', { name: /^\^Wedding/ }).matches(':focus')).toBe(true)
  })
})

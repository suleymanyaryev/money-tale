import { act, cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useChosenPerson } from '../stores/chosen-person'
import { DebtsPage } from './debts-page'

// The live queries need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  balances: undefined as unknown[] | undefined,
  rates: [] as { currency: string; rate: number }[],
  people: [] as { id: string; name: string }[],
  history: new Map<string, unknown[]>(),
}))
const debtBalancesQuery = vi.hoisted(() => ({}))
const peopleQuery = vi.hoisted(() => ({}))
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { historyOf?: string }) => {
    if (query.historyOf !== undefined) {
      return stored.history.get(query.historyOf) ?? []
    }
    if (query === peopleQuery) {
      return stored.people
    }
    return query === debtBalancesQuery ? stored.balances : stored.rates
  },
}))
vi.mock('@/db/debts', () => ({
  debtBalancesQuery,
  debtTransactionsQuery: (historyOf: string) => ({ historyOf }),
}))
vi.mock('@/db/people', () => ({ peopleQuery }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, onClick, children }: { to: string; onClick?: () => void; children: ReactNode }) => (
    <a
      href={to}
      onClick={(event) => {
        event.preventDefault()
        onClick?.()
      }}
    >
      {children}
    </a>
  ),
}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const ali = { personId: 'ali', name: 'Ali', currency: 'TMT', debt: 30_000 }
const guests = [
  { personId: 'guests', name: 'Guests', currency: 'TMT', debt: 5000 },
  { personId: 'guests', name: 'Guests', currency: 'USD', debt: -2000 },
]
const merdan = { personId: 'merdan', name: 'Merdan', currency: 'USD', debt: -10_000 }

const openInPeople = vi.fn()
const page = () => <DebtsPage onOpenInPeople={openInPeople} />

beforeEach(() => {
  stored.balances = [merdan, ali, ...guests]
  stored.people = ['Ali', 'Guests', 'Merdan', 'Oraz'].map((name) => ({
    id: name.toLowerCase(),
    name,
  }))
  stored.history = new Map([
    [
      'ali',
      [
        { id: 't1', date: '2026-12-01', amount: -50_000, currency: 'TMT', note: 'for the car' },
        { id: 't2', date: '2026-12-15', amount: 20_000, currency: 'TMT', note: '' },
      ],
    ],
    [
      'oraz',
      [
        { id: 't3', date: '2026-12-02', amount: 1000, currency: 'USD', note: null },
        { id: 't4', date: '2026-12-03', amount: -1000, currency: 'USD', note: null },
      ],
    ],
  ])
  openInPeople.mockReset()
  stored.rates = [{ currency: 'USD', rate: 19.5 }]
  useChosenPerson.setState({ chosen: undefined })
})
afterEach(cleanup)

const rows = () => screen.queryAllByRole('button').filter((row) => row.hasAttribute('aria-pressed'))
const pane = () => screen.getByRole('region', { name: 'Person' })
const total = (name: string) => screen.getByText(name).nextElementSibling?.textContent
const hasFocus = (element: HTMLElement) => element.matches(':focus')

describe('the list', () => {
  it('shows nothing until the database has answered', () => {
    stored.balances = undefined
    const { container } = render(page())
    expect(container.textContent).toBe('')
  })

  it('lists each person by name with every balance in words', () => {
    render(page())
    expect(rows().map((row) => row.textContent)).toEqual([
      'Aliowes you 300.00 TMT',
      'Guestsowes you 50.00 TMTyou owe 20.00 USD',
      'Merdanyou owe 100.00 USD',
    ])
  })

  it('says how a debt starts', () => {
    render(page())
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })

  it('says so when there is no balance', () => {
    stored.balances = []
    render(page())
    expect(screen.getByText('Nobody owes you and you owe nobody.')).toBeTruthy()
    expect(rows()).toEqual([])
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })
})

describe('the totals', () => {
  it('adds each direction in the main currency', () => {
    render(page())
    expect(total('Owed to you')).toBe('350.00 TMT')
    expect(total('Owed by you')).toBe('2,340.00 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('names a currency with no rate today', () => {
    stored.rates = []
    render(page())
    expect(total('Owed by you')).toBe('0.00 TMT')
    expect(screen.getByText('USD not included, no rate.')).toBeTruthy()
  })
})

describe('the chosen person', () => {
  it('is nobody at first', () => {
    render(page())
    expect(pane().textContent).toBe('Choose a person.')
  })

  it('shows the name and each balance in words', async () => {
    const user = userEvent.setup()
    render(page())
    await user.click(screen.getByRole('button', { name: /^Guests/ }))
    expect(screen.getByRole('heading', { name: 'Guests' })).toBeTruthy()
    expect(pane().textContent).toContain('Guests owes you 50.00 TMT')
    expect(pane().textContent).toContain('You owe Guests 20.00 USD')
  })

  it('follows the balances as they change', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(page())
    stored.balances = [{ ...ali, debt: -100 }]
    rerender(page())
    expect(pane().textContent).toContain('You owe Ali 1.00 TMT')
  })

  it('has the history as a table, newest first, with the balance after each', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    const table = within(screen.getByRole('table', { name: 'Debt transactions' }))
    expect(table.getAllByRole('row').map((row) => row.textContent)).toEqual([
      'DateWhatAmountNoteBalance after',
      '15 Dec 2026got back 200.00 TMT+200.00 TMTowes you 300.00 TMT',
      '1 Dec 2026lent 500.00 TMT−500.00 TMTfor the carowes you 500.00 TMT',
    ])
    expect(table.queryByRole('link')).toBeNull()
    expect(table.queryByRole('button')).toBeNull()
  })

  it('opens in People', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    const link = screen.getByRole('link', { name: 'Open in People' })
    expect(link.getAttribute('href')).toBe('/lists/people')
    await user.click(link)
    expect(openInPeople).toHaveBeenCalledWith('ali')
  })

  it('opens with the whole history at a balance of zero, though the list leaves them out', () => {
    useChosenPerson.setState({ chosen: 'oraz' })
    render(page())
    expect(rows().some((row) => row.textContent.includes('Oraz'))).toBe(false)
    expect(screen.getByRole('heading', { name: 'Oraz' })).toBeTruthy()
    expect(pane().textContent).toContain('Nothing owed')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('is nobody once the person is gone, as after a merge', () => {
    useChosenPerson.setState({ chosen: 'gone' })
    render(page())
    expect(pane().textContent).toBe('Choose a person.')
  })

  it('goes back to the list on the phone', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(screen.getByRole('button', { name: 'Debts' }))
    expect(pane().textContent).toBe('Choose a person.')
  })
})

function WithPaneKeys() {
  usePaneCommands()
  useShortcutListener('/debts')
  return page()
}

describe('the keyboard', () => {
  it('starts on the list and moves through it with the arrows', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    expect(hasFocus(rows()[0]!)).toBe(true)

    await user.keyboard('{ArrowDown}')
    expect(useChosenPerson.getState().chosen).toBe('guests')
    expect(hasFocus(rows()[1]!)).toBe(true)

    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(useChosenPerson.getState().chosen).toBe('merdan')
    await user.keyboard('{ArrowUp}')
    expect(useChosenPerson.getState().chosen).toBe('guests')
    expect(rows().map((row) => row.tabIndex)).toEqual([-1, 0, -1])
  })

  it('goes into the pane of the person with Enter, and back with the prefix', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    await user.keyboard('{Enter}')
    expect(useChosenPerson.getState().chosen).toBe('ali')
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)

    await user.keyboard('{Control>}b{/Control}1')
    expect(hasFocus(rows()[0]!)).toBe(true)
    await user.keyboard('{Enter}')
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)
  })

  it('starts in the pane of a person whom the list leaves out', () => {
    useChosenPerson.setState({ chosen: 'oraz' })
    render(<WithPaneKeys />)
    expect(hasFocus(screen.getByRole('heading', { name: 'Oraz' }))).toBe(true)
  })

  it('stays on the chosen person when the balance reaches zero', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(page())
    act(() => screen.getByRole('heading', { name: 'Ali' }).focus())
    stored.balances = guests
    rerender(page())
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)
    expect(pane().textContent).toContain('Nothing owed')
  })
})

import { act, cleanup, render, screen } from '@testing-library/react'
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
}))
const debtBalancesQuery = vi.hoisted(() => ({}))
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => (query === debtBalancesQuery ? stored.balances : stored.rates),
}))
vi.mock('@/db/debts', () => ({ debtBalancesQuery }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const ali = { personId: 'ali', name: 'Ali', currency: 'TMT', debt: 30_000 }
const guests = [
  { personId: 'guests', name: 'Guests', currency: 'TMT', debt: 5000 },
  { personId: 'guests', name: 'Guests', currency: 'USD', debt: -2000 },
]
const merdan = { personId: 'merdan', name: 'Merdan', currency: 'USD', debt: -10_000 }

beforeEach(() => {
  stored.balances = [merdan, ali, ...guests]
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
    const { container } = render(<DebtsPage />)
    expect(container.textContent).toBe('')
  })

  it('lists each person by name with every balance in words', () => {
    render(<DebtsPage />)
    expect(rows().map((row) => row.textContent)).toEqual([
      'Aliowes you 300.00 TMT',
      'Guestsowes you 50.00 TMTyou owe 20.00 USD',
      'Merdanyou owe 100.00 USD',
    ])
  })

  it('says how a debt starts', () => {
    render(<DebtsPage />)
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })

  it('says so when there is no balance', () => {
    stored.balances = []
    render(<DebtsPage />)
    expect(screen.getByText('Nobody owes you and you owe nobody.')).toBeTruthy()
    expect(rows()).toEqual([])
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })
})

describe('the totals', () => {
  it('adds each direction in the main currency', () => {
    render(<DebtsPage />)
    expect(total('Owed to you')).toBe('350.00 TMT')
    expect(total('Owed by you')).toBe('2,340.00 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('names a currency with no rate today', () => {
    stored.rates = []
    render(<DebtsPage />)
    expect(total('Owed by you')).toBe('0.00 TMT')
    expect(screen.getByText('USD not included, no rate.')).toBeTruthy()
  })
})

describe('the chosen person', () => {
  it('is nobody at first', () => {
    render(<DebtsPage />)
    expect(pane().textContent).toBe('Choose a person.')
  })

  it('shows the name and each balance in words', async () => {
    const user = userEvent.setup()
    render(<DebtsPage />)
    await user.click(screen.getByRole('button', { name: /^Guests/ }))
    expect(screen.getByRole('heading', { name: 'Guests' })).toBeTruthy()
    expect(pane().textContent).toContain('Guests owes you 50.00 TMT')
    expect(pane().textContent).toContain('You owe Guests 20.00 USD')
  })

  it('follows the balances as they change', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(<DebtsPage />)
    stored.balances = [{ ...ali, debt: -100 }]
    rerender(<DebtsPage />)
    expect(pane().textContent).toContain('You owe Ali 1.00 TMT')
  })

  it('goes back to the list on the phone', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(<DebtsPage />)
    await user.click(screen.getByRole('button', { name: 'Debts' }))
    expect(pane().textContent).toBe('Choose a person.')
  })
})

function WithPaneKeys() {
  usePaneCommands()
  useShortcutListener('/debts')
  return <DebtsPage />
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

  it('returns to the list when the chosen person has no balance any more', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(<DebtsPage />)
    act(() => screen.getByRole('heading', { name: 'Ali' }).focus())
    stored.balances = guests
    rerender(<DebtsPage />)
    expect(hasFocus(rows()[0]!)).toBe(true)
  })
})

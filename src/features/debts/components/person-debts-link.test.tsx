import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode, Ref } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useChosenPerson } from '../stores/chosen-person'
import { PersonDebtsLink } from './person-debts-link'

// The live queries need the real database, which cannot start under test.
const debtBalancesQuery = vi.hoisted(() => ({}))
const stored = vi.hoisted(() => ({ balances: [] as unknown[], transactions: [] as unknown[] }))
vi.mock('@/db/debts', () => ({ debtBalancesQuery, debtTransactionsQuery: () => ({}) }))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) =>
    query === debtBalancesQuery ? stored.balances : stored.transactions,
}))
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    ref,
    onClick,
    children,
  }: {
    to: string
    ref: Ref<HTMLAnchorElement>
    onClick: () => void
    children: ReactNode
  }) => (
    <a
      ref={ref}
      href={to}
      onClick={(event) => {
        event.preventDefault()
        onClick()
      }}
    >
      {children}
    </a>
  ),
}))

beforeEach(() => {
  stored.transactions = [{ id: 't1' }, { id: 't2' }]
  stored.balances = [
    { personId: 'ali', name: 'Ali', currency: 'TMT', debt: 5000 },
    { personId: 'guests', name: 'Guests', currency: 'TMT', debt: 700 },
    { personId: 'ali', name: 'Ali', currency: 'USD', debt: -2000 },
  ]
  useChosenPerson.setState({ chosen: undefined })
  // The link stands in the form of the person, where its key belongs.
  usePaneStore.setState({ activeName: 'form' })
})
afterEach(cleanup)

it('has a line per balance of the person and opens them on the Debts page', async () => {
  const user = userEvent.setup()
  render(<PersonDebtsLink personId="ali" />)
  const link = screen.getByRole('link')
  expect(link.textContent).toBe('owes you 50.00 TMTyou owe 20.00 USD')
  expect(link.getAttribute('href')).toBe('/debts')
  await user.click(link)
  expect(useChosenPerson.getState().chosen).toBe('ali')
})

it('says that nothing is owed when every balance is zero', () => {
  render(<PersonDebtsLink personId="oraz" />)
  expect(screen.getByRole('link').textContent).toBe('Nothing owed')
})

it('is not there for a person with no debt transaction', () => {
  stored.transactions = []
  render(<PersonDebtsLink personId="wife" />)
  expect(screen.queryByRole('link')).toBeNull()
})

function Page() {
  useShortcutListener('/lists/people')
  return <PersonDebtsLink personId="ali" />
}

it('opens them with prefix j too', async () => {
  const user = userEvent.setup()
  render(<Page />)
  await user.keyboard('{Control>}b{/Control}j')
  expect(useChosenPerson.getState().chosen).toBe('ali')
})

import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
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
  Link: ({ to, onClick, children }: { to: string; onClick: () => void; children: ReactNode }) => (
    <a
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

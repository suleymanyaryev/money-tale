import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useDebtsCommands } from './commands'
import { useBalanceForm } from './stores/balance-form'
import { useChosenPerson } from './stores/chosen-person'

const route = vi.hoisted(() => ({ pathname: '/debts' }))
const debtBalancesQuery = vi.hoisted(() => ({}))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
const balances = [
  { personId: 'ali', name: 'Ali', currency: 'TMT', debt: 300 },
  { personId: 'guests', name: 'Guests', currency: 'TMT', debt: 100 },
  { personId: 'guests', name: 'Guests', currency: 'USD', debt: -200 },
]
const wallets = [{ id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 }]
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => (query === debtBalancesQuery ? balances : wallets),
}))
vi.mock('@/db/debts', () => ({ debtBalancesQuery }))
vi.mock('@/db/wallets', () => ({ walletsQuery: {} }))

beforeEach(() => {
  route.pathname = '/debts'
  useChosenPerson.setState({ chosen: undefined })
  useBalanceForm.setState({ open: undefined })
})
afterEach(cleanup)

const forgiveCommand = () => {
  renderHook(() => useDebtsCommands())
  return allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'Forgive the rest',
  )
}

it('forgives the first balance of the chosen person on the f key', () => {
  useChosenPerson.setState({ chosen: 'guests' })
  const command = forgiveCommand()
  expect(command).toMatchObject({
    shortcut: 'prefix f',
    shortcutPage: '/debts',
    usable: true,
  })
  command?.run()
  expect(useBalanceForm.getState().open).toEqual({
    form: 'forgive',
    personId: 'guests',
    currency: 'TMT',
  })
})

it.each([undefined, 'oraz'])('cannot be used while the chosen person is %s', (chosen) => {
  useChosenPerson.setState({ chosen })
  expect(forgiveCommand()?.usable).toBe(false)
})

it('cannot be used on other pages', () => {
  route.pathname = '/settings'
  useChosenPerson.setState({ chosen: 'ali' })
  expect(forgiveCommand()?.usable).toBe(false)
})

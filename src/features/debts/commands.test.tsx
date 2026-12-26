import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore, prefixCommands } from '@/shared/commands/commands'
import { useDebtsCommands } from './commands'
import { useChosenPerson } from './stores/chosen-person'
import { useOpenForm } from './stores/open-form'

const route = vi.hoisted(() => ({ pathname: '/debts' }))
const debtBalancesQuery = vi.hoisted(() => ({}))
const peopleQuery = vi.hoisted(() => ({}))
const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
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
const people = [{ id: 'ali' }, { id: 'guests' }, { id: 'settled' }]
const wallets = [{ id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 }]
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => {
    if (query === peopleQuery) {
      return people
    }
    return query === debtBalancesQuery ? balances : wallets
  },
}))
vi.mock('@/db/debts', () => ({ debtBalancesQuery }))
vi.mock('@/db/people', () => ({ peopleQuery }))
vi.mock('@/db/wallets', () => ({ walletsQuery: {} }))

beforeEach(() => {
  route.pathname = '/debts'
  useChosenPerson.setState({ chosen: undefined })
  useOpenForm.setState({ open: undefined })
})
afterEach(cleanup)

const find = (name: string) => {
  renderHook(() => useDebtsCommands())
  return allCommands(useCommandStore.getState().groups).find(({ title }) => title === name)
}
const forgiveCommand = () => find('Forgive the rest')

it('forgives the first balance of the chosen person on the f key', () => {
  useChosenPerson.setState({ chosen: 'guests' })
  const command = forgiveCommand()
  expect(command).toMatchObject({
    shortcut: 'prefix f',
    shortcutPage: '/debts',
    usable: true,
  })
  command?.run()
  expect(useOpenForm.getState().open).toEqual({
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

it('opens the chosen person in People on the j key, also one who owes nothing now', () => {
  useChosenPerson.setState({ chosen: 'settled' })
  const command = find('Open the person in People')
  expect(command).toMatchObject({ shortcut: 'prefix j', shortcutPage: '/debts', usable: true })
  command?.run()
  expect(navigate).toHaveBeenCalledWith({ to: '/lists/people', search: { person: 'settled' } })
})

it('has nobody to open in People without a chosen person who is there', () => {
  expect(find('Open the person in People')?.usable).toBe(false)
  cleanup()
  useChosenPerson.setState({ chosen: 'gone' })
  expect(find('Open the person in People')?.usable).toBe(false)
})

/** The keys after the prefix there, which alone go by the active pane. */
const keysIn = (pane: string | undefined) =>
  prefixCommands(useCommandStore.getState().groups, '/debts', pane).map(({ title }) => title)

it('has the keys of the chosen person in the list and in the form alone', () => {
  useChosenPerson.setState({ chosen: 'ali' })
  renderHook(() => useDebtsCommands())
  const keys = ['Settle debt', 'Forgive the rest', 'Open the person in People']
  expect(keysIn('list')).toEqual(keys)
  expect(keysIn('form')).toEqual(keys)
  expect(keysIn('other')).toEqual([])
})

it('lists the key that opens the debts of a person on the People tab', () => {
  expect(find('Open the debts of the person')).toMatchObject({
    shortcut: 'prefix j',
    shortcutPage: '/lists/people',
    usable: false,
  })
})

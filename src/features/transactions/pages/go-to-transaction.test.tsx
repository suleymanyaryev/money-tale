import {
  change,
  chips,
  focused,
  listed,
  open,
  prefix,
  search,
  setUpPage,
  shownDetails,
  stored,
  tearDownPage,
} from './search-page-setup'
import { act, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useList } from '../stores/list'
import { goToTransaction } from '../utils/go-to-transaction'

beforeEach(setUpPage)
afterEach(tearDownPage)

const airport = { id: 'airport', date: '2026-10-05', walletId: 'cash' }

type Router = Awaited<ReturnType<typeof open>>['router']

const go = (router: Router) => act(() => goToTransaction(router.navigate, airport))

async function expectAirport(router: Router) {
  await waitFor(() => expect(shownDetails()).toBeTruthy())
  expect(router.state.location).toMatchObject({ pathname: '/', search: {} })
  expect(listed()).toEqual(['airport'])
  expect(useList.getState()).toMatchObject({ chosen: 'airport', month: '2026-10' })
  expect(chips()).toEqual([])
}

it('shows the month of the transaction, with its row and its details, from another page', async () => {
  const { router } = await open('/wallets')
  await go(router)
  await expectAirport(router)
  expect(focused()).toBe('transaction-airport')
  expect(router.history).toHaveLength(2)
})

it('ends a search that is on first', async () => {
  const { router } = await open('/?category=old-gym')
  expect(listed()).toEqual(['gym'])
  await go(router)
  await expectAirport(router)
})

it('ends a search that was left on, with its half typed line holding the cursor', async () => {
  const { router } = await search('/taxi gym')
  await act(() => router.navigate({ to: '/wallets' }))
  await go(router)
  await expectAirport(router)
  expect(focused()).toBe('transaction-airport')
})

it('takes the place of the advanced search that was open', async () => {
  const { user, router } = await open()
  await user.keyboard(`${prefix}\\`)
  await act(() => router.navigate({ to: '/wallets' }))
  await go(router)
  await expectAirport(router)
})

it('shows all wallets when the list was of another one, which would leave it out', async () => {
  stored.settings = { 'list-wallet': 'usd', 'add-pane-wallet': 'usd' }
  const { router } = await open('/wallets')
  await go(router)
  await expectAirport(router)
  expect(stored.settings).toEqual({ 'list-wallet': '', 'add-pane-wallet': 'usd' })
})

it('keeps the wallet of the list when the transaction is of it', async () => {
  stored.settings = { 'list-wallet': 'cash' }
  change('station', { date: '2026-10-06', walletId: 'usd' })
  const { router } = await open('/wallets')
  await go(router)
  await expectAirport(router)
  expect(stored.settings).toEqual({ 'list-wallet': 'cash' })
})

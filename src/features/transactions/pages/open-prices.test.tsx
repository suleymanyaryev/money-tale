import {
  focused,
  listed,
  open,
  prefix,
  row,
  setUpPage,
  stored,
  tearDownPage,
} from './search-page-setup'
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'

beforeEach(() => {
  setUpPage()
  stored.item = [{ id: 'cola', name: 'Cola' }]
  stored.rows = [
    row('new', '2026-12-17', 'new', { itemId: 'cola' }),
    row('pepsi', '2026-12-16', 'pepsi', { itemId: 'cola', productId: 'pepsi', shopId: 'shop' }),
    row('taxi', '2026-12-15', 'taxi'),
  ]
})
afterEach(tearDownPage)

type Page = Awaited<ReturnType<typeof open>>

const link = () => screen.queryByRole('link', { name: 'Price history' })
const rowOf = (id: string) =>
  screen.getAllByRole('button').find((button) => button.id === `transaction-${id}`)!

const expectPrices = (router: Page['router'], search: object) =>
  waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/prices', search }))

async function goBack({ router }: Page) {
  act(() => router.history.back())
  await waitFor(() => expect(listed()).toEqual(['new', 'pepsi', 'taxi']))
}

it('prefix h on a row opens the prices of its product, and Back comes to the row', async () => {
  const page = await open()
  await page.user.click(rowOf('pepsi'))
  await page.user.keyboard(`${prefix}h`)
  await expectPrices(page.router, { item: 'cola', product: 'pepsi' })
  expect(page.router.state.location.search).not.toHaveProperty('shop')
  expect(page.router.history).toHaveLength(2)

  await goBack(page)
  expect(focused()).toBe('transaction-pepsi')
})

it('does so for a row that has the keyboard and is not chosen', async () => {
  const page = await open()
  act(() => rowOf('new').focus())
  await page.user.keyboard(`${prefix}h`)
  await expectPrices(page.router, { item: 'cola' })

  await goBack(page)
  expect(focused()).toBe('transaction-new')
})

it('works from the details too', async () => {
  const page = await open()
  await page.user.click(rowOf('pepsi'))
  await page.user.keyboard('{Enter}')
  expect(within(screen.getByRole('grid', { name: 'Fields' })).getByText('Cola')).toBeTruthy()
  await page.user.keyboard(`${prefix}h`)
  await expectPrices(page.router, { item: 'cola', product: 'pepsi' })
})

it('does nothing on a row with no item, whose details have no link', async () => {
  const page = await open()
  await page.user.click(rowOf('taxi'))
  expect(link()).toBeNull()
  await page.user.keyboard(`${prefix}h`)
  expect(page.router.state.location.pathname).toBe('/')
})

it('has a link in the details that does the same, with its key while the app is armed', async () => {
  const page = await open()
  await page.user.click(rowOf('pepsi'))
  expect(link()!.textContent.trim()).toBe('Price history')
  act(() => useCommandStore.setState({ armed: true }))
  expect(link()!.textContent).toMatch(/H$/i)
  act(() => useCommandStore.setState({ armed: false }))

  await page.user.click(link()!)
  await expectPrices(page.router, { item: 'cola', product: 'pepsi' })
  expect(page.router.history).toHaveLength(2)
  await goBack(page)
  expect(focused()).toBe('transaction-pepsi')
})

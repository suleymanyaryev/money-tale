import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { ShopsPage } from './shops-page'
import { pick } from '@/shared/ui/test-pick'

const stored = vi.hoisted(() => ({
  entries: [
    { id: 'a', name: 'Alpha one', uses: 2, inHeader: 0 },
    { id: 'b', name: 'Beta', uses: 0, inHeader: 0 },
  ] as unknown[],
}))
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
    query.latestOf === undefined ? stored.entries : [],
}))
const save = vi.hoisted(() => vi.fn())
const merge = vi.hoisted(() => vi.fn())
const remove = vi.hoisted(() => vi.fn())
const restore = vi.hoisted(() => vi.fn())
vi.mock('@/db/shops', () => ({
  shopsUsesQuery: {},
  latestTransactionsOfShopQuery: (latestOf: string) => ({ latestOf }),
  saveShop: save,
  mergeShop: merge,
  deleteShop: remove,
  restoreShop: restore,
}))

beforeEach(() => {
  useChosenEntry.setState({ chosen: undefined })
  useUndoStore.setState({ message: undefined })
  save.mockReset().mockResolvedValue(undefined)
  merge.mockReset()
  remove.mockReset()
  restore.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const pane = () => screen.getByRole('region', { name: 'Shop' })
const message = () => useUndoStore.getState().message
const choose = (user: ReturnType<typeof userEvent.setup>, label: string) =>
  user.click(screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*\d+$`) }))

it('shows each shop as typed in the quick line, with the number of transactions', () => {
  render(<ShopsPage />)
  const rows = screen
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
  expect(rows).toEqual(['shop:Alpha_one2', 'shop:Beta0'])
})

it('renames with the trimmed name under its id', async () => {
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Beta')
  await user.type(within(pane()).getByLabelText('Name'), ' two{Enter}')
  expect(save).toHaveBeenCalledWith({ id: 'b', name: 'Beta two' })
})

it('merges into the kept shop and offers Undo that restores the link changes', async () => {
  const row = { id: 'b', name: 'Beta' }
  merge.mockResolvedValue({ row, moved: { transactions: ['x1'] } })
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Beta')
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  await pick(user, within(pane()).getByLabelText('Merge into'), 'Alpha one')
  await user.click(within(pane()).getByRole('button', { name: 'Merge into Alpha one' }))

  expect(merge).toHaveBeenCalledWith('b', 'a')
  await waitFor(() => expect(useChosenEntry.getState().chosen).toBe('a'))
  expect(message()?.text).toBe('“Beta” merged into “Alpha one”.')
  await message()?.action?.()
  expect(restore).toHaveBeenCalledWith(row, { transactions: ['x1'] })
})

it('deletes at once and offers Undo that puts the row back', async () => {
  const row = { id: 'b', name: 'Beta' }
  remove.mockResolvedValue(row)
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Beta')
  await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(message()?.text).toBe('Shop deleted.'))
  await message()?.action?.()
  expect(restore).toHaveBeenCalledWith(row)
})

it('does not offer Delete for a shop with transactions, and says why', async () => {
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Alpha_one')

  expect(within(pane()).queryByRole('button', { name: 'Delete' })).toBeNull()
  expect(within(pane()).getByText('Cannot be deleted while it has transactions.')).toBeTruthy()
})

const mergeButton = () => within(pane()).getByRole('button', { name: 'Merge' })
const mergeField = () => within(pane()).queryByLabelText('Merge into')

describe('"Merge into"', () => {
  it('closes on Cancel and gives the focus to Merge', async () => {
    const user = userEvent.setup()
    render(<ShopsPage />)
    await choose(user, 'shop:Beta')
    await user.click(mergeButton())
    expect(mergeField()).toHaveProperty('placeholder', 'Choose a shop')
    await user.click(within(pane()).getByRole('button', { name: 'Cancel' }))

    expect(mergeField()).toBeNull()
    expect(mergeButton().matches(':focus')).toBe(true)
  })

  it('is closed when another row is chosen, and the arrows stay in the list', async () => {
    const user = userEvent.setup()
    render(<ShopsPage />)
    await choose(user, 'shop:Beta')
    await user.click(mergeButton())
    await choose(user, 'shop:Alpha_one')
    expect(mergeField()).toBeNull()

    await user.keyboard('{ArrowDown}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Beta')
    expect(mergeField()).toBeNull()
    expect(screen.getByRole('button', { name: /^shop:Beta/ }).matches(':focus')).toBe(true)
  })
})

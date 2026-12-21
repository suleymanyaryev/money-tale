import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'
import { ShopsPage } from './shops-page'

const stored = vi.hoisted(() => ({
  entries: [
    { id: 'a', name: 'Alpha one', uses: 2 },
    { id: 'b', name: 'Beta', uses: 0 },
  ] as unknown[],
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
  useMergeSelect.setState({ entryId: undefined, focusRequest: 0 })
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
  merge.mockResolvedValue({ row, movedIds: ['t1'] })
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Beta')
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  await user.selectOptions(within(pane()).getByLabelText('Merge into'), 'Alpha one')
  await user.click(within(pane()).getByRole('button', { name: 'Merge into Alpha one' }))

  expect(merge).toHaveBeenCalledWith('b', 'a')
  await waitFor(() => expect(useChosenEntry.getState().chosen).toBe('a'))
  expect(message()?.text).toBe('“Beta” merged into “Alpha one”.')
  await message()?.undo?.()
  expect(restore).toHaveBeenCalledWith(row, ['t1'], undefined)
})

it('deletes at once and offers Undo that puts the row back', async () => {
  const row = { id: 'b', name: 'Beta' }
  remove.mockResolvedValue(row)
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Beta')
  await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(message()?.text).toBe('Shop deleted.'))
  await message()?.undo?.()
  expect(restore).toHaveBeenCalledWith(row)
})

it('says why a delete is refused', async () => {
  remove.mockRejectedValue(
    new IntegrityError('“Alpha one” has transactions. Merge it into another shop first.'),
  )
  const user = userEvent.setup()
  render(<ShopsPage />)
  await choose(user, 'shop:Alpha_one')
  await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

  await waitFor(() =>
    expect(message()?.text).toBe('“Alpha one” has transactions. Merge it into another shop first.'),
  )
})

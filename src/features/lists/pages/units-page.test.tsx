import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'
import { UnitsPage } from './units-page'

const stored = vi.hoisted(() => ({
  entries: [
    { id: 'pk', name: 'pak', uses: 0, builtIn: 0 },
    { id: 'pack', name: 'pack', uses: 2, builtIn: 0 },
    { id: 'kg', name: 'kg', uses: 5, builtIn: 1 },
    { id: 'g', name: 'g', uses: 0, builtIn: 1 },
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
vi.mock('@/db/units', () => ({
  unitsUsesQuery: {},
  latestTransactionsOfUnitQuery: (latestOf: string) => ({ latestOf }),
  saveUnit: save,
  mergeUnit: merge,
  deleteUnit: remove,
  restoreUnit: restore,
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

const pane = () => screen.getByRole('region', { name: 'Unit' })
const message = () => useUndoStore.getState().message
// A row's name is the unit, the mark of a measure and the number of uses.
const row = (label: string) =>
  screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*(Built in)?\s*\d+$`) })
const choose = (user: ReturnType<typeof userEvent.setup>, label: string) => user.click(row(label))

it('lists the measures first, marked "Built in", then the counted units, with the uses of each', () => {
  render(<UnitsPage />)
  const rows = screen
    .getAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
  expect(rows).toEqual(['gBuilt in0', 'kgBuilt in5', 'pack2', 'pak0'])
})

it('renames a counted unit with the trimmed name under its id', async () => {
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.type(within(pane()).getByLabelText('Name'), 'et {Enter}')
  expect(save).toHaveBeenCalledWith({ id: 'pk', name: 'paket' })
})

it('refuses a name of two words under the field', async () => {
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.type(within(pane()).getByLabelText('Name'), ' two{Enter}')
  expect(await within(pane()).findByText(/A unit name is one word/)).toBeTruthy()
  expect(save).not.toHaveBeenCalled()
})

it('shows a name that another unit has under the field', async () => {
  save.mockRejectedValue(new NameTakenError('Another unit already has this name.'))
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.type(within(pane()).getByLabelText('Name'), 's{Enter}')
  expect(await within(pane()).findByText('Another unit already has this name.')).toBeTruthy()
})

it('merges into another counted unit, never a measure, and offers Undo', async () => {
  const row = { id: 'pk', name: 'pak' }
  const moved = { keptId: 'pack', ids: [['t1'], []] }
  merge.mockResolvedValue({ row, moved })
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  const select = within(pane()).getByLabelText('Merge into')
  expect(
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Choose a unit', 'pack'])
  await user.selectOptions(select, 'pack')
  await user.click(within(pane()).getByRole('button', { name: 'Merge into pack' }))

  expect(merge).toHaveBeenCalledWith('pk', 'pack')
  await waitFor(() => expect(message()?.text).toBe('“pak” merged into “pack”.'))
  await message()?.undo?.()
  expect(restore).toHaveBeenCalledWith(row, moved)
})

it('deletes a unit nothing uses, with Undo', async () => {
  const row = { id: 'pk', name: 'pak' }
  remove.mockResolvedValue(row)
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(message()?.text).toBe('Unit deleted.'))
  await message()?.undo?.()
  expect(restore).toHaveBeenCalledWith(row)
})

it('does not offer Delete for a unit that only a product uses, and says why', async () => {
  stored.entries = [{ id: 'crate', name: 'crate', uses: 1, productUses: 1, builtIn: 0 }]
  const user = userEvent.setup()
  render(<UnitsPage />)
  await user.click(screen.getByRole('button', { name: /^crate/ }))
  expect(within(pane()).queryByRole('button', { name: 'Delete' })).toBeNull()
  expect(within(pane()).getByText('Cannot be deleted while a product uses it.')).toBeTruthy()
})

it('does not offer Delete for a unit in use, and says why', async () => {
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pack')
  expect(within(pane()).queryByRole('button', { name: 'Delete' })).toBeNull()
  expect(within(pane()).getByText('Cannot be deleted while it has transactions.')).toBeTruthy()
})

it.each(['kg', 'g'])('shows the measure %s read-only and offers nothing', async (name) => {
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, name)
  const field = within(pane()).getByLabelText('Name')
  expect(field).toHaveProperty('value', name)
  expect(field).toHaveProperty('readOnly', true)
  expect(within(pane()).getByText(/^Built in/)).toBeTruthy()
  expect(
    within(pane())
      .getAllByRole('button')
      .map((button) => button.textContent.trim()),
  ).toEqual(['Units'])
})

function WithKeys() {
  useShortcutListener('/lists/units')
  usePaneCommands()
  return <UnitsPage />
}

it('works by keyboard: the arrows choose, Enter goes to the name', async () => {
  const user = userEvent.setup()
  render(<WithKeys />)
  await choose(user, 'kg')
  await user.keyboard('{ArrowDown}')
  expect(row('pack').matches(':focus')).toBe(true)
  await user.keyboard('{Enter}')
  expect(within(pane()).getByLabelText('Name').matches(':focus')).toBe(true)
})

import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { UnitsPage } from './units-page'
import { describeMergeInto } from './test-merge-into'
import { offered, pick } from '@/shared/ui/test-pick'

const stored = vi.hoisted(() => ({
  entries: [
    { id: 'pk', name: 'pak', uses: 0, builtIn: 0 },
    { id: 'pack', name: 'pack', uses: 2, builtIn: 0 },
    { id: 'kg', name: 'kg', uses: 5, builtIn: 1 },
    { id: 'g', name: 'g', uses: 0, builtIn: 1 },
  ] as unknown[],
  /** Undefined while they are not read. */
  latest: [] as unknown[] | undefined,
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
    query.latestOf === undefined ? stored.entries : stored.latest,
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

const entries = stored.entries
beforeEach(() => {
  stored.latest = []
  stored.entries = entries
  useChosenEntry.setState({ chosen: undefined })
  useUndoStore.setState({ message: undefined })
  save.mockReset().mockResolvedValue(undefined)
  merge.mockReset()
  remove.mockReset()
  restore.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const pane = () => screen.getByRole('region', { name: 'Unit' })
const expectKept = (reason: string) => {
  const button = within(pane()).getByRole<HTMLButtonElement>('button', { name: 'Delete' })
  expect(button.disabled).toBe(true)
  expect(button.getAttribute('aria-describedby')).toBe(within(pane()).getByText(reason).id)
}
const message = () => useUndoStore.getState().message
// A row's name is the unit, the mark of a measure and the number of uses.
const row = (label: string) =>
  screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*(Built in)?\s*\d+$`) })
const choose = (user: ReturnType<typeof userEvent.setup>, label: string) => user.click(row(label))

it('says "a unit" where one is to be chosen', () => {
  render(<UnitsPage />)
  expect(screen.getByText('Choose a unit.')).toBeTruthy()
})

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
  expect(await within(pane()).findByText(/must be one word/)).toBeTruthy()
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
  const move = { keptId: 'pack', ids: [['t1'], []] }
  merge.mockResolvedValue({ row, move })
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  const select = within(pane()).getByLabelText('Merge into')
  expect(await offered(user, select)).toEqual(['pack'])
  await pick(user, select, 'pack')
  await user.click(within(pane()).getByRole('button', { name: 'Merge into pack' }))

  expect(merge).toHaveBeenCalledWith('pk', 'pack')
  await waitFor(() => expect(message()?.text).toBe('“pak” merged into “pack”.'))
  await message()?.action?.()
  expect(restore).toHaveBeenCalledWith(row, move)
})

it('deletes a unit nothing uses, with Undo', async () => {
  const row = { id: 'pk', name: 'pak' }
  remove.mockResolvedValue(row)
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pak')
  await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(message()?.text).toBe('Unit deleted.'))
  await message()?.action?.()
  expect(restore).toHaveBeenCalledWith(row)
})

it('dims Delete for a unit in use, and says why', async () => {
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'pack')
  expectKept('Cannot be deleted while it has transactions.')
})

it('dims Delete for a unit that a product uses, and says why', async () => {
  stored.entries = [{ id: 'box', name: 'box', uses: 1, productUses: 1, builtIn: 0 }]
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'box')
  expectKept('Cannot be deleted while a product uses it.')
})

it('shows only the heading of the latest transactions of a measure until they are read', async () => {
  stored.latest = undefined
  const user = userEvent.setup()
  render(<UnitsPage />)
  await choose(user, 'kg')

  expect(within(pane()).getByRole('heading', { name: 'Latest transactions' })).toBeTruthy()
  expect(within(pane()).queryByText(/^None/)).toBeNull()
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

describeMergeInto({
  Page: UnitsPage,
  region: 'Unit',
  placeholder: 'Choose a unit',
  row: 'pak',
  above: 'pack',
  name: 'pak',
})

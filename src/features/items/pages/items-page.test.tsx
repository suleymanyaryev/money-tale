import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import type { ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { useMergeSelect } from '../stores/merge-select'
import { ItemsPage } from './items-page'

// The live query needs the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ items: undefined as unknown[] | undefined }))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.items }))
const saveItem = vi.hoisted(() => vi.fn())
const mergeItem = vi.hoisted(() => vi.fn())
const deleteItem = vi.hoisted(() => vi.fn())
const restoreItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({ itemsQuery: {}, saveItem, mergeItem, deleteItem, restoreItem }))

const item = (id: string, name: string, parentId: string | null = null): ItemRow => ({
  id,
  name,
  parentId,
})

beforeEach(() => {
  stored.items = [
    item('potato', 'potato'),
    item('labneh', 'Labneh cheese', 'cheese'),
    item('cheese', 'Cheese'),
    item('apple', 'Apple'),
  ]
  useChosenItem.setState({ chosen: undefined })
  useMergeSelect.setState({ itemId: undefined, focusRequest: 0 })
  useUndoStore.setState({ message: undefined })
  saveItem.mockReset().mockResolvedValue(undefined)
  mergeItem.mockReset()
  deleteItem.mockReset()
  restoreItem.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const rows = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
const pane = () => screen.getByRole('region', { name: 'Item' })
const message = () => useUndoStore.getState().message

describe('the list', () => {
  it('shows nothing until the database has answered', () => {
    stored.items = undefined
    const { container } = render(<ItemsPage />)
    expect(container.textContent).toBe('')
  })

  it('shows each parent followed by its children, sorted by name without regard to case', () => {
    render(<ItemsPage />)
    expect(rows()).toEqual(['Apple', 'Cheese', 'Labneh cheese', 'potato'])
  })

  it('says where items come from when there are none', () => {
    stored.items = []
    render(<ItemsPage />)
    expect(screen.getByText('No items yet')).toBeTruthy()
    expect(rows()).toEqual([])
  })

  it('shows the item of a click in the pane, and Up and Down choose', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Cheese' }))
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Cheese')

    await user.keyboard('{ArrowDown}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Labneh cheese')
    expect(screen.getByRole('button', { name: 'Labneh cheese' }).matches(':focus')).toBe(true)
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Apple')
    await user.keyboard('{ArrowUp}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Apple')
  })

  it('asks to choose an item while none is chosen', () => {
    render(<ItemsPage />)
    expect(screen.getByText('Choose an item.')).toBeTruthy()
  })

  it('no longer shows an item that was deleted in another tab', () => {
    useChosenItem.setState({ chosen: 'gone' })
    render(<ItemsPage />)
    expect(screen.getByText('Choose an item.')).toBeTruthy()
  })
})

describe('renaming and moving', () => {
  it('saves the trimmed name under the item id, keeping its parent', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Labneh cheese' }))
    await user.clear(within(pane()).getByLabelText('Name'))
    await user.type(within(pane()).getByLabelText('Name'), ' Labneh{Enter}')

    expect(saveItem).toHaveBeenCalledWith({ id: 'labneh', name: 'Labneh', parentId: 'cheese' })
  })

  it('asks for a name and does not save an empty one', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    await user.clear(within(pane()).getByLabelText('Name'))
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Type a name.')).toBeTruthy()
    expect(saveItem).not.toHaveBeenCalled()
  })

  it('shows a name another item has under the Name field', async () => {
    saveItem.mockRejectedValue(new NameTakenError('Another item already has this name.'))
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    await user.type(within(pane()).getByLabelText('Name'), 's{Enter}')

    expect(await screen.findByText('Another item already has this name.')).toBeTruthy()
  })

  it('shows another refusal as an alert', async () => {
    saveItem.mockRejectedValue(new IntegrityError('The parent no longer exists.'))
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The parent no longer exists.')
  })

  it('offers no parent but the top-level items other than itself', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    const options = within(within(pane()).getByLabelText('Parent'))
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(options).toEqual(['None (top level)', 'Cheese', 'potato'])
  })

  it('puts an item under a parent', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    await user.selectOptions(within(pane()).getByLabelText('Parent'), 'Cheese')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    expect(saveItem).toHaveBeenCalledWith({ id: 'apple', name: 'Apple', parentId: 'cheese' })
  })

  it('does not let an item with children go under another, and says why', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Cheese' }))

    expect(within(pane()).getByLabelText('Parent')).toHaveProperty('disabled', true)
    expect(within(pane()).getByText(/has items under it/)).toBeTruthy()
  })
})

const choose = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }))

const merge = async (user: ReturnType<typeof userEvent.setup>, into: string) => {
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  const select = within(pane()).getByLabelText('Merge into')
  await user.selectOptions(select, within(select).getByRole('option', { name: into }))
  await user.click(within(pane()).getByRole('button', { name: `Merge into ${into}` }))
}

describe('merging', () => {
  it('merges into the kept item, chooses it and offers Undo that puts the row back', async () => {
    const removed = item('apple', 'Apple')
    mergeItem.mockResolvedValue({ row: removed, movedIds: ['t1', 't2'] })
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await merge(user, 'potato')

    expect(mergeItem).toHaveBeenCalledWith('apple', 'potato')
    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('potato'))
    expect(message()?.text).toBe('“Apple” merged into “potato”.')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    await message()?.undo?.()
    expect(restoreItem).toHaveBeenCalledWith(removed, ['t1', 't2'])
  })

  it('names a child by its parent in the select', async () => {
    mergeItem.mockResolvedValue({ row: item('apple', 'Apple'), movedIds: [] })
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await merge(user, 'Cheese / Labneh cheese')
    expect(mergeItem).toHaveBeenCalledWith('apple', 'labneh')
  })

  it('says why a merge is refused and keeps the item chosen', async () => {
    mergeItem.mockRejectedValue(
      new IntegrityError('“Cheese” has items under it. Move or merge its children first.'),
    )
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Cheese')
    await merge(user, 'Apple')

    await waitFor(() =>
      expect(message()?.text).toBe(
        '“Cheese” has items under it. Move or merge its children first.',
      ),
    )
    expect(useChosenItem.getState().chosen).toBe('cheese')
  })

  it('says why the undo is refused', async () => {
    mergeItem.mockResolvedValue({ row: item('apple', 'Apple'), movedIds: ['t1'] })
    restoreItem.mockRejectedValue(new NameTakenError('Another item already has this name.'))
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await merge(user, 'potato')
    await waitFor(() => expect(message()?.undo).toBeDefined())
    await message()?.undo?.()

    expect(message()).toEqual({
      text: 'Not undone. Another item already has this name.',
      undo: undefined,
    })
  })
})

const pressDelete = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(within(pane()).getByRole('button', { name: 'Delete' }))

describe('deleting', () => {
  it('deletes at once, no longer shows the item and offers Undo that puts the row back', async () => {
    const row = item('apple', 'Apple')
    deleteItem.mockResolvedValue(row)
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await pressDelete(user)

    expect(deleteItem).toHaveBeenCalledWith('apple')
    await waitFor(() => expect(message()?.text).toBe('Item deleted.'))
    expect(useChosenItem.getState().chosen).toBeUndefined()
    await message()?.undo?.()
    expect(restoreItem).toHaveBeenCalledWith(row)
  })

  it('says why a delete is refused and keeps the item chosen', async () => {
    deleteItem.mockRejectedValue(
      new IntegrityError('“Apple” has transactions. Merge it into another item first.'),
    )
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await pressDelete(user)

    await waitFor(() =>
      expect(message()?.text).toBe('“Apple” has transactions. Merge it into another item first.'),
    )
    expect(useChosenItem.getState().chosen).toBe('apple')
  })

  it('says why the undo is refused', async () => {
    deleteItem.mockResolvedValue(item('apple', 'Apple'))
    restoreItem.mockRejectedValue(new IntegrityError('The parent no longer exists.'))
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await pressDelete(user)
    await waitFor(() => expect(message()?.undo).toBeDefined())
    await message()?.undo?.()

    expect(message()?.text).toBe('Not undone. The parent no longer exists.')
  })
})

function WithPaneKeys() {
  usePaneCommands()
  useShortcutListener('/items')
  return <ItemsPage />
}

const prefix = (user: ReturnType<typeof userEvent.setup>, key: string) =>
  user.keyboard(`{Control>}b{/Control}${key}`)
// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element
const nameField = () => within(pane()).getByLabelText('Name')
const badge = (number: string) => screen.getByText(number, { selector: '[data-pane] > span' })

describe('panes', () => {
  it('opens in the list on the first item, and moves into its form with Enter', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    expect(hasFocus(screen.getByRole('button', { name: 'Apple' }))).toBe(true)

    await user.keyboard('{ArrowDown}{Enter}')
    expect(useChosenItem.getState().chosen).toBe('cheese')
    expect(hasFocus(nameField())).toBe(true)
  })

  it('makes the list one Tab stop, which the arrows move through', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)

    await user.tab()
    expect(hasFocus(screen.getByRole('button', { name: 'Apple' }))).toBe(true)
    await user.keyboard('{ArrowDown}')
    await user.tab()
    expect(hasFocus(screen.getByRole('button', { name: 'Cheese' }))).toBe(true)
  })

  it('moves between the list and the form with prefix 1 and prefix 2', async () => {
    useChosenItem.setState({ chosen: 'potato' })
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    expect(hasFocus(screen.getByRole('button', { name: 'potato' }))).toBe(true)

    await prefix(user, '2')
    expect(hasFocus(nameField())).toBe(true)
    await user.tab()
    await prefix(user, '1')
    expect(hasFocus(screen.getByRole('button', { name: 'potato' }))).toBe(true)
    await prefix(user, '2')
    const parent = within(pane()).getByLabelText('Parent')
    expect(hasFocus(parent)).toBe(true)
  })

  it('shows pane 2 dimmed with no item chosen, where prefix 2 does nothing', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)

    await user.keyboard('{Control>}b{/Control}')
    expect(badge('2').className).toContain('border-dashed')
    await user.keyboard('2')
    expect(hasFocus(screen.getByRole('button', { name: 'Apple' }))).toBe(true)
  })
})

import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import type { ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { useItemsCommands } from '../commands'
import { ItemsPage } from './items-page'
import { setLeavingPage } from '@/shared/ui/leaving-page'
import { offered, pick } from '@/shared/ui/test-pick'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: '/items', state: { __TSR_key: 'entry' } } }),
}))
// The live query needs the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  items: undefined as unknown[] | undefined,
  products: [] as unknown[],
  uses: { hasTransactions: 0, hasProducts: 0 },
  listeners: new Set<() => void>(),
  units: [
    { id: 'kg', name: 'kg' },
    { id: 'u1', name: 'pack' },
  ],
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: ({ of }: { of: 'items' | 'products' | 'units' }) =>
    useSyncExternalStore(
      (listener) => {
        stored.listeners.add(listener)
        return () => stored.listeners.delete(listener)
      },
      () => stored[of],
    ),
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && [stored.uses],
    isCurrent: true,
  }),
}))
const saveItem = vi.hoisted(() => vi.fn())
const mergeItem = vi.hoisted(() => vi.fn())
const deleteItem = vi.hoisted(() => vi.fn())
const restoreItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({
  itemsQuery: { of: 'items' },
  itemUsesQuery: () => ({}),
  saveItem,
  mergeItem,
  deleteItem,
  restoreItem,
}))
vi.mock('@/db/units', () => ({ unitsQuery: { of: 'units' } }))
const saveProduct = vi.hoisted(() => vi.fn())
const mergeProduct = vi.hoisted(() => vi.fn())
const deleteProduct = vi.hoisted(() => vi.fn())
const restoreProduct = vi.hoisted(() => vi.fn())
vi.mock('@/db/products', () => ({
  productsUsesQuery: { of: 'products' },
  saveProduct,
  mergeProduct,
  deleteProduct,
  restoreProduct,
}))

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
  stored.products = []
  stored.uses = { hasTransactions: 0, hasProducts: 0 }
  useChosenItem.setState(useChosenItem.getInitialState())
  useUndoStore.setState({ message: undefined })
  setLeavingPage(false)
  navigate.mockReset()
  saveItem.mockReset().mockResolvedValue(undefined)
  mergeItem.mockReset()
  deleteItem.mockReset()
  restoreItem.mockReset().mockResolvedValue(undefined)
  saveProduct.mockReset().mockResolvedValue(undefined)
  mergeProduct.mockReset()
  deleteProduct.mockReset()
  restoreProduct.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const rows = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
const pane = () => screen.getByRole('region', { name: 'Item' })
const emptyPane = () => within(pane()).getByText(/^Choose an item, or press/)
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
    expect(
      screen.getByText('No items yet. Add one with New, or type a line in Transactions.'),
    ).toBeTruthy()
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
    expect(emptyPane().textContent).toBe('Choose an item, or press Ctrl+B N to add one.')
  })

  it('no longer shows an item that was deleted in another tab', () => {
    useChosenItem.setState({ chosen: 'gone' })
    render(<ItemsPage />)
    expect(emptyPane()).toBeTruthy()
  })
})

it('opens the prices of the chosen item with the button of its pane', async () => {
  const user = userEvent.setup()
  render(<ItemsPage />)
  await user.click(screen.getByRole('button', { name: 'Cheese' }))
  await user.click(within(pane()).getByRole('button', { name: 'Price history' }))
  expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: '/prices', search: { item: 'cheese' } })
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
    const options = await offered(user, within(pane()).getByLabelText('Parent'))
    expect(options).toEqual(['None (top level)', 'Cheese', 'potato'])
  })

  it('puts an item under a parent', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    await pick(user, within(pane()).getByLabelText('Parent'), 'Cheese')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    expect(saveItem).toHaveBeenCalledWith({ id: 'apple', name: 'Apple', parentId: 'cheese' })
  })

  it('puts it there with the keyboard alone, by a part of the name', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Apple' }))
    within(pane()).getByLabelText('Name').focus()
    await user.keyboard('{Tab}hee{Tab}{Enter}')

    expect(saveItem).toHaveBeenCalledWith({ id: 'apple', name: 'Apple', parentId: 'cheese' })
  })

  it('does not let an item with children go under another, and says why', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: 'Cheese' }))

    expect(within(pane()).getByLabelText('Parent')).toHaveProperty('disabled', true)
    expect(within(pane()).getByText(/has items under it, so it cannot go under/)).toBeTruthy()
  })
})

const choose = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }))

const mergeButton = () => within(pane()).getByRole('button', { name: 'Merge' })
const openMerge = (user: ReturnType<typeof userEvent.setup>) => user.click(mergeButton())

const merge = async (user: ReturnType<typeof userEvent.setup>, into: string) => {
  await openMerge(user)
  await pick(user, within(pane()).getByLabelText('Merge into'), into)
  await user.click(within(pane()).getByRole('button', { name: `Merge into ${into}` }))
}

describe('merging', () => {
  it('merges into the kept item, chooses it and offers Undo that puts the row back', async () => {
    const removed = item('apple', 'Apple')
    mergeItem.mockResolvedValue({ row: removed, move: 'what moved' })
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await merge(user, 'potato')

    expect(mergeItem).toHaveBeenCalledWith('apple', 'potato')
    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('potato'))
    expect(message()?.text).toBe('“Apple” merged into “potato”.')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    await message()?.action?.()
    expect(restoreItem).toHaveBeenCalledWith(removed, 'what moved')
  })

  it('names a child by its parent in the select', async () => {
    mergeItem.mockResolvedValue({ row: item('apple', 'Apple'), move: 'what moved' })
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
    expect(within(pane()).getByLabelText('Merge into')).toHaveProperty('value', 'Apple')
  })

  it('closes "Merge into" on Cancel and gives the focus to Merge', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await openMerge(user)
    await user.click(within(pane()).getByRole('button', { name: 'Cancel' }))

    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    expect(hasFocus(mergeButton())).toBe(true)
  })

  it('closes "Merge into" when another item is chosen, and the arrows stay in the list', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await openMerge(user)
    await choose(user, 'Cheese')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()

    await user.keyboard('{ArrowUp}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Apple')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    expect(hasFocus(screen.getByRole('button', { name: 'Apple' }))).toBe(true)
  })

  it('has "Merge into" closed when the page is opened again, with the item still chosen', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<ItemsPage />)
    await choose(user, 'Apple')
    await openMerge(user)
    unmount()
    render(<ItemsPage />)

    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Apple')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
  })

  it('says why the undo is refused', async () => {
    mergeItem.mockResolvedValue({ row: item('apple', 'Apple'), move: 'what moved' })
    restoreItem.mockRejectedValue(new NameTakenError('Another item already has this name.'))
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Apple')
    await merge(user, 'potato')
    await waitFor(() => expect(message()?.action).toBeDefined())
    await message()?.action?.()

    expect(message()).toEqual({
      text: 'Not undone. Another item already has this name.',
      action: undefined,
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
    await message()?.action?.()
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
    await waitFor(() => expect(message()?.action).toBeDefined())
    await message()?.action?.()

    expect(message()?.text).toBe('Not undone. The parent no longer exists.')
  })
})

const product = (id: string, name: string, itemId: string, uses = 0) => ({
  id,
  name,
  itemId,
  uses,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
})

const openPotato = async () => {
  const user = userEvent.setup()
  render(<ItemsPage />)
  await user.click(screen.getByRole('button', { name: /^potato/ }))
  return user
}
const textbox = (label: string) => screen.getByRole<HTMLInputElement>('textbox', { name: label })
const press = (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }))

/**
 * The shell leaves the field with the keyboard, and the page is removed with its cells: at once, or
 * only after the cell has its answer, as for a page that still has to be loaded.
 */
const openPotatoAndLeave = async (label: string, text: string, removed: 'at once' | 'late') => {
  const user = userEvent.setup()
  const { unmount } = render(<ItemsPage />)
  await user.click(screen.getByRole('button', { name: /^potato/ }))
  await user.clear(textbox(label))
  await user.type(textbox(label), text)
  setLeavingPage(true)
  act(() => textbox(label).blur())
  if (removed === 'late') {
    await act(() => new Promise((resolve) => setTimeout(resolve)))
  }
  unmount()
}

describe('the products of an item', () => {
  beforeEach(() => {
    stored.products = [
      {
        ...product('lays', 'Lays', 'potato', 2),
        unitId: 'u1',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      },
      product('laus', 'Laus', 'potato'),
      product('gala', 'Gala', 'apple', 1),
    ]
  })

  it('are counted in the list, which has no rows for them', () => {
    render(<ItemsPage />)
    expect(rows()).toEqual(['Apple1 product', 'Cheese', 'Labneh cheese', 'potato2 products'])
  })

  it('are in a table of the pane with their usual unit and size and number of uses', async () => {
    await openPotato()
    const table = screen.getByRole('table', { name: 'Products of potato' })
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    expect(textbox('Name of Lays').value).toBe('Lays')
    expect(textbox('Usual unit and size of Lays').value).toBe('pack (3 kg)')
    expect(within(table).getByRole('cell', { name: /2$/ })).toBeTruthy()
    expect(textbox('Usual unit and size of Laus').value).toBe('')
  })

  it('has words in their place when there are none', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await choose(user, 'Cheese')
    expect(screen.queryByRole('table')).toBeNull()
    expect(within(pane()).getByText('No products. Add one with New product.')).toBeTruthy()
  })

  it('saves a name when its cell is left, and only when it changed', async () => {
    const user = await openPotato()
    await user.click(textbox('Name of Lays'))
    await user.tab()
    expect(saveProduct).not.toHaveBeenCalled()

    await user.type(textbox('Name of Lays'), ' salt')
    expect(saveProduct).not.toHaveBeenCalled()
    await user.tab()
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('lays', { name: 'Lays salt' })
  })

  it('keeps a refused name in its cell with the reason, until Esc brings the old one back', async () => {
    saveProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
    const user = await openPotato()
    await user.clear(textbox('Name of Laus'))
    await user.type(textbox('Name of Laus'), 'lays{Enter}')

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Another product already has this name.')
    expect(textbox('Name of Laus').value).toBe('lays')
    await user.keyboard('{Escape}')
    expect(textbox('Name of Laus').value).toBe('Laus')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  describe.each(['at once', 'late'] as const)(
    'with text typed in a cell when another page opens, and the page removed %s',
    (removed) => {
      it('says in a message why the name was refused', async () => {
        saveProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
        await openPotatoAndLeave('Name of Laus', 'lays', removed)
        await waitFor(() =>
          expect(message()).toEqual({ text: 'Another product already has this name.' }),
        )
      })

      it('saves the name and the usual unit and size, without a message', async () => {
        await openPotatoAndLeave('Name of Laus', 'Laus salt', removed)
        expect(saveProduct).toHaveBeenCalledExactlyOnceWith('laus', { name: 'Laus salt' })

        saveProduct.mockClear()
        await openPotatoAndLeave('Usual unit and size of Laus', 'pack', removed)
        await waitFor(() =>
          expect(saveProduct).toHaveBeenCalledExactlyOnceWith('laus', {
            unitId: 'u1',
            sizeQuantity: null,
            sizeUnitId: null,
          }),
        )
        expect(message()).toBeUndefined()
      })

      it('says why a unit that does not exist was refused, and offers nothing', async () => {
        await openPotatoAndLeave('Usual unit and size of Laus', 'crate', removed)
        await waitFor(() =>
          expect(message()).toEqual({
            text: 'The usual unit and size “crate” of Laus was not saved: no unit.',
          }),
        )
        expect(saveProduct).not.toHaveBeenCalled()
      })

      it('says that the usual unit and size could not be written, in the words of the write', async () => {
        saveProduct.mockRejectedValue(new Error('disk full'))
        await openPotatoAndLeave('Usual unit and size of Laus', 'pack', removed)
        await waitFor(() =>
          expect(message()).toEqual({ text: 'The product could not be saved. Try again.' }),
        )
      })
    },
  )

  it.each([
    ['Name of Laus', 'lays', 'Another product already has this name.'],
    [
      'Usual unit and size of Laus',
      'crate',
      'The usual unit and size “crate” of Laus was not saved: no unit.',
    ],
  ])(
    'says why again when the page goes after %s was left, as with the palette',
    async (label, text, why) => {
      saveProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
      const user = userEvent.setup()
      const { unmount } = render(<ItemsPage />)
      await user.click(screen.getByRole('button', { name: /^potato/ }))
      await user.clear(textbox(label))
      await user.type(textbox(label), text)
      await user.tab()
      await screen.findByRole('alert')
      expect(message()).toBeUndefined()

      setLeavingPage(true)
      unmount()
      expect(message()).toEqual({ text: why })
    },
  )

  it('says nothing when the page goes after a refused text was taken back', async () => {
    saveProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
    const user = userEvent.setup()
    const { unmount } = render(<ItemsPage />)
    await user.click(screen.getByRole('button', { name: /^potato/ }))
    await user.clear(textbox('Name of Laus'))
    await user.type(textbox('Name of Laus'), 'lays{Enter}')
    await screen.findByRole('alert')
    await user.keyboard('{Escape}')

    setLeavingPage(true)
    unmount()
    expect(message()).toBeUndefined()
  })

  it('saves the usual unit and size, and refuses a size on a measure', async () => {
    const user = await openPotato()
    await user.type(textbox('Usual unit and size of Laus'), 'pack (0.5 kg)')
    await user.tab()
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('laus', {
      unitId: 'u1',
      sizeQuantity: 500,
      sizeUnitId: 'kg',
    })

    await user.clear(textbox('Usual unit and size of Lays'))
    await user.type(textbox('Usual unit and size of Lays'), 'kg (3 kg){Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('only a counted unit has a size')
    expect(saveProduct).toHaveBeenCalledOnce()
  })

  it('moves a product to the item typed, by keyboard alone, and back with Undo', async () => {
    const user = await openPotato()
    screen.getByRole('button', { name: 'Move Lays' }).focus()
    await user.keyboard('{Enter}')
    await user.keyboard('chee{ArrowDown}{Enter}')

    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('lays', { itemId: 'labneh' })
    await waitFor(() => expect(message()?.text).toBe('“Lays” moved to “Labneh cheese”.'))
    await message()?.action?.()
    expect(saveProduct).toHaveBeenLastCalledWith('lays', { itemId: 'potato' })
  })

  it('does not move to an unknown item, and Esc goes back to the button', async () => {
    const user = await openPotato()
    await press(user, 'Move Lays')
    await user.keyboard('mango{Enter}')
    expect(screen.getByRole('alert').textContent).toBe('No other item “mango”.')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('textbox', { name: 'Move “Lays” to' })).toBeNull()
    expect(hasFocus(screen.getByRole('button', { name: 'Move Lays' }))).toBe(true)
    expect(saveProduct).not.toHaveBeenCalled()
  })

  it('merges into a product of another item, and back with Undo', async () => {
    const row = { id: 'lays', name: 'Lays' }
    mergeProduct.mockResolvedValue({ row, move: 'what moved' })
    const user = await openPotato()
    await press(user, 'Merge Lays')
    await user.keyboard('ga')
    await user.click(screen.getByRole('option', { name: /Gala.*Apple/ }))

    expect(mergeProduct).toHaveBeenCalledWith('lays', 'gala')
    await waitFor(() => expect(message()?.text).toBe('“Lays” merged into “Gala”.'))
    await message()?.action?.()
    expect(restoreProduct).toHaveBeenCalledWith(row, 'what moved')
  })

  it('deletes only a product with no transaction, and back with Undo', async () => {
    const row = { id: 'laus', name: 'Laus' }
    deleteProduct.mockResolvedValue(row)
    const user = await openPotato()
    expect(screen.getByRole('button', { name: 'Delete Lays' })).toHaveProperty('disabled', true)
    expect(screen.getByText(/cannot be deleted while a transaction uses it/)).toBeTruthy()

    await press(user, 'Delete Laus')
    expect(deleteProduct).toHaveBeenCalledWith('laus')
    await waitFor(() => expect(message()?.text).toBe('Product deleted.'))
    await message()?.action?.()
    expect(restoreProduct).toHaveBeenCalledWith(row)
  })

  it('keep their item from being deleted, with the reason', async () => {
    deleteItem.mockRejectedValue(
      new IntegrityError('“potato” has products. Move or merge them first.'),
    )
    const user = await openPotato()
    await pressDelete(user)
    await waitFor(() =>
      expect(message()?.text).toBe('“potato” has products. Move or merge them first.'),
    )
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

    // Round the pane, whose other stop is New.
    await user.tab()
    expect(hasFocus(newButton())).toBe(true)
    await user.tab()
    expect(hasFocus(screen.getByRole('button', { name: 'Apple' }))).toBe(true)
    await user.keyboard('{ArrowDown}')
    await user.tab()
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

/** The pane keys alone, beside a page that has its own listener. */
function PaneKeys() {
  usePaneCommands()
  return null
}

function WithItemKeys() {
  useItemsCommands()
  useShortcutListener('/items')
  return <ItemsPage />
}

const lettersOf = (name: string) =>
  screen.getByRole('button', { name }).textContent.replace(/^ *(Move|Merge|Delete) */, '')

describe('the keys of a product and of its item', () => {
  beforeEach(() => {
    stored.products = [product('lays', 'Lays', 'apple', 2), product('laus', 'Laus', 'apple')]
    useChosenItem.setState({ chosen: 'apple' })
    deleteProduct.mockResolvedValue({ id: 'laus', name: 'Laus' })
    deleteItem.mockResolvedValue({ id: 'apple', name: 'Apple' })
  })

  it('prefix x deletes the product while the keyboard is in its row, and the item otherwise', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.click(textbox('Name of Laus'))
    await prefix(user, 'x')
    expect(deleteProduct).toHaveBeenCalledExactlyOnceWith('laus')
    expect(deleteItem).not.toHaveBeenCalled()

    await user.click(nameField())
    await prefix(user, 'x')
    expect(deleteItem).toHaveBeenCalledExactlyOnceWith('apple')
    expect(deleteProduct).toHaveBeenCalledOnce()
  })

  it('prefix n saves what was typed in the cell of a product, which goes without being left', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.type(textbox('Name of Laus'), ' salt')

    await prefix(user, 'n')
    expect(within(pane()).getByRole('heading', { name: 'New item' })).toBeTruthy()
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('laus', { name: 'Laus salt' })
  })

  it('shows the keys of the chosen item in the list and in the form', async () => {
    const user = userEvent.setup()
    render(
      <>
        <WithItemKeys />
        <PaneKeys />
      </>,
    )

    for (const number of ['1', '2']) {
      await prefix(user, number)
      await user.keyboard('{Control>}b{/Control}')
      expect(['Merge', 'Delete'].map((name) => lettersOf(name))).toEqual(['M', 'X'])
      await user.keyboard('{Escape}')
    }
  })

  it('prefix x in the row of a used product deletes nothing', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.click(textbox('Name of Lays'))
    await prefix(user, 'x')
    expect(deleteProduct).not.toHaveBeenCalled()
    expect(deleteItem).not.toHaveBeenCalled()
  })

  it('prefix v and prefix m open the target of the product, one in place of the other', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.click(textbox('Name of Lays'))
    await prefix(user, 'v')
    expect(hasFocus(textbox('Move “Lays” to'))).toBe(true)
    await prefix(user, 'm')
    expect(hasFocus(textbox('Merge “Lays” into'))).toBe(true)
    // The keyboard is still in the row of the product, so this is no Delete of the item.
    await prefix(user, 'x')
    expect(deleteItem).not.toHaveBeenCalled()

    await user.click(nameField())
    await prefix(user, 'm')
    expect(hasFocus(screen.getByLabelText('Merge into'))).toBe(true)
  })

  it('shows the keys on the buttons of that product alone, or on those of the item', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.click(textbox('Name of Laus'))
    await user.keyboard('{Control>}b{/Control}')
    expect(['Move Laus', 'Merge Laus', 'Delete Laus'].map((name) => lettersOf(name))).toEqual([
      'V',
      'M',
      'X',
    ])
    expect(['Move Lays', 'Merge', 'Delete'].map((name) => lettersOf(name))).toEqual(['', '', ''])
    await user.keyboard('{Escape}')

    await user.click(nameField())
    await user.keyboard('{Control>}b{/Control}')
    expect(['Move Laus', 'Merge', 'Delete'].map((name) => lettersOf(name))).toEqual(['', 'M', 'X'])
    await user.keyboard('{Escape}')
  })
})

function WithPalette() {
  return (
    <>
      <WithItemKeys />
      <CommandPalette />
    </>
  )
}

const paletteField = () => screen.findByRole('combobox', { name: 'Search commands' })
const openPalette = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.keyboard('{Control>}k{/Control}')
  return paletteField()
}
const offeredCommands = async (user: ReturnType<typeof userEvent.setup>) => {
  await openPalette(user)
  return screen.getAllByRole('option').map((option) => option.textContent)
}
const runInPalette = async (user: ReturnType<typeof userEvent.setup>, search: string) => {
  await user.type(await openPalette(user), search)
  await user.keyboard('{Enter}')
}

describe('the palette opened from the row of a product', () => {
  beforeEach(() => {
    stored.products = [product('lays', 'Lays', 'apple', 2), product('laus', 'Laus', 'apple')]
    useChosenItem.setState({ chosen: 'apple' })
    useCommandStore.setState({ paletteOpen: false })
    deleteProduct.mockResolvedValue({ id: 'laus', name: 'Laus' })
  })

  it('offers the commands of the product, and not those of its item', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    const offers = await offeredCommands(user)
    expect(offers).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^Merge product/),
        expect.stringMatching(/^Delete product/),
        expect.stringMatching(/^Move product/),
      ]),
    )
    expect(offers.filter((title) => /(Merge|Delete) item/.test(title))).toEqual([])
  })

  it('offers no delete for a product that is used', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Lays'))
    const offers = await offeredCommands(user)
    expect(offers.filter((title) => title.includes('Delete'))).toEqual([])
    expect(offers.filter((title) => title.includes('Merge'))).toEqual([
      expect.stringMatching(/^Merge product/),
    ])
  })

  it('opens the target of the product for a merge and for a move', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    await runInPalette(user, 'merge')
    await waitFor(() => expect(hasFocus(textbox('Merge “Laus” into'))).toBe(true))

    await runInPalette(user, 'move')
    await waitFor(() => expect(hasFocus(textbox('Move “Laus” to'))).toBe(true))
  })

  it('deletes the product, and not its item', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    await runInPalette(user, 'delete')
    expect(deleteProduct).toHaveBeenCalledExactlyOnceWith('laus')
    expect(deleteItem).not.toHaveBeenCalled()
  })

  it('leaves the keys with the product when it closes without a choice', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    await openPalette(user)
    await user.keyboard('{Escape}')
    // Nothing has the keyboard now, and the pane gives it back to the row at the next key.
    await prefix(user, 'x')
    expect(deleteProduct).toHaveBeenCalledExactlyOnceWith('laus')
    expect(deleteItem).not.toHaveBeenCalled()
  })

  it('offers the commands of the item from its form, also after a row had the keyboard', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    await user.click(nameField())
    const offers = await offeredCommands(user)
    expect(offers).toEqual(expect.arrayContaining([expect.stringMatching(/^Merge item/)]))
    expect(offers.filter((title) => title.includes('product'))).toEqual([
      expect.stringMatching(/^New product/),
    ])
  })

  it('offers a merge and a delete of an item from the list and from its form', async () => {
    const user = userEvent.setup()
    render(<WithPalette />)
    const ofTheItem = [expect.stringMatching(/^Merge item/), expect.stringMatching(/^Delete item/)]
    await user.click(screen.getByRole('button', { name: /^potato/ }))
    expect(await offeredCommands(user)).toEqual(expect.arrayContaining(ofTheItem))
    await user.keyboard('{Escape}')

    await user.click(nameField())
    expect(await offeredCommands(user)).toEqual(expect.arrayContaining(ofTheItem))
  })

  it('gives the keys to the item when it closes and the form is clicked', async () => {
    deleteItem.mockResolvedValue({ id: 'apple', name: 'Apple' })
    const user = userEvent.setup()
    render(<WithPalette />)
    await user.click(textbox('Name of Laus'))
    await openPalette(user)
    await user.keyboard('{Escape}')
    // The row saw no blur: the palette had the keyboard, and nothing has it after Esc.
    await user.click(nameField())
    await prefix(user, 'x')
    expect(deleteItem).toHaveBeenCalledExactlyOnceWith('apple')
    expect(deleteProduct).not.toHaveBeenCalled()
  })
})

describe('an item that cannot be deleted', () => {
  it('keeps the key on its dimmed Delete, and prefix x does nothing', async () => {
    stored.uses = { hasTransactions: 1, hasProducts: 0 }
    useChosenItem.setState({ chosen: 'apple' })
    const user = userEvent.setup()
    render(<WithItemKeys />)

    await user.keyboard('{Control>}b{/Control}')
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', true)
    expect(lettersOf('Delete')).toBe('X')
    await user.keyboard('x')
    expect(deleteItem).not.toHaveBeenCalled()
  })

  it('shows no key on its Delete while the keyboard is in the row of a product', async () => {
    stored.products = [product('laus', 'Laus', 'apple')]
    stored.uses = { hasTransactions: 0, hasProducts: 1 }
    useChosenItem.setState({ chosen: 'apple' })
    const user = userEvent.setup()
    render(<WithItemKeys />)

    await user.click(textbox('Name of Laus'))
    await user.keyboard('{Control>}b{/Control}')
    expect(lettersOf('Delete Laus')).toBe('X')
    expect(lettersOf('Delete')).toBe('')
  })
})

const newButton = () => screen.getByRole('button', { name: /^New/ })
const parentField = () => within(pane()).getByLabelText<HTMLInputElement>('Parent')
const nameValue = () => within(pane()).getByLabelText<HTMLInputElement>('Name').value

/** The live query answers later than the write. */
const answerItems = (items: ItemRow[]) =>
  act(() => {
    stored.items = items
    for (const listener of stored.listeners) {
      listener()
    }
  })

/** As the database: the row is stored, and the live query has it at once. */
const storeOnSave = () =>
  saveItem.mockImplementation((draft: ItemRow) => {
    const id = draft.id ?? draft.name.toLowerCase()
    stored.items = [...(stored.items as ItemRow[]).filter((row) => row.id !== id), { ...draft, id }]
    return Promise.resolve(id)
  })

describe('a new item', () => {
  it('opens empty from the button, with the cursor in Name and nothing of a stored item', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.click(newButton())

    expect(within(pane()).getByRole('heading', { name: 'New item' })).toBeTruthy()
    expect(nameValue()).toBe('')
    expect(hasFocus(nameField())).toBe(true)
    expect(within(pane()).queryByText(/Products of/)).toBeNull()
    expect(
      within(pane())
        .getAllByRole('button')
        .map((button) => button.textContent)
        .filter((text) => /Add|Save|Merge|Delete|Cancel/.test(text)),
    ).toEqual(['Add item'])
  })

  it('opens with prefix n from the list and from the pane, and shows the key while armed', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await user.keyboard('{Control>}b{/Control}')
    expect(newButton().textContent).toMatch(/New *N$/)
    await user.keyboard('n')
    expect(hasFocus(nameField())).toBe(true)

    await choose(user, 'Apple')
    await user.click(nameField())
    await prefix(user, 'n')
    expect(within(pane()).getByRole('heading', { name: 'New item' })).toBeTruthy()
    expect(nameValue()).toBe('')
    expect(hasFocus(nameField())).toBe(true)
  })

  it('writes nothing until it is added, and choosing another item drops it', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.type(nameField(), 'Bever{Escape}')
    expect(nameValue()).toBe('Bever')
    await choose(user, 'Apple')
    expect(nameValue()).toBe('Apple')
    await prefix(user, 'n')

    expect(nameValue()).toBe('')
    expect(saveItem).not.toHaveBeenCalled()
  })

  it('keeps what was typed when prefix n is pressed again', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await choose(user, 'Labneh cheese')
    await prefix(user, 'n')
    await user.type(nameField(), 'Feta')
    await prefix(user, '1')
    await prefix(user, 'n')

    expect(nameValue()).toBe('Feta')
    expect(hasFocus(nameField())).toBe(true)
    expect(parentField().value).toBe('Cheese')
  })

  it('drops what was typed with Back, and when the page is left', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.type(nameField(), 'Feta')
    await user.click(within(pane()).getByRole('button', { name: 'Items' }))
    expect(emptyPane()).toBeTruthy()

    await prefix(user, 'n')
    expect(nameValue()).toBe('')
    await user.type(nameField(), 'Feta')
    unmount()
    render(<WithItemKeys />)
    expect(nameValue()).toBe('')
  })

  it('is added to an empty list with Enter and chosen, with the keyboard still in Name', async () => {
    stored.items = []
    storeOnSave()
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    const typedIn = nameField()
    await user.keyboard('Beverage{Enter}')

    expect(await within(pane()).findByRole('heading', { name: 'Beverage' })).toBeTruthy()
    expect(saveItem).toHaveBeenCalledExactlyOnceWith({ name: 'Beverage', parentId: null })
    expect(rows()).toEqual(['Beverage'])
    expect(useChosenItem.getState().chosen).toBe('beverage')
    expect(within(pane()).getByRole('heading', { name: 'Products of Beverage' })).toBeTruthy()
    // The very same field, as one that is replaced loses the letters typed meanwhile.
    expect(nameField()).toBe(typedIn)
    expect(hasFocus(typedIn)).toBe(true)
    expect(nameValue()).toBe('Beverage')
  })

  it('keeps its form while the list has not heard of it yet, and gives way once it is gone', async () => {
    const before = stored.items as ItemRow[]
    saveItem.mockResolvedValue('feta')
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await choose(user, 'Labneh cheese')
    await prefix(user, 'n')
    const typedIn = nameField()
    await user.keyboard('Feta{Enter}')
    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('feta'))

    expect(rows()).toHaveLength(before.length)
    expect(nameValue()).toBe('Feta')
    expect(parentField().value).toBe('Cheese')
    expect(hasFocus(typedIn)).toBe(true)
    await user.keyboard(' x')

    answerItems([...before, item('feta', 'Feta', 'cheese')])
    expect(within(pane()).getByRole('heading', { name: 'Products of Feta' })).toBeTruthy()
    expect(rows()).toHaveLength(before.length + 1)
    expect(nameField()).toBe(typedIn)
    expect(hasFocus(typedIn)).toBe(true)
    expect(nameValue()).toBe('Feta x')

    await user.keyboard('{Enter}')
    expect(saveItem).toHaveBeenLastCalledWith({ id: 'feta', name: 'Feta x', parentId: 'cheese' })

    // Deleted in another tab.
    answerItems(before)
    expect(emptyPane()).toBeTruthy()
  })

  it('is not added again by an Enter before the list has heard of it', async () => {
    saveItem.mockResolvedValue('feta')
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard('Feta{Enter}')
    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('feta'))
    await user.keyboard('{Enter}')

    await waitFor(() => expect(saveItem).toHaveBeenCalledTimes(2))
    expect(saveItem).toHaveBeenLastCalledWith({ id: 'feta', name: 'Feta', parentId: null })
    expect(nameValue()).toBe('Feta')
  })

  it('starts the next one in the family of the one just added, before the list has heard of it', async () => {
    saveItem.mockResolvedValue('feta')
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard('Feta')
    await pick(user, parentField(), 'Cheese')
    await user.click(within(pane()).getByRole('button', { name: 'Add item' }))
    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('feta'))
    await prefix(user, 'n')

    expect(nameValue()).toBe('')
    expect(parentField().value).toBe('Cheese')
  })

  it('keeps an edit of the added item when its row is clicked', async () => {
    storeOnSave()
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard('Feta{Enter}')
    await user.type(nameField(), ' x')
    await user.click(await screen.findByRole('button', { name: 'Feta' }))
    expect(nameValue()).toBe('Feta x')
  })

  it('offers the top level and every top-level item as its parent', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    expect(await offered(user, parentField())).toEqual([
      'None (top level)',
      'Apple',
      'Cheese',
      'potato',
    ])
  })

  it('goes under the parent picked, and the next one starts there and can leave it', async () => {
    stored.items = [item('beverage', 'Beverage')]
    storeOnSave()
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await choose(user, 'Beverage')
    await prefix(user, 'n')
    expect(parentField().value).toBe('None (top level)')
    await user.keyboard('Cola')
    await pick(user, parentField(), 'Beverage')
    await user.click(within(pane()).getByRole('button', { name: 'Add item' }))

    expect(saveItem).toHaveBeenLastCalledWith({ name: 'Cola', parentId: 'beverage' })
    expect(await within(pane()).findByRole('heading', { name: 'Cola' })).toBeTruthy()
    expect(rows()).toEqual(['Beverage', 'Cola'])
    expect(screen.getByRole('button', { name: 'Cola' }).className).toContain('pl-9')

    await prefix(user, 'n')
    expect(nameValue()).toBe('')
    expect(hasFocus(nameField())).toBe(true)
    expect(parentField().value).toBe('Beverage')
    await pick(user, parentField(), 'None (top level)')
    await user.type(nameField(), 'Tomato{Enter}')
    expect(saveItem).toHaveBeenLastCalledWith({ name: 'Tomato', parentId: null })
  })

  it.each([
    ['cola', 'Another item already has this name.'],
    ['pepsi', 'A product already has this name.'],
  ])('keeps the taken name %s with the reason under Name', async (name, reason) => {
    saveItem.mockRejectedValue(new NameTakenError(reason))
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard(name + '{Enter}')

    const shown = await screen.findByText(reason)
    expect(nameField().getAttribute('aria-describedby')).toBe(shown.id)
    expect(nameValue()).toBe(name)
    expect(useChosenItem.getState().chosen).toBe('new')
    await user.keyboard('s')
    expect(screen.queryByText(reason)).toBeNull()
  })

  it.each([
    ['', 'Type a name.'],
    ['olive_oil', 'An item name cannot have _ in it. Use a space.'],
  ])('refuses the name "%s" before anything is written', async (name, reason) => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard(name + '{Enter}')
    const shown = await screen.findByText(reason)
    expect(nameField().getAttribute('aria-describedby')).toBe(shown.id)
    expect(saveItem).not.toHaveBeenCalled()
  })

  it('takes no second Enter while the add runs', async () => {
    const saving = Promise.withResolvers<string>()
    saveItem.mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard('Feta{Enter}{Enter}')
    saving.resolve('feta')

    await waitFor(() => expect(useChosenItem.getState().chosen).toBe('feta'))
    expect(saveItem).toHaveBeenCalledOnce()
  })

  it.each([
    ['another item', false],
    ['another new form', true],
  ])('is not chosen over %s opened while the add ran', async (_, startsAgain) => {
    const saving = Promise.withResolvers<string>()
    saveItem.mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await user.keyboard('Feta{Enter}')
    await choose(user, 'Apple')
    if (startsAgain) {
      await prefix(user, 'n')
      await user.keyboard('Gouda')
    }
    await act(async () => {
      saving.resolve('feta')
      await saving.promise
    })

    expect(useChosenItem.getState().chosen).toBe(startsAgain ? 'new' : 'apple')
    expect(nameValue()).toBe(startsAgain ? 'Gouda' : 'Apple')
  })

  it('leaves the keys of a chosen item without effect while its form is open', async () => {
    const user = userEvent.setup()
    render(<WithItemKeys />)
    await prefix(user, 'n')
    await prefix(user, 'x')
    await prefix(user, 'm')
    expect(deleteItem).not.toHaveBeenCalled()
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
  })
})

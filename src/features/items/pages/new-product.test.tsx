import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usableCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { setLeavingPage } from '@/shared/ui/leaving-page'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useItemsCommands } from '../commands'
import { useChosenItem } from '../stores/chosen-item'
import { ItemsPage } from './items-page'

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: '/items', state: { __TSR_key: 'entry' } } }),
}))
// What the live queries have answered. A write reaches them only through `answer`, so every test
// sees the time in between.
const stored = vi.hoisted(() => ({
  items: [] as unknown[],
  products: [] as unknown[],
  units: [{ id: 'l', name: 'l' }],
  listeners: new Set<() => void>(),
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
  useLiveAnswer: () => ({ rows: [{ hasTransactions: 0, hasProducts: 0 }], isCurrent: true }),
}))
const saveItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({
  itemsQuery: { of: 'items' },
  itemUsesQuery: () => ({}),
  saveItem,
  mergeItem: vi.fn(),
  deleteItem: vi.fn(),
  restoreItem: vi.fn(),
}))
vi.mock('@/db/units', () => ({ unitsQuery: { of: 'units' }, addUnit: vi.fn() }))
const addProduct = vi.hoisted(() => vi.fn())
vi.mock('@/db/products', () => ({
  productsUsesQuery: { of: 'products' },
  addProduct,
  saveProduct: vi.fn(),
  mergeProduct: vi.fn(),
  deleteProduct: vi.fn(),
  restoreProduct: vi.fn(),
}))

const product = (id: string, name: string) => ({
  id,
  name,
  itemId: 'cola',
  uses: 0,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
})
const pepsi = product('pepsi', 'Pepsi 0.5l')

beforeEach(() => {
  stored.items = [
    { id: 'beverage', name: 'Beverage', parentId: null },
    { id: 'cola', name: 'Cola', parentId: 'beverage' },
  ]
  stored.products = [product('fanta', 'Fanta')]
  useChosenItem.setState({ ...useChosenItem.getInitialState(), chosen: 'cola' })
  useUndoStore.setState({ message: undefined })
  setLeavingPage(false)
  addProduct.mockReset().mockResolvedValue({ id: 'pepsi' })
  saveItem.mockReset().mockResolvedValue('juice')
})
afterEach(cleanup)

function Page() {
  useItemsCommands()
  usePaneCommands()
  useShortcutListener('/items')
  return <ItemsPage />
}

const answer = (changes: Partial<Pick<typeof stored, 'items' | 'products'>>) =>
  act(() => {
    Object.assign(stored, changes)
    for (const listener of stored.listeners) {
      listener()
    }
  })
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)))

const open = () => {
  const user = userEvent.setup()
  const { unmount } = render(<Page />)
  return { user, unmount }
}
const arm = (user: UserEvent) => user.keyboard('{Control>}b{/Control}')
const prefix = async (user: UserEvent, key: string) => {
  await arm(user)
  await user.keyboard(key)
}
const pane = () => screen.getByRole('region', { name: 'Item' })
const button = () => within(pane()).getByRole('button', { name: 'New product' })
const queryRow = () =>
  screen.queryByRole<HTMLInputElement>('textbox', { name: 'Name of the new product' })
const row = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name of the new product' })
const textbox = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const unitCell = () => textbox('Usual unit and size of Pepsi 0.5l')
const itemRow = (name: RegExp) =>
  within(screen.getByRole('region', { name: 'Items' })).getByRole('button', { name })
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element
const message = () => useUndoStore.getState().message?.text

describe('the empty row of a new product', () => {
  it('opens from the button, as the last row, with the keyboard in its name', async () => {
    const { user } = open()
    expect(queryRow()).toBeNull()
    await user.click(button())

    expect(hasFocus(row())).toBe(true)
    expect(row().value).toBe('')
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(within(rows.at(-1)!).getByRole('textbox')).toBe(row())
    expect(addProduct).not.toHaveBeenCalled()
  })

  it('is written with Enter, and the keyboard goes to the unit cell once the product is there', async () => {
    const { user } = open()
    await user.click(button())
    const typedIn = row()
    await user.keyboard('Pepsi 0.5l{Enter}')
    await settle()

    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pepsi 0.5l', itemId: 'cola' })
    // The product is not listed yet, and nothing has taken the keyboard away.
    expect(row()).toBe(typedIn)
    expect(hasFocus(typedIn)).toBe(true)

    answer({ products: [...stored.products, pepsi] })
    expect(hasFocus(unitCell())).toBe(true)
    expect(queryRow()).toBeNull()
    expect(itemRow(/^Cola/).textContent).toBe('Cola2 products')
    expect(addProduct).toHaveBeenCalledOnce()
  })
})

const offered = () =>
  usableCommands(useCommandStore.getState().groups).some(({ title }) => title === 'New product')

describe('prefix p', () => {
  it.each(['1', '2'])('opens the row from pane %s, and shows while armed', async (number) => {
    const { user } = open()
    await prefix(user, number)
    await arm(user)
    expect(button().textContent).toMatch(/New product *P$/)
    await user.keyboard('p')
    expect(hasFocus(row())).toBe(true)
  })

  it('goes back to the open row and keeps its text', async () => {
    addProduct.mockRejectedValue(new NameTakenError('An item already has this name.'))
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Beverage')
    await prefix(user, '1')
    await screen.findByRole('alert')
    await prefix(user, 'p')
    expect(hasFocus(row())).toBe(true)
    expect(row().value).toBe('Beverage')
  })

  it('does nothing with no item chosen, nor in the form of a new item', async () => {
    useChosenItem.setState({ chosen: undefined })
    const { user } = open()
    expect(offered()).toBe(false)
    await prefix(user, 'p')
    expect(queryRow()).toBeNull()

    await prefix(user, 'n')
    expect(offered()).toBe(false)
    await prefix(user, 'p')
    expect(queryRow()).toBeNull()

    await user.click(itemRow(/^Cola/))
    expect(offered()).toBe(true)
    expect(queryRow()).toBeNull()
  })

  it('works for an item just added once the list has heard of it', async () => {
    const { user } = open()
    await prefix(user, 'n')
    await user.keyboard('Juice{Enter}')
    await settle()
    expect(offered()).toBe(false)

    answer({ items: [...stored.items, { id: 'juice', name: 'Juice', parentId: 'beverage' }] })
    expect(within(pane()).getByRole('heading', { name: 'Products of Juice' })).toBeTruthy()
    await prefix(user, 'p')
    expect(hasFocus(row())).toBe(true)
    await user.keyboard('Pago{Enter}')
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pago', itemId: 'juice' })
  })
})

describe('leaving the row', () => {
  it('with a name writes it, and leaves the keyboard where it was put', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l')
    await user.click(textbox('Name of Fanta'))
    await settle()
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pepsi 0.5l', itemId: 'cola' })

    answer({ products: [...stored.products, pepsi] })
    expect(unitCell()).toBeTruthy()
    expect(queryRow()).toBeNull()
    expect(hasFocus(textbox('Name of Fanta'))).toBe(true)
  })

  it('with Tab writes it too, also right after Enter, and only once', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l{Enter}{Tab}')
    await settle()
    answer({ products: [...stored.products, pepsi] })
    expect(addProduct).toHaveBeenCalledOnce()
    expect(queryRow()).toBeNull()
    expect(hasFocus(unitCell())).toBe(false)
    expect(hasFocus(document.body)).toBe(false)
  })

  it('empty removes it and writes nothing', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.click(textbox('Name of Fanta'))
    expect(queryRow()).toBeNull()
    expect(hasFocus(textbox('Name of Fanta'))).toBe(true)
    expect(addProduct).not.toHaveBeenCalled()
  })

  it.each([
    ['ends outside the window', (at: HTMLElement) => fireEvent.mouseUp(at.ownerDocument)],
    ['is cancelled', (at: HTMLElement) => fireEvent.pointerCancel(at)],
    ['opens the context menu', (at: HTMLElement) => fireEvent.contextMenu(at)],
  ])('empty by a press removes it only once the press %s', async (_, end) => {
    const { user } = open()
    await prefix(user, 'p')
    const other = textbox('Name of Fanta')
    await user.pointer({ keys: '[MouseLeft>]', target: other })
    await settle()
    expect(hasFocus(other)).toBe(true)
    expect(queryRow()).toBeTruthy()

    end(other)
    await settle()
    expect(queryRow()).toBeNull()
  })

  it('with a taken name for another item says why it was not added', async () => {
    addProduct.mockRejectedValue(new NameTakenError('An item already has this name.'))
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('beverage')
    await user.click(itemRow(/^Beverage/))
    await settle()
    expect(queryRow()).toBeNull()
    expect(message()).toBe('An item already has this name.')
  })

  it('with prefix n writes the name under the item it was typed for', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l')
    await prefix(user, 'n')
    await settle()
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pepsi 0.5l', itemId: 'cola' })
    expect(within(pane()).getByRole('heading', { name: 'New item' })).toBeTruthy()
    expect(hasFocus(textbox('Name'))).toBe(true)
    expect(message()).toBeUndefined()
  })

  it('with prefix n says why a taken name was not added, and writes no empty one', async () => {
    addProduct.mockRejectedValue(new NameTakenError('An item already has this name.'))
    const { user } = open()
    await prefix(user, 'p')
    await prefix(user, 'n')
    expect(addProduct).not.toHaveBeenCalled()

    await user.click(itemRow(/^Cola/))
    await prefix(user, 'p')
    await user.keyboard('beverage')
    await prefix(user, 'n')
    await settle()
    expect(message()).toBe('An item already has this name.')
    expect(hasFocus(textbox('Name'))).toBe(true)
  })

  it.each(['', 'Pepsi'])(
    'with Escape on “%s” writes nothing and stays in the pane',
    async (text) => {
      const { user } = open()
      await prefix(user, 'p')
      await user.keyboard(text + '{Escape}')
      expect(queryRow()).toBeNull()
      expect(hasFocus(button())).toBe(true)
      expect(addProduct).not.toHaveBeenCalled()

      await prefix(user, 'p')
      expect(row().value).toBe('')
    },
  )

  it('with the whole window keeps it as it is', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pep')
    // The field stays the active element of a window that loses the focus.
    act(() => {
      row().dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    })
    expect(row().value).toBe('Pep')
    expect(addProduct).not.toHaveBeenCalled()
  })

  it('for another item closes it, and writes the name under the item it was typed for', async () => {
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l')
    await user.click(itemRow(/^Beverage/))
    await settle()
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pepsi 0.5l', itemId: 'cola' })
    expect(queryRow()).toBeNull()

    answer({ products: [...stored.products, pepsi] })
    expect(hasFocus(itemRow(/^Beverage/))).toBe(true)
    await user.click(itemRow(/^Cola/))
    expect(queryRow()).toBeNull()
  })

  it('for another page closes it', async () => {
    const { user, unmount } = open()
    await prefix(user, 'p')
    await user.keyboard('Pep')
    unmount()
    render(<Page />)
    expect(queryRow()).toBeNull()
  })

  it('for another page, once the shell has left it, adds the product and closes it', async () => {
    const { user, unmount } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l')
    act(() => row().blur())
    unmount()

    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'Pepsi 0.5l', itemId: 'cola' })
    await settle()
    render(<Page />)
    expect(queryRow()).toBeNull()
    expect(message()).toBeUndefined()
  })

  it('for another page says in a message why the name was refused', async () => {
    addProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
    const { user, unmount } = open()
    await prefix(user, 'p')
    await user.keyboard('Fanta')
    act(() => row().blur())
    unmount()

    await waitFor(() => expect(message()).toBe('Another product already has this name.'))
    render(<Page />)
    expect(queryRow()).toBeNull()
  })

  it('for another page after the refusal was shown says it again in a message', async () => {
    addProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
    const { user, unmount } = open()
    await prefix(user, 'p')
    await user.keyboard('Fanta{Enter}')
    await screen.findByText('Another product already has this name.')
    expect(message()).toBeUndefined()

    setLeavingPage(true)
    unmount()
    expect(message()).toBe('Another product already has this name.')
  })

  it('for a page that still loads says it too, with the row still there', async () => {
    addProduct.mockRejectedValue(new NameTakenError('Another product already has this name.'))
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Fanta')
    setLeavingPage(true)
    act(() => row().blur())

    await waitFor(() => expect(message()).toBe('Another product already has this name.'))
  })
})

describe('the write', () => {
  it.each([
    ['PEPSI', 'Another product already has this name.'],
    ['beverage', 'An item already has this name.'],
  ])('keeps the taken name %s with the reason under it, until it is edited', async (name, why) => {
    addProduct.mockRejectedValue(new NameTakenError(why))
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard(name + '{Enter}')

    const reason = await screen.findByRole('alert')
    expect(reason.textContent).toBe(why)
    expect(row().getAttribute('aria-describedby')).toBe(reason.id)
    expect(row().value).toBe(name)
    expect(hasFocus(row())).toBe(true)
    expect(message()).toBeUndefined()
    await user.keyboard('s')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(row().value).toBe(name + 's')
  })

  it('says so when it fails with no reason', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    addProduct.mockRejectedValue(new Error('disk'))
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi{Enter}')
    const reason = await screen.findByRole('alert')
    expect(reason.textContent).toBe('The product could not be added. Try again.')
  })

  it('runs once for two Enters, also until the product is listed', async () => {
    const saving = Promise.withResolvers<{ id: string }>()
    addProduct.mockReturnValue(saving.promise)
    const { user } = open()
    await prefix(user, 'p')
    await user.keyboard('Pepsi 0.5l{Enter}{Enter}')
    saving.resolve({ id: 'pepsi' })
    await settle()
    await user.keyboard('{Enter}')
    expect(addProduct).toHaveBeenCalledOnce()
  })

  it('leaves an empty row when the next one was asked for meanwhile', async () => {
    const { user } = open()
    await user.click(button())
    await user.keyboard('Pepsi 0.5l')
    await user.click(button())
    await settle()
    answer({ products: [...stored.products, pepsi] })

    expect(unitCell()).toBeTruthy()
    expect(row().value).toBe('')
    expect(hasFocus(row())).toBe(true)
    await user.keyboard('Mirinda{Enter}')
    expect(addProduct).toHaveBeenLastCalledWith({ name: 'Mirinda', itemId: 'cola' })
  })
})

it('shows the table with only the empty row for an item with no products', async () => {
  stored.products = []
  const { user } = open()
  expect(within(pane()).getByText('No products. Add one with New product.')).toBeTruthy()
  await user.click(button())
  expect(within(screen.getByRole('table')).getAllByRole('textbox')).toEqual([row()])
  expect(screen.queryByText('No products. Add one with New product.')).toBeNull()
  await user.keyboard('{Escape}')
  expect(within(pane()).getByText('No products. Add one with New product.')).toBeTruthy()
})

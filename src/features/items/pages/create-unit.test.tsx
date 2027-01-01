import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { UnitAndSize } from '@/shared/quantity/quantity'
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
  units: [] as { id: string; name: string }[],
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: ({ of }: { of: 'items' | 'products' | 'units' }) => stored[of],
  useLiveAnswer: () => ({ rows: [{ hasTransactions: 0, hasProducts: 1 }], isCurrent: true }),
}))
vi.mock('@/db/items', () => ({
  itemsQuery: { of: 'items' },
  itemUsesQuery: () => ({}),
  addItem: vi.fn(),
  saveItem: vi.fn(),
  mergeItem: vi.fn(),
  deleteItem: vi.fn(),
  restoreItem: vi.fn(),
}))
const addUnit = vi.hoisted(() => vi.fn())
vi.mock('@/db/units', () => ({ unitsQuery: { of: 'units' }, addUnit }))
const saveProduct = vi.hoisted(() => vi.fn())
vi.mock('@/db/products', () => ({
  productsUsesQuery: { of: 'products' },
  addProduct: vi.fn(),
  saveProduct,
  mergeProduct: vi.fn(),
  deleteProduct: vi.fn(),
  restoreProduct: vi.fn(),
}))

const none: UnitAndSize = { unitId: null, sizeQuantity: null, sizeUnitId: null }
const pepsi = (usual = none) => ({
  id: 'pepsi',
  name: 'Pepsi 0.5l',
  itemId: 'cola',
  uses: 0,
  ...usual,
})
const bottleOfHalf = { unitId: 'unit-bottle', sizeQuantity: 500, sizeUnitId: 'l' }

beforeEach(() => {
  stored.items = [{ id: 'cola', name: 'Cola', parentId: null }]
  stored.products = [pepsi()]
  stored.units = [
    { id: 'l', name: 'l' },
    { id: 'kg', name: 'kg' },
    { id: 'tin', name: 'tin' },
  ]
  useChosenItem.setState({ chosen: 'cola' })
  addUnit
    .mockReset()
    .mockImplementation((name: string) =>
      Promise.resolve({ id: `unit-${name}`, name, created_at: '', updated_at: '' }),
    )
  saveProduct.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const cell = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: 'Usual unit and size of Pepsi 0.5l' })
const nameCell = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name of Pepsi 0.5l' })
const create = (name: string) => screen.findByRole('button', { name: `Create unit “${name}”` })
const offer = () => screen.queryByRole('button', { name: /^Create unit/ })
const reason = () => screen.queryByRole('alert')?.textContent
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element

const typeUnit = async (text: string) => {
  const user = userEvent.setup()
  const { rerender } = render(<ItemsPage />)
  await user.type(cell(), text)
  await user.keyboard('{Enter}')
  const answer = (usual: UnitAndSize, ...units: string[]) => {
    stored.products = [pepsi(usual)]
    stored.units = [...stored.units, ...units.map((name) => ({ id: `unit-${name}`, name }))]
    rerender(<ItemsPage />)
  }
  return { user, answer }
}
const pressByKeyboard = async (user: UserEvent, name: string) => {
  const button = await create(name)
  await user.tab()
  expect(hasFocus(button)).toBe(true)
  await user.keyboard('{Enter}')
}

describe('a unit that does not exist, typed in the unit cell of a product', () => {
  it('is offered under the reason, and the text stays', async () => {
    await typeUnit('bottle (0.5 l)')

    expect(await create('bottle')).toBeTruthy()
    expect(reason()).toBe('no unit')
    expect(cell().value).toBe('bottle (0.5 l)')
    expect(addUnit).not.toHaveBeenCalled()
    expect(saveProduct).not.toHaveBeenCalled()
  })

  it('is made and saved with the size by a click', async () => {
    const { user, answer } = await typeUnit('bottle (0.5 l)')
    await user.click(await create('bottle'))

    await waitFor(() => expect(offer()).toBeNull())
    expect(reason()).toBeUndefined()
    expect(addUnit).toHaveBeenCalledExactlyOnceWith('bottle')
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('pepsi', bottleOfHalf)
    answer(bottleOfHalf, 'bottle')
    expect(cell().value).toBe('bottle (0.5 l)')
  })

  it('is made by keyboard alone, which ends in the cell', async () => {
    const { user } = await typeUnit('bottle (0.5 l)')
    await pressByKeyboard(user, 'bottle')

    await waitFor(() => expect(offer()).toBeNull())
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('pepsi', bottleOfHalf)
    expect(hasFocus(cell())).toBe(true)
  })

  it('is still offered after the cell was left', async () => {
    const { user } = await typeUnit('bottle')
    await create('bottle')
    await user.click(nameCell())

    expect(await create('bottle')).toBeTruthy()
    expect(reason()).toBe('no unit')
  })

  it('is offered when the cell is left without Enter', async () => {
    const user = userEvent.setup()
    render(<ItemsPage />)
    await user.type(cell(), 'bottle')
    await user.click(nameCell())
    expect(await create('bottle')).toBeTruthy()
  })

  it('is saved with no size when none was typed', async () => {
    const { user } = await typeUnit('bottle')
    await user.click(await create('bottle'))
    await waitFor(() =>
      expect(saveProduct).toHaveBeenCalledExactlyOnceWith('pepsi', {
        ...none,
        unitId: 'unit-bottle',
      }),
    )
  })

  it('is offered when it is the unit of the size', async () => {
    const { user } = await typeUnit('tin (40 item)')
    expect(await create('item')).toBeTruthy()
    expect(reason()).toBe('no unit “item”')
    await user.click(await create('item'))
    await waitFor(() =>
      expect(saveProduct).toHaveBeenCalledExactlyOnceWith('pepsi', {
        unitId: 'tin',
        sizeQuantity: 40_000,
        sizeUnitId: 'unit-item',
      }),
    )
  })

  it('is offered before the missing unit of its size, also while the units answer late', async () => {
    const { user } = await typeUnit('pack (40 item)')
    await pressByKeyboard(user, 'pack')

    const second = await create('item')
    expect(addUnit.mock.calls).toEqual([['pack']])
    expect(saveProduct).not.toHaveBeenCalled()
    expect(reason()).toBe('no unit “item”')
    expect(hasFocus(second)).toBe(true)

    await user.keyboard('{Enter}')
    await waitFor(() => expect(offer()).toBeNull())
    expect(addUnit.mock.calls).toEqual([['pack'], ['item']])
    expect(saveProduct).toHaveBeenCalledExactlyOnceWith('pepsi', {
      unitId: 'unit-pack',
      sizeQuantity: 40_000,
      sizeUnitId: 'unit-item',
    })
    expect(hasFocus(cell())).toBe(true)
  })

  it('is made once when the button is pressed twice', async () => {
    const added = Promise.withResolvers<{ id: string; name: string }>()
    addUnit.mockReturnValue(added.promise)
    const { user } = await typeUnit('bottle')
    const button = await create('bottle')
    await user.dblClick(button)
    added.resolve({ id: 'unit-bottle', name: 'bottle' })
    await waitFor(() => expect(offer()).toBeNull())
    expect(addUnit).toHaveBeenCalledOnce()
    expect(reason()).toBeUndefined()
  })

  it('leaves letters typed while it is made, and no offer for the old text', async () => {
    const added = Promise.withResolvers<{ id: string; name: string }>()
    addUnit.mockReturnValue(added.promise)
    const { user } = await typeUnit('pack (40 item)')
    await user.click(await create('pack'))
    await user.type(cell(), 's')
    added.resolve({ id: 'unit-pack', name: 'pack' })
    await new Promise((resolve) => setTimeout(resolve))

    expect(cell().value).toBe('pack (40 item)s')
    expect(offer()).toBeNull()
    expect(reason()).toBeUndefined()
  })
})

describe('what is refused with no offer', () => {
  it.each([
    ['bot:le', 'no unit'],
    ['tin (3 b;x)', 'no unit “b;x”'],
    ['two words', 'not a unit, such as pack (3 kg)'],
    ['3kg', 'not a unit, such as pack (3 kg)'],
    ['kg (3 l)', 'only a counted unit has a size'],
    ['tin (3)', 'not a unit, such as pack (3 kg)'],
    ['tin (3 kg', 'not a unit, such as pack (3 kg)'],
  ])('%s', async (text, why) => {
    await typeUnit(text)
    await waitFor(() => expect(reason()).toBe(why))
    expect(offer()).toBeNull()
  })

  it.each([
    ['editing', 's', 'bottles'],
    ['Escape', '{Escape}', ''],
  ])('goes with its reason on %s', async (_, keys, left) => {
    const { user } = await typeUnit('bottle')
    await create('bottle')
    await user.keyboard(keys)

    expect(offer()).toBeNull()
    expect(reason()).toBeUndefined()
    expect(cell().value).toBe(left)
  })

  it('says why the unit was not added, and saves nothing', async () => {
    addUnit.mockRejectedValue(new NameTakenError('Another unit already has this name.'))
    const { user } = await typeUnit('bottle')
    await pressByKeyboard(user, 'bottle')

    await waitFor(() => expect(reason()).toBe('Another unit already has this name.'))
    expect(offer()).toBeNull()
    expect(cell().value).toBe('bottle')
    expect(hasFocus(cell())).toBe(true)
    expect(saveProduct).not.toHaveBeenCalled()
  })

  it('says why the product was not saved once the unit is made', async () => {
    saveProduct.mockRejectedValue(new IntegrityError('The product no longer exists.'))
    const { user } = await typeUnit('bottle')
    await user.click(await create('bottle'))

    await waitFor(() => expect(reason()).toBe('The product no longer exists.'))
    expect(offer()).toBeNull()
    expect(addUnit).toHaveBeenCalledOnce()
  })
})

describe('like before', () => {
  it('saves a known unit at once, and an empty text clears it', async () => {
    const { user, answer } = await typeUnit('TIN')
    await waitFor(() =>
      expect(saveProduct).toHaveBeenLastCalledWith('pepsi', { ...none, unitId: 'tin' }),
    )
    answer({ ...none, unitId: 'tin' })
    expect(within(screen.getByRole('table')).getByDisplayValue('tin')).toBeTruthy()

    await user.clear(cell())
    await user.tab()
    await waitFor(() => expect(saveProduct).toHaveBeenLastCalledWith('pepsi', none))
    expect(addUnit).not.toHaveBeenCalled()
  })
})

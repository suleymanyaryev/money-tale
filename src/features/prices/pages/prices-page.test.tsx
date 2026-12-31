import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { asPhone } from '@/shared/ui/test-phone'
import { offered, pick, shownIn } from '@/shared/ui/test-pick'
import type { PriceChart } from '../components/price-chart'
import type { Purchase } from '../logic/purchase'
import { barePurchase } from '../logic/purchase-fixture'
import { readSearch } from '../logic/read-search'
import { PricesPage } from './prices-page'

interface Stored {
  purchases: Purchase[]
  items: { id: string; name: string; parentId: string | null }[]
  /** Whether the read of the purchases has not answered its last query. */
  late: boolean
  itemsLate: boolean
  unitsLate: boolean
}
const useStored = create<Stored>(() => ({
  purchases: [],
  items: [],
  late: false,
  itemsLate: false,
  unitsLate: false,
}))
const answered = vi.hoisted((): { rows: unknown } => ({ rows: undefined }))
const goToTransaction = vi.hoisted(() => vi.fn())

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/prices', () => ({ itemPurchasesQuery: (itemIds: string[]) => itemIds }))
vi.mock('@/db/use-live-query', async () => {
  const { itemsQuery } = await import('@/db/items')
  return {
    // The rows of the last query stay until the new one is answered, as in the app.
    useLiveAnswer: (itemIds: string[] | undefined) => {
      const { purchases, late } = useStored()
      if (!itemIds) {
        return { rows: undefined, isCurrent: true }
      }
      if (!late) {
        answered.rows = purchases.filter(({ itemId }) => itemIds.includes(itemId))
      }
      return { rows: answered.rows, isCurrent: !late }
    },
    useLiveQuery: (query: unknown) => {
      const { items, itemsLate, unitsLate } = useStored()
      if (query === itemsQuery) {
        return itemsLate ? undefined : items
      }
      return unitsLate ? undefined : ['bottle', 'l', 'kg'].map((name) => ({ id: name, name }))
    },
  }
})
// The chart draws nothing where nothing has a size.
vi.mock('../components/price-chart', () => ({
  PriceChart: ({ points }: ComponentProps<typeof PriceChart>) => (
    <div role="application" tabIndex={0}>
      {points.map(({ price }) => price).join(' ')}
    </div>
  ),
}))
vi.mock('@/features/transactions', () => ({ goToTransaction }))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const newest: Purchase = {
  ...barePurchase,
  id: 'newest',
  date: '2026-12-12',
  walletId: 'card',
  amount: -2000,
  priceBeforeDiscount: -2400,
  quantity: 4000,
  unitId: 'bottle',
  sizeQuantity: 500,
  sizeUnitId: 'l',
  shopName: 'Kamil market',
  productName: 'Pepsi 0.5l',
}
const older: Purchase = { ...barePurchase, id: 'older', date: '2025-11-02', unitId: 'l' }
const oldest: Purchase = { ...older, id: 'oldest', date: '2025-10-01' }
const potato: Purchase = { ...barePurchase, id: 'potato', itemId: 'potato', unitId: 'kg' }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 12) })
  answered.rows = undefined
  goToTransaction.mockClear()
  useStored.setState({
    purchases: [oldest, newest, older, potato],
    items: [
      { id: 'cola', name: 'Cola', parentId: null },
      { id: 'potato', name: 'Potato', parentId: null },
    ],
    late: false,
    itemsLate: false,
    unitsLate: false,
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

async function open(...entries: string[]) {
  const root = createRootRoute({ component: Outlet })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/items',
        component: () => <h1>Items</h1>,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/prices',
        validateSearch: readSearch,
        component: PricesPage,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: entries }),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())
  return router
}

const rows = () =>
  screen.queryAllByRole('listitem').map(({ textContent }) => textContent.replaceAll(/\s+/g, ' '))
const units = () => screen.queryAllByRole<HTMLInputElement>('radio')
const unitNames = () => units().map((unit) => unit.labels![0]!.textContent)
const chosenUnit = () => unitNames()[units().findIndex(({ checked }) => checked)]
const caption = () =>
  screen.queryAllByRole('term').map(({ parentElement }) => parentElement!.textContent)
const heading = () => screen.queryByRole('heading')?.textContent
const product = () => screen.getByRole('combobox', { name: 'Product' })
const shop = () => screen.getByRole('combobox', { name: 'Shop' })
/** Its place in the list, or -1. */
const focusedRow = () =>
  screen.queryAllByRole('button', { name: /TMT/ }).findIndex((row) => row.matches(':focus'))
const isEmpty = () => document.body.textContent === ''

it('lists the purchases of the item in the address, with their prices', async () => {
  await open('/prices?item=cola')
  expect(heading()).toBe('Cola')
  expect(rows()).toEqual([
    '12 Dec Kamil market · Pepsi 0.5l last lowest highest · x4 bottle (0.5 l) before discount 12.00 10.00 TMT/l',
    '2 Nov 2025 No shop · x1 l 10.00 TMT/l',
    '1 Oct 2025 No shop · x1 l 10.00 TMT/l',
  ])
  expect(screen.queryByText(/no quantity/)).toBeNull()
})

it('says above them where the last, the lowest and the highest price were', async () => {
  const cheap = { ...older, amount: -800, shopName: 'Ak gaya' }
  useStored.setState({ purchases: [newest, cheap, { ...oldest, amount: -1800 }] })
  await open('/prices?item=cola')
  expect(caption()).toEqual([
    'Last10.00 TMT/l12 Dec · Kamil market · Pepsi 0.5l',
    'Lowest8.00 TMT/l2 Nov 2025 · Ak gaya',
    'Highest18.00 TMT/l1 Oct 2025 · No shop',
  ])

  act(() => useStored.setState({ purchases: [] }))
  expect(caption()).toEqual([])
})

it('has a chart of the purchases listed, which leaves the cursor in the list', async () => {
  useStored.setState({ purchases: [newest, { ...older, amount: -800 }] })
  await open('/prices?item=cola')
  const chart = await screen.findByRole('application')
  expect(chart.textContent).toBe('800 1000')
  expect(focusedRow()).toBe(0)

  act(() => useStored.setState({ purchases: [] }))
  expect(screen.queryByRole('application')).toBeNull()
})

it('shows a price with no unit alone', async () => {
  useStored.setState({ purchases: [{ ...barePurchase, amount: -600, quantity: 2000 }] })
  await open('/prices?item=cola')
  expect(rows()).toEqual(['10 Dec No shop last lowest highest · x2 3.00 TMT'])
})

it.each([
  [1, '1 purchase with no quantity isn’t shown.'],
  [3, '3 purchases with no quantity aren’t shown.'],
])('says that %i with no quantity are missing', async (count, text) => {
  const missing = Array.from({ length: count }, (_, index) => ({
    ...barePurchase,
    id: `missing ${index}`,
    quantity: null,
  }))
  useStored.setState({ purchases: [newest, ...missing] })
  await open('/prices?item=cola')
  expect(rows()).toHaveLength(1)
  expect(screen.getByText(text)).toBeTruthy()

  act(() => useStored.setState({ purchases: missing }))
  expect(screen.getByText('No purchases yet')).toBeTruthy()
  expect(screen.getByText(text)).toBeTruthy()
})

it('says that there are no purchases yet, with the keyboard on Back', async () => {
  useStored.setState({ purchases: [] })
  await open('/prices?item=cola')
  expect(heading()).toBe('Cola')
  expect(screen.getByText('No purchases yet')).toBeTruthy()
  expect(screen.queryByText(/no quantity/)).toBeNull()
  expect(screen.getByRole('button', { name: 'Back' }).matches(':focus')).toBe(true)
})

it.each(['/prices', '/prices?item=', '/prices?item=5', '/prices?item=merged'])(
  'says at %s that the item is gone, with a link to Items',
  async (address) => {
    const user = userEvent.setup()
    const router = await open(address)
    expect(heading()).toBe('This item is gone')
    expect(screen.getByRole('link', { name: 'Go to Items' }).matches(':focus')).toBe(true)
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/items'))
  },
)

describe('before the reads have answered', () => {
  it.each(['late', 'itemsLate', 'unitsLate'] as const)(
    'shows neither rows nor an empty state while %s, then starts on the newest row',
    async (read) => {
      useStored.setState({ [read]: true })
      await open('/prices?item=cola')
      expect(isEmpty()).toBe(true)

      act(() => useStored.setState({ [read]: false }))
      expect(rows()).toHaveLength(3)
      expect(focusedRow()).toBe(0)
    },
  )

  it('never shows the rows of the item before under the name of the next', async () => {
    const router = await open('/prices?item=cola')
    useStored.setState({ late: true })
    await act(() => router.navigate({ to: '/prices', search: { item: 'potato' } }))
    expect(isEmpty()).toBe(true)

    act(() => useStored.setState({ late: false }))
    expect(heading()).toBe('Potato')
    expect(rows()).toEqual(['10 Dec No shop last lowest highest · x1 kg 10.00 TMT/kg'])
    expect(focusedRow()).toBe(0)
  })
})

it('shows a purchase added in another tab, and keeps the keyboard where it is', async () => {
  await open('/prices?item=cola')
  const added = { ...older, id: 'added', date: '2026-12-17' }
  act(() => useStored.setState(({ purchases }) => ({ purchases: [...purchases, added] })))
  expect(rows()).toHaveLength(4)
  expect(focusedRow()).toBe(1)
})

describe('a parent item', () => {
  const cola = { id: 'cola', name: 'Cola', parentId: 'beverage' }
  const items = [
    { id: 'beverage', name: 'Beverage', parentId: null },
    cola,
    { id: 'juice', name: 'Juice', parentId: 'beverage' },
  ]
  const own: Purchase = { ...older, id: 'own', date: '2026-12-16', itemId: 'beverage' }
  const juice: Purchase = { ...older, id: 'juice', date: '2026-12-17', itemId: 'juice' }
  const ownRow = '16 Dec Beverage · No shop last lowest highest · x1 l 10.00 TMT/l'
  beforeEach(() => useStored.setState({ items, purchases: [older, own, juice, potato] }))

  it('lists the purchases of its children with its own, each with its item', async () => {
    await open('/prices?item=beverage')
    expect(heading()).toBe('Beverage')
    expect(rows()).toEqual([
      '17 Dec Juice · No shop last lowest highest · x1 l 10.00 TMT/l',
      '16 Dec Beverage · No shop · x1 l 10.00 TMT/l',
      '2 Nov 2025 Cola · No shop · x1 l 10.00 TMT/l',
    ])
  })

  it('stands before the name of a child, whose rows name no item', async () => {
    await open('/prices?item=cola')
    expect(heading()).toBe('Beverage > Cola')
    expect(rows()).toEqual(['2 Nov 2025 No shop last lowest highest · x1 l 10.00 TMT/l'])
  })

  it('keeps the keyboard in its row while a child is moved away', async () => {
    const user = userEvent.setup()
    await open('/prices?item=beverage')
    await user.keyboard('{ArrowDown}')
    expect(focusedRow()).toBe(1)

    act(() => useStored.setState({ late: true, items: items.filter(({ id }) => id !== 'juice') }))
    expect(rows()).toEqual([ownRow, '2 Nov 2025 Cola · No shop · x1 l 10.00 TMT/l'])
    expect(focusedRow()).toBe(0)
    act(() => useStored.setState({ late: false }))
    expect(rows()).toHaveLength(2)
    expect(focusedRow()).toBe(0)
  })

  it('shows its own purchases once it has no children, before the read answers and after', async () => {
    const user = userEvent.setup()
    await open('/prices?item=beverage')
    act(() =>
      useStored.setState({
        late: true,
        items: items.map((item) => ({ ...item, parentId: null })),
      }),
    )
    const alone = ['16 Dec No shop last lowest highest · x1 l 10.00 TMT/l']
    expect(rows()).toEqual(alone)
    act(() => useStored.setState({ late: false }))
    expect(rows()).toEqual(alone)
    // The row the keyboard was in is gone, and the next key finds the list again.
    await user.keyboard('{ArrowDown}')
    expect(focusedRow()).toBe(0)
  })

  it('never shows its rows on the page of a child before the read answers', async () => {
    const router = await open('/prices?item=beverage')
    useStored.setState({ late: true })
    await act(() => router.navigate({ to: '/prices', search: { item: 'cola' } }))
    expect(isEmpty()).toBe(true)
    act(() => useStored.setState({ late: false }))
    expect(heading()).toBe('Beverage > Cola')
    expect(rows()).toHaveLength(1)
  })
})

describe('by keyboard', () => {
  it('starts on the newest row, and Up and Down stop at the ends', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola')
    expect(focusedRow()).toBe(0)
    await user.keyboard('{ArrowUp}')
    expect(focusedRow()).toBe(0)
    await user.keyboard('{ArrowDown}')
    expect(focusedRow()).toBe(1)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(focusedRow()).toBe(2)
    await user.keyboard('{ArrowUp}')
    expect(focusedRow()).toBe(1)
  })

  it('leaves the list with one Tab, and comes back past the chart to the same row', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola')
    await screen.findByRole('application')
    await user.keyboard('{ArrowDown}{Tab}')
    expect(screen.getByRole('button', { name: 'Back' }).matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(screen.getByRole('application').matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(focusedRow()).toBe(1)
  })

  it('opens the transaction of the row with Enter', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola')
    await user.keyboard('{Enter}')
    expect(goToTransaction).toHaveBeenCalledExactlyOnceWith(
      expect.any(Function),
      expect.objectContaining({ id: 'newest', date: '2026-12-12', walletId: 'card' }),
    )
  })
})

it('goes back where it came from with the back control', async () => {
  const user = userEvent.setup()
  const router = await open('/items', '/prices?item=cola')
  await user.click(screen.getByRole('button', { name: 'Back' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/items'))
})

/** The row when its price is the last, the lowest and the highest, as the newest of equal prices is. */
const tagged = (row: string) => row.replace(' · x1', ' last lowest highest · x1')

describe('the switch between comparable units', () => {
  const perKg: Purchase = {
    ...barePurchase,
    id: 'per kg',
    date: '2026-12-11',
    amount: -605,
    quantity: 1210,
    unitId: 'kg',
  }
  const perBottle: Purchase = { ...barePurchase, id: 'per bottle', amount: -1200, unitId: 'bottle' }
  const noUnit: Purchase = { ...barePurchase, id: 'no unit', date: '2026-12-01' }
  const kgRow = tagged('11 Dec No shop · x1.21 kg 5.00 TMT/kg')
  const bottleRow = tagged('10 Dec No shop · x1 bottle 12.00 TMT/bottle')

  beforeEach(() => useStored.setState({ purchases: [noUnit, perBottle, perKg] }))

  it('is not there with one', async () => {
    useStored.setState({ purchases: [perKg] })
    await open('/prices?item=cola')
    expect(rows()).toEqual([kgRow])
    expect(units()).toEqual([])
  })

  it('opens on the unit of the newest purchase', async () => {
    const router = await open('/prices?item=cola')
    expect(screen.getByRole('group', { name: 'Comparable unit' })).toBeTruthy()
    expect(unitNames()).toEqual(['per kg', 'per bottle', 'no unit'])
    expect(chosenUnit()).toBe('per kg')
    expect(rows()).toEqual([kgRow])
    expect(focusedRow()).toBe(0)
    expect(router.state.location.search).toEqual({ item: 'cola' })
  })

  it.each([
    ['bottle', 'per bottle', bottleRow],
    ['none', 'no unit', tagged('1 Dec No shop · x1 10.00 TMT')],
  ])('opens on the unit in the address: %s', async (per, name, row) => {
    await open(`/prices?item=cola&per=${per}`)
    expect(chosenUnit()).toBe(name)
    expect(rows()).toEqual([row])
    expect(caption()).toHaveLength(3)
  })

  it('opens on the unit of the newest purchase when the one in the address cannot be read', async () => {
    await open('/prices?item=cola&per=5')
    expect(chosenUnit()).toBe('per kg')
  })

  it('puts the chosen one in the address, and one Back leaves the page', async () => {
    const user = userEvent.setup()
    const router = await open('/items', '/prices?item=cola')
    await user.click(screen.getByRole('radio', { name: 'per bottle' }))
    await waitFor(() => expect(rows()).toEqual([bottleRow]))
    expect(router.state.location.search).toEqual({ item: 'cola', per: 'bottle' })
    await user.click(screen.getByRole('radio', { name: 'no unit' }))
    await waitFor(() => expect(chosenUnit()).toBe('no unit'))
    expect(router.state.location.search).toEqual({ item: 'cola', per: 'none' })

    await user.click(screen.getByRole('button', { name: 'Back' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/items'))
  })

  it('is one Tab stop, and its arrows change the unit and keep the keyboard', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola')
    await screen.findByRole('application')
    await user.keyboard('{Tab}{Tab}')
    expect(screen.getByRole('radio', { name: 'per kg' }).matches(':focus')).toBe(true)
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expect(rows()).toEqual([bottleRow]))
    expect(screen.getByRole('radio', { name: 'per bottle' }).matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(screen.getByRole('application').matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(focusedRow()).toBe(0)
  })

  it.each(['l', 'merged'])(
    'ignores a unit that nothing was bought in, and leaves the address alone: %s',
    async (per) => {
      const user = userEvent.setup()
      const router = await open(`/prices?item=cola&per=${per}`)
      expect(chosenUnit()).toBe('per kg')
      expect(rows()).toEqual([kgRow])
      expect(router.history.location.search).toBe(`?item=cola&per=${per}`)

      await user.click(screen.getByRole('radio', { name: 'per bottle' }))
      await waitFor(() => expect(router.history.location.search).toBe('?item=cola&per=bottle'))
    },
  )

  it('follows the pickers, and a choice keeps them', async () => {
    const kamil = { shopId: 'kamil', shopName: 'Kamil market' }
    useStored.setState({ purchases: [perKg, { ...perBottle, ...kamil }, { ...noUnit, ...kamil }] })
    const user = userEvent.setup()
    const router = await open('/prices?item=cola&per=kg')
    await pick(user, shop(), 'Kamil market')
    expect(unitNames()).toEqual(['per bottle', 'no unit'])
    expect(chosenUnit()).toBe('per bottle')

    await user.click(screen.getByRole('radio', { name: 'no unit' }))
    await waitFor(() => expect(chosenUnit()).toBe('no unit'))
    expect(router.state.location.search).toEqual({ item: 'cola', shop: 'kamil', per: 'none' })
  })

  it('keeps the unit in the address while it fits, and drops one that does not at the next change', async () => {
    const kamil = { shopId: 'kamil', shopName: 'Kamil market' }
    useStored.setState({ purchases: [{ ...perBottle, date: '2026-12-17', ...kamil }, perKg] })
    const user = userEvent.setup()
    const router = await open('/prices?item=cola&per=kg')
    await pick(user, shop(), 'Kamil market')
    expect(unitNames()).toEqual([])
    expect(rows()).toHaveLength(1)
    expect(router.state.location.search).toEqual({ item: 'cola', shop: 'kamil', per: 'kg' })

    await pick(user, shop(), 'All shops')
    expect(router.state.location.search).toEqual({ item: 'cola' })
    expect(chosenUnit()).toBe('per bottle')
  })

  it('drops "no unit" from the address when the pickers left nothing', async () => {
    const pepsi = { productId: 'pepsi', productName: 'Pepsi' }
    const kamil = { shopId: 'kamil', shopName: 'Kamil market' }
    const purchases = [
      { ...perKg, ...pepsi },
      { ...noUnit, ...kamil },
    ]
    useStored.setState({ purchases })
    const user = userEvent.setup()
    const router = await open('/prices?item=cola&product=pepsi&shop=kamil&per=none')
    expect(screen.getByText('No purchases match')).toBeTruthy()
    await pick(user, product(), 'All products')
    expect(router.state.location.search).toEqual({ item: 'cola', shop: 'kamil' })
  })
})

describe('the pickers', () => {
  const pepsi = { productId: 'pepsi', productName: 'Pepsi 0.5l' }
  const coke = { productId: 'coke', productName: 'Coca-Cola 1l' }
  const kamil = { shopId: 'kamil', shopName: 'Kamil market' }
  const gaya = { shopId: 'gaya', shopName: 'Ak gaya' }
  const pepsiAtKamil = '17 Dec Kamil market · Pepsi 0.5l · x1 l 10.00 TMT/l'
  const pepsiAtGaya = '16 Dec Ak gaya · Pepsi 0.5l · x1 l 10.00 TMT/l'
  const cokeAtKamil = '15 Dec Kamil market · Coca-Cola 1l · x1 l 10.00 TMT/l'
  beforeEach(() =>
    useStored.setState({
      purchases: [
        { ...older, id: '1', date: '2026-12-17', ...pepsi, ...kamil },
        { ...older, id: '2', date: '2026-12-16', ...pepsi, ...gaya },
        { ...older, id: '3', date: '2026-12-15', ...coke, ...kamil },
      ],
    }),
  )

  it('narrow the list and the address, with no step for Back', async () => {
    const user = userEvent.setup()
    const router = await open('/items', '/prices?item=cola')
    expect(await offered(user, product())).toEqual(['All products', 'Coca-Cola 1l', 'Pepsi 0.5l'])

    await pick(user, product(), 'Pepsi 0.5l')
    expect(rows()).toEqual([tagged(pepsiAtKamil), pepsiAtGaya])
    expect(router.state.location.search).toEqual({ item: 'cola', product: 'pepsi' })
    await pick(user, shop(), 'Ak gaya')
    expect(rows()).toEqual([tagged(pepsiAtGaya)])
    expect(router.state.location.search).toEqual({ item: 'cola', product: 'pepsi', shop: 'gaya' })
    await pick(user, product(), 'All products')
    expect(router.state.location.search).toEqual({ item: 'cola', shop: 'gaya' })

    act(() => router.history.back())
    await waitFor(() => expect(router.state.location.pathname).toBe('/items'))
  })

  it('show what the address holds, and stay when nothing matches', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola&product=coke&shop=gaya')
    expect(shownIn(product())).toBe('Coca-Cola 1l')
    expect(shownIn(shop())).toBe('Ak gaya')
    expect(screen.getByText('No purchases match')).toBeTruthy()
    expect(screen.queryByText('No purchases yet')).toBeNull()
    expect(caption()).toEqual([])

    await pick(user, shop(), 'Kamil market')
    expect(rows()).toEqual([tagged(cokeAtKamil)])
  })

  it('ignore what names no purchase, and drop it from the address with the next change', async () => {
    const user = userEvent.setup()
    const router = await open('/prices?item=cola&product=merged')
    expect(rows()).toHaveLength(3)
    expect(shownIn(product())).toBe('All products')
    expect(router.state.location.search).toEqual({ item: 'cola', product: 'merged' })

    await pick(user, shop(), 'Kamil market')
    expect(rows()).toEqual([tagged(pepsiAtKamil), cokeAtKamil])
    expect(router.state.location.search).toEqual({ item: 'cola', shop: 'kamil' })
  })

  it('are reached with Tab and keep the keyboard after a choice', async () => {
    const user = userEvent.setup()
    await open('/prices?item=cola')
    await screen.findByRole('application')
    await user.keyboard('{Tab}{Tab}')
    expect(product().matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(shop().matches(':focus')).toBe(true)

    await user.keyboard('{ArrowDown}')
    await screen.findByRole('option', { name: 'Ak gaya' })
    await user.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(rows()).toEqual([tagged(pepsiAtGaya)]))
    expect(shop().matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(screen.getByRole('application').matches(':focus')).toBe(true)
    await user.keyboard('{Tab}')
    expect(focusedRow()).toBe(0)
  })

  it('are the browser’s own on a phone', async () => {
    asPhone()
    const user = userEvent.setup()
    await open('/prices?item=cola')
    await user.selectOptions(screen.getByLabelText('Shop'), 'Ak gaya')
    expect(rows()).toEqual([tagged(pepsiAtGaya)])
  })

  it('are not there with nothing to offer', async () => {
    useStored.setState({ purchases: [older] })
    await open('/prices?item=cola')
    expect(rows()).toHaveLength(1)
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

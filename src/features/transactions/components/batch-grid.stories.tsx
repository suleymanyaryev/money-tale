import { expect, mocked, userEvent } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import { gridFields, type GridRow } from '../logic/cell-value'
import type { Purchase } from '../logic/last-price'
import { useGrid } from '../stores/grid'
import { BatchGrid } from './batch-grid'

const looks = new Map<string, CategoryLook>([
  ['taxi', { name: 'Taxi', icon: 'car', color: 'blue' }],
  ['salary', { name: 'Salary', icon: 'banknote', color: 'teal' }],
])
const row = (id: string, extra: Partial<GridRow>): GridRow => ({
  id,
  saved: true,
  date: '2026-12-18',
  itemId: 'ride',
  productId: null,
  amount: -2000,
  categoryId: 'taxi',
  walletId: 'cash',
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: 'airport',
  toFinish: false,
  priceBeforeDiscount: null,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  ...extra,
})

const bought = (extra: Partial<Purchase> & { itemId?: string } = {}) => ({
  itemId: 'ride',
  productId: null,
  amount: -920,
  currency: 'TMT' as const,
  quantity: 1000,
  unitId: 'kg',
  sizeQuantity: null,
  sizeUnitId: null,
  shopId: 'ak-gaya',
  date: '2026-12-12',
  createdAt: '2026-12-12T10:00:00.000Z',
  ...extra,
})

const meta = preview.meta({
  component: BatchGrid,
  args: {
    today: '2026-12-21',
    date: '2026-12-18',
    rows: [
      row('a', {}),
      row('b', { amount: 900_000, categoryId: 'salary', itemId: null, note: '' }),
      row('c', { categoryId: null, toFinish: true, date: '2026-12-17' }),
    ],
    looks,
    lastUsed: { lastCategories: {}, lastProductCategories: {}, lastUnits: {} },
    items: [
      { id: 'ride', name: 'Ride' },
      { id: 'powder', name: 'Washing powder' },
    ],
    names: {
      people: [
        { id: 'wife', name: 'Wife' },
        { id: 'my-son', name: 'My son' },
      ],
      tags: [
        { id: 'home-ag', name: 'home-ag' },
        { id: 'my-tag', name: 'My tag' },
      ],
      events: [{ id: 'ramadan', name: 'Ramadan 2026', startDate: null, endDate: null }],
      shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      units: [
        { id: 'kg', name: 'kg' },
        { id: 'unit-pack', name: 'pack' },
        { id: 'unit-item', name: 'item' },
      ],
      products: [
        {
          id: 'persil',
          name: 'Persil 3kg',
          itemId: 'powder',
          unitId: 'unit-pack',
          sizeQuantity: 3000,
          sizeUnitId: 'kg',
        },
      ],
    },
    categories: [
      { id: 'taxi', name: 'Taxi', archived: 0 },
      { id: 'salary', name: 'Salary', archived: 0 },
    ],
    wallets: [{ id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 }],
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="w-[1064px]">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Empty = meta.story({
  args: { rows: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nothing in this batch yet')).toBeVisible()
  },
})

export const AReceiptWithNoLines = meta.story({
  args: { rows: [], onReceipt: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No lines on this receipt yet')).toBeVisible()
  },
})

export const SavedRows = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('date:2026-12-17 ?')).toBeVisible()
    await expect(canvas.queryByText('date:2026-12-18')).toBeNull()
    await expect(canvas.getByText('to finish')).toBeVisible()
  },
})

export const WithPeople = meta.story({
  args: { rows: [row('a', { personIds: ['wife', 'my-son'] })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife @My_son')).toBeVisible()
  },
})

export const WithTags = meta.story({
  args: { rows: [row('a', { tagIds: ['home-ag', 'my-tag'] })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#home-ag #My_tag')).toBeVisible()
  },
})

export const WithAnEventAndAShop = meta.story({
  args: { rows: [row('a', { eventId: 'ramadan', shopId: 'ak-gaya' })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('^Ramadan_2026')).toBeVisible()
    await expect(canvas.getByText('shop:Ak_gaya')).toBeVisible()
  },
})

export const ARowNotSavedYet = meta.story({
  args: {
    rows: [
      row('empty-1', { saved: false, amount: null, itemId: null, categoryId: null, note: '' }),
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('not saved')).toBeVisible()
  },
})

export const ARefusedValue = meta.story({
  beforeEach: () => {
    useGrid.setState({
      selected: { rowId: 'a', col: gridFields.indexOf('amount') },
      rejected: { 'a:amount': { text: '1.234', reason: 'Use at most 2 decimals.' } },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not kept. Use at most 2 decimals.')).toBeVisible()
    await expect(canvas.getByText('not kept')).toBeVisible()
  },
})

export const EditingWithSuggestions = meta.story({
  beforeEach: () => {
    useGrid.setState({
      selected: { rowId: 'a', col: gridFields.indexOf('category') },
      editing: 'Taxi',
    })
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Edit category' })
    await userEvent.type(input, '{Control>}a{/Control}sal')
    await expect(canvas.getByRole('option', { name: 'Salary' })).toBeVisible()
  },
})

export const WithAProduct = meta.story({
  args: { rows: [row('a', { itemId: 'powder', productId: 'persil' })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: 'Persil 3kg Washing powder' })).toBeVisible()
  },
})

const editingItem = () => useGrid.setState({ selected: { rowId: 'a', col: 0 }, editing: '' })

export const ItemsAndProductsInTheItemCell = meta.story({
  args: { rows: [row('a', {})] },
  beforeEach: editingItem,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Edit item' }), 'r')
    await expect(canvas.getByRole('group', { name: 'Products' })).toBeVisible()
    await expect(canvas.getByRole('group', { name: 'Items' })).toBeVisible()
    await expect(canvas.getByRole('option', { name: 'Create product “r” of …' })).toBeVisible()
  },
})

export const CreatingAProductInTheItemCell = meta.story({
  args: { rows: [row('a', {})] },
  beforeEach: editingItem,
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Edit item' }),
      'ariel 4kg{ArrowUp}{Enter}',
    )
    const itemField = canvas.getByRole('textbox', { name: 'Item of “ariel 4kg”' })
    await expect(itemField).toHaveFocus()
    await userEvent.type(itemField, 'wash')
    await expect(canvas.getByRole('option', { name: 'Washing powder' })).toBeVisible()
  },
})

const packs = {
  quantity: 2000,
  unitId: 'unit-pack',
  sizeQuantity: 40_000,
  sizeUnitId: 'unit-item',
}

export const WithQuantities = meta.story({
  args: {
    rows: [
      row('a', { ...packs, amount: -30_000 }),
      row('b', { quantity: 1210, unitId: 'kg', amount: -1164 }),
      row('c', { quantity: 3000 }),
      row('empty-1', { ...packs, saved: false, quantity: null, amount: null, note: '' }),
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('gridcell', { name: '40 item' })).toHaveLength(2)
    await expect(canvas.getByRole('gridcell', { name: '150.00' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '9.62' })).toBeVisible()
  },
})

const kilo = { quantity: 1000, unitId: 'kg' }

export const DearerCheaperAndNothingToCompare = meta.story({
  args: {
    rows: [
      row('dearer', { ...kilo, amount: -966 }),
      row('cheaper', { ...kilo, amount: -828 }),
      row('equal', { ...kilo, amount: -920 }),
      row('grams', { quantity: 500_000, unitId: 'g', amount: -506 }),
      row('packs', { ...packs, amount: -30_000 }),
      row('no quantity', {}),
    ],
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([bought()])
    useGrid.setState({ selected: { rowId: 'dearer', col: gridFields.indexOf('amount') } })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: '9.20 ▲ 5 %' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '9.20 ▼ 10 %' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '9.20 =' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '9.20/kg ▲ 10 %' })).toBeVisible()
    await expect(canvas.getAllByTitle(/, Ak gaya, 12 Dec$/)).toHaveLength(4)
    await expect(canvas.getByText('Last bought: 9.20/kg ▲ 5 %, Ak gaya, 12 Dec')).toBeVisible()
  },
})

export const AProposedAmount = meta.story({
  args: { rows: [row('empty-1', { ...packs, saved: false, amount: null, note: '' })] },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([bought({ ...packs, amount: -30_000 })])
    useGrid.setState({
      selected: { rowId: 'empty-1', col: gridFields.indexOf('amount') },
      editing: '',
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: '300.00' })).toBeVisible()
  },
})

export const ARefusedQuantity = meta.story({
  args: { rows: [row('a', { quantity: 1000, unitId: 'kg' })] },
  beforeEach: () => {
    useGrid.setState({
      selected: { rowId: 'a', col: gridFields.indexOf('qty') },
      rejected: { 'a:qty': { text: '1.2345', reason: 'Use at most 3 decimals.' } },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not kept. Use at most 3 decimals.')).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '1.2345' })).toBeInvalid()
  },
})

const full = {
  ...packs,
  itemId: 'long',
  amount: -123_456_789,
  personIds: ['wife', 'my-son'],
  tagIds: ['home-ag', 'my-tag'],
  eventId: 'ramadan',
  shopId: 'ak-gaya',
  note: 'for the guests who come on Friday',
  toFinish: true,
}

const longPrices = () => {
  mocked(useLiveQuery).mockReturnValue([
    bought({ ...packs, itemId: 'long', amount: -50_000_000 }),
    bought(),
  ])
}

const neverSideways = async (grid: HTMLElement) => {
  const scroller = grid.parentElement!
  await expect(scroller.scrollWidth).toBe(scroller.clientWidth)
}

export const ANarrowPane = meta.story({
  args: {
    rows: [
      row('a', full),
      row('b', { eventId: 'ramadan' }),
      row('c', { quantity: 1210, unitId: 'kg' }),
    ],
    items: [
      { id: 'ride', name: 'Ride' },
      { id: 'long', name: 'Labneh cheese with olive oil and herbs' },
    ],
  },
  beforeEach: longPrices,
  decorators: [(Story) => <div className="w-[600px]">{Story()}</div>],
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('columnheader', { name: 'Event' })).toBeNull()
    await expect(canvas.queryByRole('columnheader', { name: 'Note' })).toBeNull()
    await expect(
      canvas.getByText('^Ramadan_2026 shop:Ak_gaya ? ; for the guests who come on Friday'),
    ).toBeVisible()
    await expect(canvas.getByText(/^250,000\.00/)).toBeVisible()
    await neverSideways(canvas.getByRole('grid'))
  },
})

export const ANarrowPaneOnAReceipt = meta.story({
  args: { ...ANarrowPane.input.args, onReceipt: true },
  beforeEach: longPrices,
  decorators: [(Story) => <div className="w-[456px]">{Story()}</div>],
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^250,000\.00/)).toBeVisible()
    await neverSideways(canvas.getByRole('grid'))
  },
})

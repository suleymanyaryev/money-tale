import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { DetailsPane } from './details-pane'
import { products, rates, units } from './story-fixtures'

const looks = new Map<string, CategoryLook>([
  ['taxi', { name: 'Taxi', icon: 'car', color: 'blue' }],
  ['salary', { name: 'Salary', icon: 'banknote', color: 'teal' }],
  ['debt', { name: 'Debt', icon: 'handshake', color: 'indigo' }],
  ['correction', { name: 'Correction', icon: 'coins', color: 'slate' }],
])
const row: ListedTransaction = {
  id: 'a',
  date: '2026-12-18',
  walletId: 'cash',
  amount: -2000,
  rate: 1,
  rateTyped: 0,
  categoryId: 'taxi',
  itemId: 'ride',
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: 'airport',
  toFinish: 0,
  priceBeforeDiscount: null,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  createdAt: 'a',
  receiptId: null,
  position: null,
  transferId: null,
}

const meta = preview.meta({
  component: DetailsPane,
  args: {
    row,
    receipt: undefined,
    today: '2026-12-21',
    looks,
    lastUsed: { lastCategories: {}, lastProductCategories: {}, lastUnits: {} },
    rates,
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
      events: [{ id: 'ramadan', name: 'Ramadan 2026', startDate: '2026-02-18', endDate: null }],
      shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      units,
      products,
    },
    categories: [
      { id: 'taxi', name: 'Taxi', kind: 'expense', archived: 0 },
      { id: 'salary', name: 'Salary', kind: 'income', archived: 0 },
      { id: 'debt', name: 'Debt', kind: null, archived: 0 },
      { id: 'correction', name: 'Correction', kind: null, archived: 0 },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    ],
  },
  beforeEach: () => {
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="max-w-3xl p-5">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Expense = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Transaction' })).toBeVisible()
    await expect(canvas.getByText('expense category')).toBeVisible()
    await expect(canvas.getByText('−20.00 TMT, money out')).toBeVisible()
    await expect(canvas.getByText('Ride 20.00 /Taxi $Cash date:2026-12-18 ; airport')).toBeVisible()
  },
})

export const WithPeople = meta.story({
  args: { row: { ...row, personIds: ['wife', 'my-son'] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife @My_son')).toBeVisible()
    await expect(canvas.getByText('2 linked')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 /Taxi $Cash @Wife @My_son date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const WithTags = meta.story({
  args: { row: { ...row, tagIds: ['home-ag', 'my-tag'] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#home-ag #My_tag')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 /Taxi $Cash #home-ag #My_tag date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const WithAnEventAndAShop = meta.story({
  args: { row: { ...row, eventId: 'ramadan', shopId: 'ak-gaya' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('^Ramadan_2026')).toBeVisible()
    await expect(canvas.getByText('from 2026-02-18')).toBeVisible()
    await expect(canvas.getByText('shop:Ak_gaya')).toBeVisible()
    await expect(
      canvas.getByText(
        'Ride 20.00 /Taxi $Cash ^Ramadan_2026 shop:Ak_gaya date:2026-12-18 ; airport',
      ),
    ).toBeVisible()
  },
})

export const WithAQuantity = meta.story({
  args: {
    row: {
      ...row,
      quantity: 2000,
      unitId: 'unit-pack',
      sizeQuantity: 40_000,
      sizeUnitId: 'unit-item',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 pack (40 item)')).toBeVisible()
    await expect(canvas.getByText('10.00 TMT per pack')).toBeVisible()
    await expect(
      canvas.getByText('Ride x2 pack (40 item) 20.00 /Taxi $Cash date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const Discounted = meta.story({
  args: { row: { ...row, priceBeforeDiscount: -2500 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('rowheader', { name: 'Before discount' })).toBeVisible()
    await expect(canvas.getByText('−25.00 TMT')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 was:25.00 /Taxi $Cash date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const WithAPeriod = meta.story({
  args: { row: { ...row, periodStart: '2026-06', periodEnd: '2026-11' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: 'Jun – Nov 2026' })).toBeVisible()
    await expect(canvas.getByText('from 2026-06 to 2026-11')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 period:2026-06..2026-11 /Taxi $Cash date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const WithAnOriginalAmount = meta.story({
  args: {
    row: { ...row, amount: -90_000, originalAmount: -5000, originalCurrency: 'USD' },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: '50.00 USD' })).toBeVisible()
    await expect(canvas.getByText('−50.00 USD')).toBeVisible()
    await expect(canvas.getByText('1 USD = 18 TMT')).toBeVisible()
    await expect(
      canvas.getByText('Ride 900.00 orig:50.00usd /Taxi $Cash date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const ARefund = meta.story({
  args: { row: { ...row, amount: 2000, refund: 1 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('rowheader', { name: 'Refund' })).toBeVisible()
    await expect(canvas.getByText('money in, expense category')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 !refund /Taxi $Cash date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

const debt: ListedTransaction = {
  ...row,
  categoryId: 'debt',
  itemId: null,
  personIds: ['wife'],
  amount: -50_000,
  note: 'for the car',
}

export const ADebtTransaction = meta.story({
  args: { row: debt },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Debt' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '−500.00 TMT' })).toBeVisible()
    await expect(canvas.getByText('−500.00 TMT, money out')).toBeVisible()
    await expect(canvas.queryByRole('rowheader', { name: 'Category' })).toBeNull()
    await expect(
      canvas.getByText('/Debt @Wife -500.00 $Cash date:2026-12-18 ; for the car'),
    ).toBeVisible()
  },
})

export const ADebtAmountWithNoSign = meta.story({
  args: { row: { ...debt, amount: 50_000 } },
  beforeEach: () => {
    useDetails.setState({ field: 'amount', editing: undefined })
    useGrid.setState({
      rejected: {
        'a:amount': { text: '200', reason: 'Add a sign: -500 is money out, +500 is money in.' },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^200 · Add a sign/)).toBeVisible()
    await expect(canvas.getByText('not kept')).toBeVisible()
  },
})

export const ACorrection = meta.story({
  args: { row: { ...row, categoryId: 'correction', itemId: null, note: '' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: 'Correction' })).toBeVisible()
    await expect(canvas.queryByRole('rowheader', { name: 'Refund' })).toBeNull()
    await expect(canvas.queryByText('As a quick line')).toBeNull()
  },
})

export const ACorrectionWithALongReason = meta.story({
  args: { row: { ...row, categoryId: 'correction', itemId: null, note: '' } },
  beforeEach: () => {
    useDetails.setState({ field: 'category', editing: undefined })
    useGrid.setState({
      rejected: {
        'a:category': {
          text: 'Salary',
          reason: 'This correction is money out, so it needs an expense category.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    const refused = canvas.getByText(/^Salary · This correction/)
    await expect(refused).toBeVisible()
    await expect(refused.scrollWidth).toBe(refused.clientWidth)
  },
})

export const Income = meta.story({
  args: {
    row: { ...row, amount: 900_000, categoryId: 'salary', itemId: null, note: '' },
  },
})

export const ToFinishWithNoCategory = meta.story({
  args: { row: { ...row, categoryId: null, itemId: null, toFinish: 1 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('none, counts as money out')).toBeVisible()
    await expect(canvas.getByText('to finish: yes')).toBeVisible()
  },
})

export const OtherCurrency = meta.story({
  args: { row: { ...row, walletId: 'dollars', rate: 19.2 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 USD = 19.2 TMT')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 /Taxi $Dollars date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const ATypedRate = meta.story({
  args: { row: { ...row, walletId: 'dollars', rate: 19.5, rateTyped: 1 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('rowheader', { name: 'Rate' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '19.5' })).toBeVisible()
    await expect(canvas.getByText('1 USD = 19.5 TMT')).toBeVisible()
    await expect(
      canvas.getByText('Ride 20.00 rate:19.5 /Taxi $Dollars date:2026-12-18 ; airport'),
    ).toBeVisible()
  },
})

export const EditingAField = meta.story({
  beforeEach: () => {
    useDetails.setState({ field: 'category', editing: 'Taxi' })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Edit category' })).toHaveValue('Taxi')
  },
})

export const ARefusedValue = meta.story({
  beforeEach: () => {
    useDetails.setState({ field: 'amount', editing: undefined })
    useGrid.setState({
      rejected: { 'a:amount': { text: '1.234', reason: 'Use at most 2 decimals.' } },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1.234 · Use at most 2 decimals.')).toBeVisible()
    await expect(canvas.getByText('not kept')).toBeVisible()
  },
})

export const AReceiptLine = meta.story({
  args: {
    row: { ...row, shopId: 'ak-gaya', receiptId: 'r1', position: 1 },
    receipt: {
      id: 'r1',
      shopId: 'ak-gaya',
      walletId: 'cash',
      printedTotal: null,
      lines: [
        { walletId: 'cash', amount: -2000 },
        { walletId: 'cash', amount: -5400 },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ak gaya · 2 lines · 74.00 TMT')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Continue receipt' })).toBeVisible()
  },
})

export const WithAProduct = meta.story({
  args: {
    row: {
      ...row,
      itemId: 'powder',
      productId: 'persil',
      quantity: 1000,
      unitId: 'unit-pack',
      sizeQuantity: 3000,
      sizeUnitId: 'kg',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: 'Washing powder' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: 'Persil 3kg' })).toBeVisible()
    await expect(canvas.getByText('product “Persil 3kg”')).toBeVisible()
  },
})

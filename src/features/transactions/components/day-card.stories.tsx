import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import type { MonthTransaction } from '../logic/day-cards'
import { dayEntries } from '../logic/day-entries'
import { DayCard } from './day-card'

const looks = new Map<string, CategoryLook>([
  ['taxi', { name: 'Taxi', icon: 'car', color: 'blue' }],
  ['salary', { name: 'Salary', icon: 'banknote', color: 'teal' }],
  ['debt', { name: 'Debt', icon: 'handshake', color: 'indigo' }],
  ['transfer', { name: 'Transfer', icon: 'repeat', color: 'slate' }],
  ['correction', { name: 'Correction', icon: 'coins', color: 'slate' }],
])
const itemNames = new Map([
  ['potato', 'Potato'],
  ['powder', 'Washing powder'],
])
const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
  { id: 'ali', name: 'Ali' },
]
const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'gift', name: 'gift' },
]
const events = [{ id: 'renovation', name: 'Renovation' }]
const units = [
  { id: 'kg', name: 'kg' },
  { id: 'unit-pack', name: 'pack' },
  { id: 'unit-item', name: 'item' },
]
const products = [
  {
    id: 'persil',
    name: 'Persil 3kg',
    itemId: 'powder',
    unitId: 'unit-pack',
    sizeQuantity: 3000,
    sizeUnitId: 'kg',
  },
]
const wallets = new Map([
  ['cash', { name: 'Cash', currency: 'TMT' as const }],
  ['dollars', { name: 'Dollars', currency: 'USD' as const }],
  ['home', { name: 'Home Balance', currency: 'TMT' as const }],
])
const row = (id: string, extra: Partial<MonthTransaction>): MonthTransaction => ({
  id,
  date: '2026-12-18',
  walletId: 'cash',
  amount: -2000,
  rate: 1,
  rateTyped: 0,
  categoryId: 'taxi',
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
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
  createdAt: id,
  receiptId: null,
  position: null,
  transferId: null,
  otherId: null,
  otherWalletId: null,
  otherAmount: null,
  ...extra,
})
const card = (rows: MonthTransaction[], total: number, folding = {}) => ({
  date: '2026-12-18',
  day: '18',
  title: 'Friday',
  monthYear: 'December 2026',
  total,
  rows,
  entries: dayEntries(rows, {
    openId: undefined,
    unfolded: {},
    startUnfolded: false,
    inMain: true,
    ...folding,
  }),
})

const meta = preview.meta({
  component: DayCard,
  args: {
    card: card([row('a', { note: 'airport' })], -2000),
    looks,
    itemNames,
    names: { people, tags, events, shops: [{ id: 'ak-gaya', name: 'Ak gaya' }], units, products },
    wallets,
    currency: 'TMT',
    showWallet: true,
    chosenId: undefined,
    newId: undefined,
    gridRowId: undefined,
    tabbableStop: 'transaction-a',
    selection: new Set<string>(),
    isSelecting: false,
    selectsOnTap: false,
    onSelect: fn(),
    adding: false,
    onFold: fn(),
  },
  decorators: [(Story) => <div className="w-96 bg-sunk p-3.5">{Story()}</div>],
})

export const Expense = meta.story()

export const ToFinish = meta.story({
  args: { card: card([row('a', { note: 'airport', toFinish: 1 })], -2000) },
})

export const NoCategory = meta.story({
  args: { card: card([row('a', { categoryId: null, toFinish: 1, note: 'lunch' })], -2000) },
})

export const WithItem = meta.story({
  args: { card: card([row('a', { itemId: 'potato', note: 'market' })], -2000) },
})

export const WithAQuantity = meta.story({
  args: {
    card: card(
      [
        row('a', { itemId: 'potato', quantity: 1210, unitId: 'kg', note: 'market' }),
        row('b', {
          itemId: 'potato',
          quantity: 2000,
          unitId: 'unit-pack',
          sizeQuantity: 40_000,
          sizeUnitId: 'unit-item',
        }),
        row('c', { quantity: 3000 }),
      ],
      -6000,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Potato 1\.21 kg/ })).toBeVisible()
    await expect(canvas.getByText('2 pack (40 item)')).toBeVisible()
    await expect(canvas.getByRole('button', { name: /Taxi 3/ })).toBeVisible()
  },
})

export const WithAnOriginalAmount = meta.story({
  args: {
    card: card(
      [
        row('a', {
          amount: -90_000,
          personIds: ['wife'],
          eventId: 'renovation',
          originalAmount: -5000,
          originalCurrency: 'USD',
        }),
      ],
      -90_000,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /orig 50\.00 USD/ })).toBeVisible()
  },
})

export const WithPeople = meta.story({
  args: {
    card: card([row('a', { itemId: 'potato', personIds: ['wife', 'son'], note: 'market' })], -2000),
  },
})

export const WithTags = meta.story({
  args: {
    card: card([row('a', { personIds: ['wife'], tagIds: ['home-ag', 'gift'] })], -2000),
  },
})

export const WithAnEvent = meta.story({
  args: {
    card: card(
      [row('a', { personIds: ['wife'], eventId: 'renovation', shopId: 'ak-gaya', note: 'tiles' })],
      -2000,
    ),
  },
})

export const WithAPeriod = meta.story({
  args: {
    card: card(
      [
        row('a', { periodStart: '2026-06', periodEnd: '2026-11', note: 'parking' }),
        row('b', {
          categoryId: 'salary',
          amount: 900_000,
          periodStart: '2026-10',
          periodEnd: '2026-10',
        }),
      ],
      898_000,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Jun – Nov 2026 · parking · Cash')).toBeVisible()
    await expect(canvas.getByText('Oct 2026 · Cash')).toBeVisible()
  },
})

export const Income = meta.story({
  args: { card: card([row('a', { categoryId: 'salary', amount: 900_000 })], 900_000) },
})

export const ARefund = meta.story({
  args: {
    card: card(
      [
        row('a', { itemId: 'potato', amount: -5000 }),
        row('b', { itemId: 'potato', amount: 1200, refund: 1, note: 'returned, was expired' }),
      ],
      -3800,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /refund \+12\.00 TMT/ })).toBeVisible()
  },
})

export const SeveralRows = meta.story({
  args: {
    card: card(
      [
        row('a', { note: 'airport' }),
        row('b', { categoryId: 'salary', amount: 900_000 }),
        row('c', { categoryId: null, toFinish: 1, walletId: 'dollars', amount: -1000, rate: 19.5 }),
      ],
      878_500,
    ),
    chosenId: 'b',
    adding: true,
  },
})

export const JustEntered = meta.story({
  args: { card: card([row('a', { note: 'airport' }), row('b', {})], -4000), newId: 'b' },
})

const receiptRows = [
  row('a', { note: 'airport' }),
  row('b', { receiptId: 'r1', position: 1, shopId: 'ak-gaya', itemId: 'potato', amount: -4500 }),
  row('c', { receiptId: 'r1', position: 2, shopId: 'ak-gaya', tagIds: ['home-ag'] }),
  row('d', { receiptId: 'r2', position: 1, amount: -1250 }),
]

export const FoldedReceipts = meta.story({
  args: { card: card(receiptRows, -9750), tabbableStop: 'receipt-row-r1' },
  play: async ({ canvas }) => {
    const folded = canvas.getByRole('button', { name: /Ak gaya\s*2 lines/ })
    await expect(folded).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.getByRole('button', { name: /Receipt\s*1 line/ })).toBeVisible()
    await expect(canvas.queryByText('Potato')).toBeNull()
  },
})

export const AnUnfoldedReceipt = meta.story({
  args: { card: card(receiptRows, -9750, { unfolded: { r1: true } }), chosenId: 'c' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Potato')).toBeVisible()
  },
})

export const TheOpenReceipt = meta.story({
  args: { card: card(receiptRows, -9750, { openId: 'r1' }), newId: 'c', adding: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /2 lines, open/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  },
})

const transferHalf = { transferId: 't1', categoryId: 'transfer', tagIds: ['gift'], note: 'savings' }
const outHalf = row('b', {
  ...transferHalf,
  amount: -52_000,
  otherWalletId: 'home',
  otherAmount: 52_000,
})
const inHalf = row('c', {
  ...transferHalf,
  walletId: 'home',
  amount: 52_000,
  otherWalletId: 'cash',
  otherAmount: -52_000,
})

export const ATransfer = meta.story({
  args: { card: card([row('a', { note: 'airport' }), inHalf, outHalf], -2000) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
    await expect(canvas.getByText('Cash → Home Balance')).toBeVisible()
    await expect(canvas.getByText('520.00 TMT')).toBeVisible()
    await expect(canvas.getByText('#gift · savings')).toBeVisible()
  },
})

const lent = row('b', {
  categoryId: 'debt',
  personIds: ['ali'],
  amount: -50_000,
  tagIds: ['gift'],
  note: 'for the car',
})
const gotBack = row('c', { categoryId: 'debt', personIds: ['ali'], amount: 20_000 })

export const DebtTransactions = meta.story({
  args: { card: card([row('a', { note: 'airport' }), lent, gotBack], -2000) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('To Ali')).toBeVisible()
    await expect(canvas.getByText('#gift · for the car · Cash')).toBeVisible()
    await expect(canvas.getByText('−500.00 TMT')).not.toHaveClass('text-danger')
    await expect(canvas.getByText('From Ali')).toBeVisible()
    await expect(canvas.getByText('+200.00 TMT')).not.toHaveClass('text-good')
  },
})

const exchanged = { ...transferHalf, tagIds: [], note: '' }
const dollarsOut = row('b', {
  ...exchanged,
  walletId: 'dollars',
  amount: -10_000,
  rate: 19.2,
  otherWalletId: 'cash',
  otherAmount: 195_000,
})
const manatIn = row('c', {
  ...exchanged,
  amount: 195_000,
  otherWalletId: 'dollars',
  otherAmount: -10_000,
})

export const AnExchange = meta.story({
  args: { card: card([row('a', { note: 'airport' }), manatIn, dollarsOut], -2000) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
    await expect(
      canvas.getByRole('button', { name: /Dollars → Cash.*−100\.00 USD.*\+1,950\.00 TMT/ }),
    ).toBeVisible()
  },
})

const fee = row('d', { transferId: 't1', categoryId: 'commission', amount: -500 })

export const ATransferWithAFee = meta.story({
  args: { card: card([row('a', { note: 'airport' }), fee, inHalf, outHalf], -2500) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2)
    await expect(canvas.getByText('520.00 TMT')).toBeVisible()
    await expect(canvas.getByText('fee 5.00 TMT · #gift · savings')).toBeVisible()
  },
})

export const AnExchangeWithAFee = meta.story({
  args: {
    card: card([{ ...fee, walletId: 'dollars', rate: 19.2 }, manatIn, dollarsOut], -9600),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(1)
    await expect(canvas.getByText('fee 5.00 USD')).toBeVisible()
  },
})

export const OneWalletsHalfOfATransfer = meta.story({
  args: { card: card([outHalf], -52_000, { inMain: false }), showWallet: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('To Home Balance')).toBeVisible()
    await expect(canvas.getByText('−520.00 TMT', { selector: 'button *' })).toBeVisible()
  },
})

export const TheOtherWalletsHalf = meta.story({
  args: { card: card([inHalf], 52_000, { inMain: false }), showWallet: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('From Cash')).toBeVisible()
    await expect(canvas.getByText('+520.00 TMT')).toBeVisible()
  },
})

export const ACorrectionEachWay = meta.story({
  args: {
    card: card(
      [
        row('a', { categoryId: 'correction', amount: -1250 }),
        row('b', { categoryId: 'correction', amount: 700, walletId: 'home' }),
      ],
      -550,
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: /Correction\s*Cash\s*−12\.50 TMT/ }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: /Correction\s*Home Balance\s*\+7\.00 TMT/ }),
    ).toBeVisible()
  },
})

export const WithAProduct = meta.story({
  args: {
    card: card(
      [row('a', { itemId: 'powder', productId: 'persil', quantity: 1000, unitId: 'unit-pack' })],
      -2000,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Persil 3kg')).toBeVisible()
    await expect(canvas.queryByText('Washing powder')).toBeNull()
  },
})

const receiptLines = [
  row('tea', { receiptId: 'r1', position: 1, shopId: 'ak-gaya', note: 'tea' }),
  row('milk', { receiptId: 'r1', position: 2, shopId: 'ak-gaya', note: 'milk' }),
]

/** The chosen row is selected, the others are not, and of the receipt one line is. */
export const Selected = meta.story({
  args: {
    card: card(
      [row('a', { note: 'airport' }), row('b', { note: 'station' }), ...receiptLines],
      -8000,
      { unfolded: { r1: true } },
    ),
    chosenId: 'a',
    selection: new Set(['a', 'tea']),
    isSelecting: true,
  },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('checkbox', { name: /airport/ })).toBeChecked()
    await expect(canvas.getByRole('checkbox', { name: /station/ })).not.toBeChecked()
    await expect(canvas.getByRole('checkbox', { name: /2 lines/ })).toBePartiallyChecked()
    await userEvent.click(canvas.getByRole('checkbox', { name: /station/ }))
    await expect(args.onSelect).toHaveBeenCalledWith('transaction-b', false)
  },
})

/** On a phone, right after Select. */
export const NoneSelectedYet = meta.story({
  args: { card: card(receiptLines, -4000, { unfolded: { r1: true } }), isSelecting: true },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('checkbox', { checked: false })).toHaveLength(3)
  },
})

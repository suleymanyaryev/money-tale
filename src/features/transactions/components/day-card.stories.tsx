import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { DayCard } from './day-card'

const looks = new Map<string, CategoryLook>([
  ['taxi', { name: 'Taxi', icon: 'car', color: 'blue' }],
  ['salary', { name: 'Salary', icon: 'banknote', color: 'teal' }],
])
const itemNames = new Map([['potato', 'Potato']])
const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
]
const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'gift', name: 'gift' },
]
const events = [{ id: 'renovation', name: 'Renovation', startDate: null, endDate: null }]
const wallets = new Map([
  ['cash', { name: 'Cash', currency: 'TMT' as const }],
  ['dollars', { name: 'Dollars', currency: 'USD' as const }],
])
const row = (id: string, extra: Partial<ListedTransaction>): ListedTransaction => ({
  id,
  date: '2026-12-18',
  walletId: 'cash',
  amount: -2000,
  rate: 1,
  categoryId: 'taxi',
  itemId: null,
  personIds: [],
  tagIds: [],
  eventId: null,
  shopId: null,
  note: '',
  toFinish: 0,
  priceBeforeDiscount: null,
  createdAt: id,
  receiptId: null,
  position: null,
  ...extra,
})
const card = (rows: ListedTransaction[], total: number) => ({
  date: '2026-12-18',
  day: '18',
  title: 'Friday',
  monthYear: 'December 2026',
  total,
  rows,
})

const meta = preview.meta({
  component: DayCard,
  args: {
    card: card([row('a', { note: 'airport' })], -2000),
    looks,
    itemNames,
    names: { people, tags, events, shops: [] },
    wallets,
    currency: 'TMT',
    showWallet: true,
    chosenId: undefined,
    newId: undefined,
    gridRowId: undefined,
    tabbableId: 'a',
    adding: false,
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

export const Income = meta.story({
  args: { card: card([row('a', { categoryId: 'salary', amount: 900_000 })], 900_000) },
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

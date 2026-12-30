import { expect, it } from 'vitest'
import type { ProposalHeader, ProposalRow } from './proposal'
import { proposalFault } from './proposal-fault'

const ids = (...names: string[]) => names.map((id) => ({ id }))
const lists = {
  items: ids('milk'),
  products: ids('nazli'),
  units: ids('pack', 'l'),
  shops: ids('ak-gaya'),
  people: ids('wife'),
  tags: ids('home'),
  events: ids('wedding'),
  categories: [
    { id: 'food', kind: 'expense' },
    { id: 'salary', kind: 'income' },
  ],
  wallets: [
    { id: 'cash', currency: 'TMT' as const },
    { id: 'usd', currency: 'USD' as const },
  ],
}
const header: ProposalHeader = {
  date: '2026-12-15',
  walletId: 'cash',
  shopId: 'ak-gaya',
  eventId: 'wedding',
  personIds: ['wife'],
  tagIds: ['home'],
  note: '',
  printedTotal: null,
}
const row: ProposalRow = {
  id: 'one',
  printedText: 'SUT',
  unitPrice: null,
  reasons: [],
  itemId: 'milk',
  productId: 'nazli',
  categoryId: 'food',
  amount: 1000,
  priceBeforeDiscount: 1200,
  quantity: 1000,
  unitId: 'pack',
  sizeQuantity: 1000,
  sizeUnitId: 'l',
  personIds: ['wife'],
  tagIds: ['home'],
  eventId: 'wedding',
  walletId: 'usd',
  originalAmount: 100,
  originalCurrency: 'TMT',
  refund: true,
  note: '',
}
const fault = (ofRow: Partial<ProposalRow>, ofHeader: Partial<ProposalHeader> = {}) =>
  proposalFault({ header: { ...header, ...ofHeader }, rows: [{ ...row, ...ofRow }] }, lists)
const gone = (subject: string) =>
  `${subject} no longer exists. It may have been deleted in another tab.`

it('finds nothing in a proposal that can be saved', () => {
  expect(fault({})).toBeUndefined()
})

it.each<[Partial<ProposalHeader>, string, string]>([
  [{ shopId: 'x' }, 'shop name', 'The shop'],
  [{ walletId: 'x' }, 'wallet', 'The wallet'],
  [{ tagIds: ['home', 'x'] }, 'tags', 'The tag'],
  [{ personIds: ['x'] }, 'people', 'The person'],
  [{ eventId: 'x' }, 'event', 'The event'],
])('finds a deleted name of the header: %o', (change, field, subject) => {
  expect(fault({}, change)).toEqual({ rowId: 'proposal-header', field, reason: gone(subject) })
})

it.each<[Partial<ProposalRow>, string, string]>([
  [{ itemId: 'x' }, 'item', gone('The item')],
  [{ productId: 'x' }, 'item', gone('The product')],
  [{ unitId: 'x' }, 'unit', gone('The unit')],
  [{ sizeUnitId: 'x' }, 'unit', gone('The unit')],
  [{ amount: null }, 'amount', 'a row needs an amount'],
  [{ amount: 0 }, 'amount', 'a row needs an amount'],
  [
    { priceBeforeDiscount: 1000 },
    'amount',
    'The price before discount must be more than the amount.',
  ],
  [{ categoryId: 'x' }, 'category', gone('The category')],
  [{ personIds: ['x'] }, 'people', gone('The person')],
  [{ tagIds: ['x'] }, 'tags', gone('The tag')],
  [{ eventId: 'x' }, 'event', gone('The event')],
  [{ walletId: 'x' }, 'more', gone('The wallet')],
  [{ categoryId: null }, 'more', 'A refund needs an expense category.'],
  [{ categoryId: 'salary' }, 'more', 'A refund needs an expense category.'],
  [{ walletId: undefined }, 'more', 'The original amount is in the currency of the wallet.'],
])('finds what the write refuses in a row: %o', (change, field, reason) => {
  expect(fault(change)).toEqual({ rowId: 'one', field, reason })
})

const waits = (list: 'item' | 'shop') => [{ list, id: `new ${list}`, name: 'New' }]

it('takes names that wait for Accept, and a deleted unit without a quantity', () => {
  expect(
    fault(
      { itemId: 'new item', productId: null, newNames: waits('item'), quantity: null, unitId: 'x' },
      { shopId: 'new shop', newNames: waits('shop') },
    ),
  ).toBeUndefined()
})

it('gives the first of several', () => {
  const rows = [row, { ...row, id: 'two', itemId: 'x', amount: null }, { ...row, itemId: 'x' }]
  expect(proposalFault({ header, rows }, lists)).toMatchObject({ rowId: 'two', field: 'item' })
})

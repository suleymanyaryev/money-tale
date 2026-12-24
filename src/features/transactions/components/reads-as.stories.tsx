import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { readQuickLine } from '../logic/quick-line'
import type { ReceiptValues } from '../logic/read-pieces'
import { ReadsAs } from './reads-as'
import { rates } from './story-fixtures'

const categories = [
  { id: 'taxi', name: 'Taxi', kind: 'expense' as const },
  { id: 'salary', name: 'Salary', kind: 'income' as const },
  { id: 'debt', name: 'Debt', kind: null },
]
const items = [
  { id: 'potato', name: 'Potato' },
  { id: 'powder', name: 'Washing powder' },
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
const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'my-son', name: 'My son' },
]
const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'my-tag', name: 'My tag' },
]
const events = [{ id: 'ramadan', name: 'Ramadan 2026', startDate: null, endDate: null }]
const shops = [{ id: 'ak-gaya', name: 'Ak gaya' }]
const units = [
  { id: 'kg', name: 'kg' },
  { id: 'unit-pack', name: 'pack' },
  { id: 'unit-item', name: 'item' },
]
const wallets = [
  { id: 'cash', name: 'Cash', currency: 'TMT' as const },
  { id: 'card', name: 'Card', currency: 'TMT' as const },
  { id: 'dollars', name: 'Dollars', currency: 'USD' as const },
]

const args = (text: string, receipt?: ReceiptValues) => ({
  text,
  categories,
  wallets,
  items,
  names: { people, tags, events, shops, units, products },
  rates,
  reading: readQuickLine({
    text,
    categories,
    wallets,
    items,
    products,
    people,
    tags,
    events,
    shops,
    units,
    lastCategories: { potato: 'taxi' },
    lastProductCategories: { persil: 'salary' },
    lastUnits: { potato: 'kg' },
    date: '2026-12-18',
    walletId: 'cash',
    receipt,
    mainCurrency: rates.main,
    today: '2026-12-18',
  }),
})

const meta = preview.meta({
  component: ReadsAs,
  args: args(''),
  parameters: { layout: 'padded' },
  // Three columns, as from a tablet up.
  globals: { viewport: { value: 'desktop' } },
  // As wide as beside the quick line.
  decorators: [
    (Story) => (
      <div className="w-fit">
        <Story />
      </div>
    ),
  ],
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(13)
    await expect(canvas.queryByText('ready, Enter saves')).toBeNull()
    await expect(canvas.queryByText('cannot be read')).toBeNull()
  },
})

export const Read = meta.story({
  args: args('/taxi 20+15 $card date:12-17 ; at the door'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
    await expect(canvas.getByText('Card')).not.toHaveClass('text-anchor')
    // A sum of typed numbers is typed.
    await expect(canvas.getByText('35.00 TMT')).not.toHaveClass('text-anchor')
  },
})

export const EveryOptionalField = meta.story({
  args: args(
    '$dollars persil 3kg x2 /taxi 185 was:210 period:2026-06..2026-11 orig:100try !refund rate:19.5 ^ramadan_2026 shop:ak_gaya @wife #home-ag ; a long note that does not fit in one cell',
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(18)
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
    const note = canvas.getByText(/^a long note/)
    await expect(note.scrollWidth).toBeGreaterThan(note.clientWidth)
    const box = canvas.getByRole('region', { name: 'Reads as' })
    await expect(box.scrollHeight).toBe(box.clientHeight)
  },
})

export const WithAPriceBeforeDiscount = meta.story({
  args: args('potato 185 was:210'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('185.00 TMT')).toBeVisible()
    await expect(canvas.getByText('210.00 TMT')).toBeVisible()
  },
})

export const WithAPercentOff = meta.story({
  args: args('potato 300 -10%'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('270.00 TMT')).not.toHaveClass('text-anchor')
    await expect(canvas.getByTitle('10% off')).toBeVisible()
    await expect(canvas.getByText('300.00 TMT')).not.toHaveClass('text-anchor')
  },
})

export const WithAPeriod = meta.story({
  args: args('/salary 9000 period:2026-06..2026-11'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Period')).toBeVisible()
    await expect(canvas.getByText('Jun – Nov 2026')).toBeVisible()
  },
})

export const WithAnOriginalAmount = meta.story({
  args: args('/taxi 900 orig:50usd'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Original amount')).toBeVisible()
    await expect(canvas.getByText('50.00 USD')).toBeVisible()
    await expect(canvas.getByText('900.00 TMT')).toBeVisible()
  },
})

export const ARefund = meta.story({
  args: args('potato 12 !refund'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Refund')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const ARefundOfIncome = meta.story({
  args: args('/salary 12 !refund'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('cannot be read')).toBeVisible()
  },
})

export const ARateFromTheList = meta.story({
  args: args('$dollars potato 5'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('19.2')).toHaveClass('text-anchor')
    await expect(canvas.getByTitle('from your rates')).toBeVisible()
  },
})

export const ATypedRate = meta.story({
  args: args('$dollars potato 5 rate:19.5'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('19.5')).toBeVisible()
    await expect(canvas.queryByTitle('from your rates')).toBeNull()
  },
})

export const NoRateForTheDay = meta.story({
  args: args('$dollars potato 5 date:11-30'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('none for this day')).toBeVisible()
  },
})

export const ATransfer = meta.story({
  args: args('$cash > $card 200+320 #home-ag ; savings'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'From',
      'To',
      'Amount',
      'Fee',
      'Tags',
      'Date',
      'Note',
    ])
    await expect(canvas.getByText('520.00 TMT')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const ADebt = meta.story({
  args: args('/debt @wife -500 #home-ag ; for the car'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Category',
      'Person',
      'Money out to Wife',
      'Wallet',
      'Tags',
      'Date',
      'Note',
    ])
    await expect(canvas.getByText('500.00 TMT')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const ADebtWithAnOriginalAmount = meta.story({
  args: args('/debt @wife +1950 orig:100usd'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Money in from Wife')).toBeVisible()
    await expect(canvas.getByText('1,950.00 TMT')).toBeVisible()
    await expect(canvas.getByText('100.00 USD')).toBeVisible()
  },
})

export const ADebtWithNoSignAndTwoPeople = meta.story({
  args: args('/debt @wife @my_son 500'),
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle('needs a sign, + or -')).toBeVisible()
    await expect(canvas.getByTitle('only one')).toBeVisible()
    await expect(canvas.queryByText('ready, Enter saves')).toBeNull()
  },
})

export const AnExchangeFromTheAmountIn = meta.story({
  args: args('$dollars > $cash 100 = 1950'),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'From',
      'To',
      'Amount out',
      'Amount in',
      'Rate',
      'Fee',
      'Tags',
      'Date',
      'Note',
    ])
    await expect(canvas.getByText('1,950.00 TMT').parentElement).toHaveAttribute('title', 'typed')
    // Worked out from the two typed amounts.
    await expect(canvas.getByText('1 USD = 19.5 TMT')).not.toHaveClass('text-anchor')
  },
})

export const AnExchangeFromTheRate = meta.story({
  args: args('$cash > $dollars 1950 rate:19.5'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('100.00 USD')).not.toHaveClass('text-anchor')
    await expect(canvas.getByText('100.00 USD').parentElement).toHaveAttribute(
      'title',
      'worked out',
    )
    await expect(canvas.getByText('1 USD = 19.5 TMT').parentElement).toHaveAttribute(
      'title',
      'typed',
    )
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const ATransferWithAFee = meta.story({
  args: args('$cash > $card 520 fee:5'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('5.00 TMT')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const AnExchangeWithNoAmountIn = meta.story({
  args: args('$dollars > $cash 100'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('needed')).toBeVisible()
    await expect(canvas.queryByText('ready, Enter saves')).toBeNull()
  },
})

export const AnExchangeWithNoRateForTheDay = meta.story({
  args: args('$dollars > $cash 100 = 1950 date:11-30'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('none for this day')).toBeVisible()
  },
})

export const AnUnfinishedTransfer = meta.story({
  args: args('$cash >'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('cannot be read')).toBeVisible()
    await expect(canvas.getAllByText('needed')).toHaveLength(2)
  },
})

export const FilledFromTheItem = meta.story({
  args: args('potato 11.64'),
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle('last with Potato')).toBeVisible()
    await expect(canvas.getByText('Taxi')).toHaveClass('text-anchor')
    // The wallet at the top.
    await expect(canvas.getByText('Cash')).toHaveClass('text-anchor')
    await expect(canvas.getByText('Potato')).not.toHaveClass('text-anchor')
  },
})

export const WithAQuantity = meta.story({
  args: args('/taxi x2 pack (40 item) 300'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('2 pack (40 item)')).toBeVisible()
  },
})

export const AUnitFilledFromTheItem = meta.story({
  args: args('potato x1.21 11.64'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1.21 kg')).toBeVisible()
    await expect(canvas.getByTitle('unit last with Potato')).toBeVisible()
  },
})

export const FilledFromAProduct = meta.story({
  args: args('persil 3kg x1 185'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Persil 3kg')).toBeVisible()
    await expect(canvas.getByText('Washing powder')).toBeVisible()
    await expect(canvas.getByTitle('of the product')).toBeVisible()
    await expect(canvas.getByText('1 pack (3 kg)')).toBeVisible()
    await expect(canvas.getByTitle('usual unit')).toBeVisible()
    await expect(canvas.getByTitle('last with Persil 3kg')).toBeVisible()
  },
})

export const WithAPricePerUnit = meta.story({
  args: args('potato x1.21 kg *9.62'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('11.64 TMT')).not.toHaveClass('text-anchor')
    await expect(canvas.getByTitle('1.21 × 9.62')).toBeVisible()
  },
})

export const APricePerUnitWithAPercentOff = meta.story({
  args: args('potato x1.21 kg *9.62 -10%'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('10.48 TMT')).not.toHaveClass('text-anchor')
    await expect(canvas.getByTitle('10% off')).toBeVisible()
    await expect(canvas.getByText('11.64 TMT')).not.toHaveClass('text-anchor')
    await expect(canvas.getByTitle('1.21 × 9.62')).toBeVisible()
  },
})

export const APricePerUnitWithNoQuantity = meta.story({
  args: args('potato *9.62'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('cannot be read')).toBeVisible()
  },
})

export const AnUnreadableQuantity = meta.story({
  args: args('potato x2 kg (40 item) 300'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('cannot be read')).toBeVisible()
  },
})

export const NoCategory = meta.story({
  args: args('20'),
})

export const WithPeople = meta.story({
  args: args('@wife @my_son chocolate 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife @My_son')).toBeVisible()
  },
})

export const APersonTypedTwice = meta.story({
  args: args('@wife @Wife 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const WithTags = meta.story({
  args: args('#home-ag #my_tag chocolate 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('#home-ag #My_tag')).toBeVisible()
  },
})

export const ATagTypedTwice = meta.story({
  args: args('#home-ag #Home-Ag 20'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const WithAnEventAndAShop = meta.story({
  args: args('^ramadan_2026 shop:ak_gaya potato 40'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('^Ramadan_2026')).toBeVisible()
    await expect(canvas.getByText('shop:Ak_gaya')).toBeVisible()
  },
})

const receipt = {
  shopId: 'ak-gaya',
  eventId: 'ramadan',
  personIds: ['wife'],
  tagIds: ['home-ag'],
}

export const OnAReceipt = meta.story({
  args: args('$card potato 40', receipt),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByTitle('receipt')).toHaveLength(5)
    await expect(canvas.getByTitle('typed, this line')).toBeVisible()
  },
})

export const ADroppedTagAndAnAddedPerson = meta.story({
  args: args('potato 40 #-home-ag @my_son', receipt),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife @My_son')).toBeVisible()
    await expect(canvas.queryByText('#home-ag')).toBeNull()
    await expect(canvas.getAllByTitle('receipt')).toHaveLength(4)
  },
})

export const NewNames = meta.story({
  args: args('mango 20 @Ali #trip ^Eid_2027 shop:Kopetdag'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('mango')).toHaveClass('text-caution', 'font-semibold')
    await expect(canvas.getByText('@Ali')).toBeVisible()
    await expect(canvas.getByText('^Eid_2027')).toBeVisible()
    await expect(canvas.getAllByTitle('new')).toHaveLength(5)
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

export const Unreadable = meta.story({
  args: args('/mango 20 $bank'),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('cannot be read')).toBeVisible()
    await expect(canvas.queryByText('ready, Enter saves')).toBeNull()
    await expect(canvas.getByRole('region', { name: 'Reads as' })).toHaveClass('border-danger-edge')
  },
})

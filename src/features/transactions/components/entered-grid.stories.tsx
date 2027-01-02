import { expect, mocked, userEvent, within } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import { gridFields } from '../logic/cell-value'
import { transferRow } from '../logic/grid-rows'
import { outHalf } from '../logic/transfer-fixture'
import { useGrid } from '../stores/grid'
import { EnteredGrid } from './entered-grid'
import { bought, products, rates, row, units } from './story-fixtures'

const looks = new Map<string, CategoryLook>([
  ['taxi', { name: 'Taxi', icon: 'car', color: 'blue' }],
  ['salary', { name: 'Salary', icon: 'banknote', color: 'teal' }],
])

const half = { ...outHalf, tagIds: [], note: '' }
const sameCurrency = transferRow({
  out: half,
  into: { ...half, id: 'into', walletId: 'home', amount: 52_000 },
})
const ofExchange = {
  ...half,
  id: 'exchange',
  walletId: 'dollars',
  amount: -10_000,
  tagIds: ['home-ag'],
  note: 'exchanged at the bazaar',
}
const exchange = transferRow({
  out: ofExchange,
  into: { ...ofExchange, id: 'exchange-into', walletId: 'cash', amount: 195_000 },
  fee: { ...ofExchange, id: 'exchange-fee', categoryId: 'commission', amount: -500 },
})

const packs = {
  quantity: 2000,
  unitId: 'unit-pack',
  sizeQuantity: 40_000,
  sizeUnitId: 'unit-item',
}

const neverSideways = async (grid: HTMLElement) => {
  const scroller = grid.parentElement!
  await expect(scroller.scrollWidth).toBe(scroller.clientWidth)
}

/** The last named column of each row stands under its head, whatever the row spans. */
async function linesUp(grid: HTMLElement) {
  const head = within(grid).getByRole('columnheader', { name: 'More' }).getBoundingClientRect()
  for (const one of within(grid).getAllByRole('row').slice(1)) {
    const { left, right } = within(one).getAllByRole('gridcell').at(-1)!.getBoundingClientRect()
    await expect([left, right]).toEqual([head.left, head.right])
  }
}

async function isWhole(shown: HTMLElement) {
  const box = shown.closest('.truncate')!
  await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth)
}

async function rowsAreEven(grid: HTMLElement) {
  for (const one of within(grid).getAllByRole('row').slice(1)) {
    await expect(one.getBoundingClientRect().height).toBe(40)
  }
}

const meta = preview.meta({
  component: EnteredGrid,
  args: {
    today: '2026-12-21',
    date: '2026-12-18',
    walletId: 'cash',
    rows: [
      row('a', {}),
      row('b', { amount: 900_000, categoryId: 'salary', itemId: null, note: '' }),
      row('c', { categoryId: null, toFinish: true, date: '2026-12-17' }),
    ],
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
      events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
      shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      units,
      products,
    },
    categories: [
      { id: 'taxi', name: 'Taxi', archived: 0 },
      { id: 'salary', name: 'Salary', archived: 0 },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
      { id: 'home', name: 'Home balance', currency: 'TMT', archived: 0 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    ],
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
    await expect(canvas.getByText('Nothing entered yet')).toBeVisible()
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
    await expect(canvas.getAllByText('−20.00 TMT')).toHaveLength(2)
  },
})

export const ArrowUpInATallGrid = meta.story({
  args: { rows: Array.from({ length: 30 }, (_, at) => row(`row-${at}`, {})) },
  beforeEach: () => {
    useGrid.setState({ selected: { rowId: 'row-29', col: 0 } })
  },
  decorators: [(Story) => <div className="grid h-80">{Story()}</div>],
  play: async ({ canvas }) => {
    const head = canvas.getAllByRole('rowgroup')[0]!
    for (let step = 0; step < 29; step++) {
      await userEvent.keyboard('{ArrowUp}')
      const cell = canvas.getByRole('gridcell', { selected: true })
      await expect(cell).toHaveFocus()
      await expect(cell.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        head.getBoundingClientRect().bottom,
      )
    }
  },
})

export const WithPeople = meta.story({
  args: { rows: [row('a', { personIds: ['wife', 'my-son'] })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@My_son @Wife')).toBeVisible()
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

export const ARefund = meta.story({
  args: { rows: [row('a', { amount: 1200, refund: true, note: 'returned, was expired' })] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('!refund')).toBeVisible()
    await expect(canvas.getByText('refund')).toBeVisible()
    await expect(canvas.getByText('12.00 TMT')).toBeVisible()
  },
})

export const ATransfer = meta.story({
  args: { rows: [row('a', { ...packs, amount: -30_000 }), sameCurrency] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('gridcell', { name: 'Transfer Cash → Home balance' }),
    ).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '> $Home_balance' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '40 item' })).toBeVisible()
    await expect(canvas.getByText('−520.00 TMT')).toBeVisible()
    await linesUp(canvas.getByRole('grid'))
    await neverSideways(canvas.getByRole('grid'))
  },
})

export const AnExchangeWithAFee = meta.story({
  args: { rows: [exchange, row('a', {})] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('gridcell', { name: '$Dollars > $Cash = 1950.00 fee:5.00' }),
    ).toBeVisible()
    await expect(canvas.getByText('−100.00 USD')).toBeVisible()
    await expect(canvas.getByText('+1,950.00 TMT')).toBeVisible()
    await rowsAreEven(canvas.getByRole('grid'))
    await neverSideways(canvas.getByRole('grid'))
  },
})

export const ARefusedMoreOfATransfer = meta.story({
  args: { rows: [row('a', {}), exchange] },
  beforeEach: () => {
    useGrid.setState({
      selected: { rowId: 'exchange', col: gridFields.indexOf('more') },
      rejected: {
        'exchange:more': {
          text: '> $Cash',
          reason: 'needs what arrived, such as = 1950',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not kept: needs what arrived, such as = 1950')).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '> $Cash' })).toBeInvalid()
    await neverSideways(canvas.getByRole('grid'))
  },
})

const lent = row('lent', {
  itemId: null,
  categoryId: 'debt',
  amount: -50_000,
  personIds: ['wife'],
  note: 'for the car',
})
const gotBack = row('back', {
  itemId: null,
  categoryId: 'debt',
  amount: 195_000,
  personIds: ['my-son'],
  tagIds: ['home-ag'],
  note: '',
  date: '2026-12-17',
  originalAmount: 10_000,
  originalCurrency: 'USD',
})

export const DebtTransactions = meta.story({
  args: { rows: [lent, gotBack, row('a', { ...packs, amount: -30_000 })] },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('gridcell', { name: 'Debt' })).toHaveLength(2)
    await expect(canvas.getByRole('gridcell', { name: '−500.00 TMT' })).toBeVisible()
    await expect(canvas.getByText('+1,950.00 TMT')).toBeVisible()
    await expect(canvas.getByText('orig:100.00usd date:2026-12-17')).toBeVisible()
    await linesUp(canvas.getByRole('grid'))
    await neverSideways(canvas.getByRole('grid'))
  },
})

export const ARefusedDebtAmountWithNoSign = meta.story({
  args: { rows: [row('a', {}), lent] },
  beforeEach: () => {
    useGrid.setState({
      selected: { rowId: 'lent', col: gridFields.indexOf('amount') },
      rejected: {
        'lent:amount': {
          text: '500',
          reason: 'needs a sign: -500 is money out, +500 is money in',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Not kept: needs a sign: -500 is money out, +500 is money in'),
    ).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '500' })).toBeInvalid()
    await neverSideways(canvas.getByRole('grid'))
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
      rejected: { 'a:amount': { text: '1.234', reason: 'at most 2 decimals' } },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not kept: at most 2 decimals')).toBeVisible()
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
  args: {
    rows: [row('a', { itemId: 'powder', productId: 'persil' }), row('b', { itemId: 'powder' })],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: 'Washing powder Persil 3kg' })).toBeVisible()
    const item = canvas.getAllByText('Washing powder')[0]!.getBoundingClientRect()
    const product = canvas.getByText('Persil 3kg').getBoundingClientRect()
    await expect(product.top).toBeGreaterThanOrEqual(item.bottom)
    await rowsAreEven(canvas.getByRole('grid'))
  },
})

export const InAnotherWallet = meta.story({
  args: { rows: [row('a', { walletId: 'home', toFinish: true }), row('b', {})] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('gridcell', { name: /^\$Home_balance \?/ })).toBeVisible()
    await expect(canvas.getAllByText(/\$/)).toHaveLength(1)
  },
})

export const EveryMark = meta.story({
  args: {
    rows: [
      row('saved', {}),
      row('to finish', { toFinish: true }),
      row('refund', { amount: 1200, refund: true }),
      row('not kept', {}),
      row('not saved', { saved: false, amount: null }),
      row('three', { amount: 1200, refund: true, toFinish: true }),
      row('two', { saved: false, amount: null }),
    ],
  },
  beforeEach: () => {
    const refused = { text: '1.234', reason: 'at most 2 decimals' }
    useGrid.setState({
      rejected: { 'not kept:amount': refused, 'three:amount': refused, 'two:amount': refused },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('to finish')).toHaveLength(2)
    await expect(canvas.getAllByText('refund')).toHaveLength(2)
    await expect(canvas.getAllByText('not kept')).toHaveLength(3)
    await expect(canvas.getAllByText('not saved')).toHaveLength(2)
    const marks = canvas.getAllByRole('row').map((one) => one.lastElementChild!)
    await expect(marks[1]!.textContent).toBe('')
    for (const [at, cell] of marks.slice(1).entries()) {
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = cell.firstElementChild!
      await expect([at, scrollWidth, scrollHeight]).toEqual([at, clientWidth, clientHeight])
    }
    await rowsAreEven(canvas.getByRole('grid'))
    await neverSideways(canvas.getByRole('grid'))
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
    await expect(canvas.getAllByRole('gridcell', { name: 'pack' })).toHaveLength(2)
    await expect(canvas.getByRole('gridcell', { name: '1.21' })).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '−11.64 TMT' })).toBeVisible()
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
      rejected: { 'a:qty': { text: '1.2345', reason: 'at most 3 decimals' } },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not kept: at most 3 decimals')).toBeVisible()
    await expect(canvas.getByRole('gridcell', { name: '1.2345' })).toBeInvalid()
  },
})

const full = {
  ...packs,
  itemId: 'long',
  amount: -1_250_000_000,
  personIds: ['ali'],
  tagIds: ['home-ag'],
  eventId: 'ramadan',
  note: 'for the guests who come on Friday',
  toFinish: true,
}

const ofWidth = (width: string) => (Story: () => React.JSX.Element) => (
  <div className={width}>{Story()}</div>
)

const titles = (grid: HTMLElement) =>
  within(grid)
    .getAllByRole('columnheader')
    .map(({ textContent }) => textContent)

/** What identifies a row is whole, whatever is folded. */
async function readable(grid: HTMLElement) {
  await isWhole(within(grid).getByText('Samsung refrigerator'))
  for (const amount of within(grid).getAllByText('−12,500,000.00 TMT')) {
    await isWhole(amount)
  }
  for (const person of within(grid).queryAllByText('@Ali_Orazow')) {
    await isWhole(person)
  }
  await linesUp(grid)
  await neverSideways(grid)
}

/** The width of the grid at 1440 px, where the event and the note are folded. */
export const ANarrowPane = meta.story({
  args: {
    rows: [
      row('a', full),
      row('b', { itemId: null, categoryId: 'debt', amount: -1_250_000_000, personIds: ['ali'] }),
      row('c', { quantity: 1210, unitId: 'kg' }),
    ],
    looks: new Map([...looks, ['debt', { name: 'Debt', icon: 'handshake', color: 'indigo' }]]),
    items: [
      { id: 'ride', name: 'Ride' },
      { id: 'long', name: 'Samsung refrigerator' },
    ],
    names: { ...meta.input.args.names, people: [{ id: 'ali', name: 'Ali Orazow' }] },
  },
  decorators: [ofWidth('w-[866px]')],
  play: async ({ canvas }) => {
    const grid = canvas.getByRole('grid')
    await expect(titles(grid).slice(-4)).toEqual(['Category', 'People', 'Tags', 'More'])
    await expect(
      canvas.getByText('^Ramadan_2026 ? ; for the guests who come on Friday'),
    ).toBeVisible()
    await readable(grid)
  },
})

export const ANarrowPaneOnAReceipt = ANarrowPane.extend({ args: { onReceipt: true } })

/** At 1280 px. */
export const WithTagsFolded = meta.story({
  args: ANarrowPane.input.args,
  decorators: [ofWidth('w-[706px]')],
  play: async ({ canvas }) => {
    const grid = canvas.getByRole('grid')
    await expect(titles(grid).slice(-3)).toEqual(['Category', 'People', 'More'])
    await expect(canvas.getByText(/^#home-ag \^Ramadan_2026 \? ;/)).toBeVisible()
    await readable(grid)
  },
})

export const WithTagsFoldedOnAReceipt = WithTagsFolded.extend({ args: { onReceipt: true } })

async function hasIconsOnly(grid: HTMLElement) {
  const category = within(grid).getAllByRole('gridcell', { name: 'Taxi' })[0]!
  await expect(category).toHaveAttribute('title', 'Taxi')
  await expect(category.clientWidth).toBeLessThan(40)
  await expect(within(grid).getByRole('gridcell', { name: 'Debt' })).toHaveAttribute(
    'title',
    'Debt',
  )
}

const withNoMarks = ANarrowPane.input.args.rows.map((one) => ({ ...one, toFinish: false }))

/** At 1024 px, where the names may be cut but the people keep their column. */
export const TheNarrowestPane = meta.story({
  args: { ...ANarrowPane.input.args, rows: withNoMarks },
  decorators: [ofWidth('w-[490px]')],
  play: async ({ canvas }) => {
    const grid = canvas.getByRole('grid')
    await expect(titles(grid).slice(-3)).toEqual(['Category', 'People', 'More'])
    await isWhole(canvas.getAllByText('−12,500,000.00 TMT')[0]!)
    await expect(
      canvas.getByText('Samsung refrigerator').closest('td')!.clientWidth,
    ).toBeGreaterThan(90)
    await hasIconsOnly(grid)
    await neverSideways(grid)
  },
})

export const TheNarrowestPaneOnAReceipt = meta.story({
  args: { ...ANarrowPane.input.args, rows: withNoMarks, onReceipt: true },
  decorators: [ofWidth('w-[490px]')],
  play: async ({ canvas }) => {
    const grid = canvas.getByRole('grid')
    await expect(titles(grid).slice(-2)).toEqual(['Category', 'More'])
    await expect(canvas.getByText(/^@Ali_Orazow #home-ag \^Ramadan_2026/)).toBeVisible()
    await isWhole(canvas.getAllByText('−12,500,000.00 TMT')[0]!)
    await hasIconsOnly(grid)
    await neverSideways(grid)
  },
})

const narrow = {
  decorators: [ofWidth('w-[600px]')],
}

export const InAnotherWalletInANarrowPane = InAnotherWallet.extend(narrow)

export const EveryMarkInANarrowPane = EveryMark.extend(narrow)

export const EveryMarkOnAReceipt = EveryMark.extend({
  args: { onReceipt: true },
  decorators: [ofWidth('w-[490px]')],
})

export const WithAProductInANarrowPane = WithAProduct.extend(narrow)

export const TransfersInANarrowPane = meta.story({
  args: {
    rows: [
      sameCurrency,
      transferRow({
        ...exchange.transfer!,
        into: { ...ofExchange, id: 'exchange-into', walletId: 'long', amount: 195_000_000 },
      }),
    ],
    wallets: [
      ...meta.input.args.wallets,
      { id: 'long', name: 'The savings of the whole family', currency: 'TMT', archived: 0 },
    ],
  },
  decorators: [ofWidth('w-[600px]')],
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^\$Dollars > .* ; exchanged at the bazaar$/)).toBeVisible()
    await neverSideways(canvas.getByRole('grid'))
  },
})

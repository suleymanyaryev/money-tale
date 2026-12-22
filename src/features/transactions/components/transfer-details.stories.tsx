import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import type { ListedTransaction } from '../logic/day-cards'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { products, rates, units } from './story-fixtures'
import { TransferDetails } from './transfer-details'

const out: ListedTransaction = {
  id: 'out',
  date: '2026-12-18',
  walletId: 'cash',
  amount: -52_000,
  rate: 1,
  categoryId: 'transfer',
  itemId: null,
  productId: null,
  personIds: [],
  tagIds: ['gift'],
  eventId: null,
  shopId: null,
  note: 'savings',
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
  transferId: 'transfer-1',
}
const exchange = {
  out: { ...out, walletId: 'dollars', amount: -10_000 },
  into: { ...out, id: 'into', walletId: 'cash', amount: 195_000 },
  fee: { ...out, id: 'fee', walletId: 'dollars', amount: -500, categoryId: 'commission' },
}

const meta = preview.meta({
  component: TransferDetails,
  args: {
    transfer: { out, into: { ...out, id: 'into', walletId: 'home', amount: 52_000 } },
    today: '2026-12-21',
    names: {
      people: [],
      tags: [{ id: 'gift', name: 'gift' }],
      events: [],
      shops: [],
      units,
      products,
    },
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
      { id: 'home', name: 'Home Balance', currency: 'TMT', archived: 0 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    ],
    rates,
  },
  beforeEach: () => {
    useDetails.setState({ field: 'from', editing: undefined, focus: false })
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="max-w-3xl p-5">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const OneCurrency = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Transfer' })).toBeVisible()
    await expect(canvas.queryByRole('rowheader', { name: 'Amount in' })).toBeNull()
    await expect(canvas.getByText('lost 520.00 TMT')).toBeVisible()
    await expect(canvas.getByText('gained 520.00 TMT')).toBeVisible()
    await expect(
      canvas.getByText('$Cash > $Home_Balance 520.00 #gift date:2026-12-18 ; savings'),
    ).toBeVisible()
  },
})

export const AnExchangeWithAFee = meta.story({
  args: { transfer: exchange },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('lost 100.00 USD')).toBeVisible()
    await expect(canvas.getByText('gained 1,950.00 TMT')).toBeVisible()
    await expect(canvas.getByText('1 USD = 19.5 TMT')).toBeVisible()
    await expect(canvas.getByText('−5.00 USD, Commission')).toBeVisible()
    await expect(
      canvas.getByText(
        '$Dollars > $Cash 100.00 = 1950.00 fee:5.00 #gift date:2026-12-18 ; savings',
      ),
    ).toBeVisible()
  },
})

export const EditingTheFee = meta.story({
  beforeEach: () => {
    useDetails.setState({ field: 'fee', editing: '' })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Edit fee' })).toHaveValue('')
  },
})

export const ARefusedWallet = meta.story({
  beforeEach: () => {
    useGrid.setState({
      rejected: {
        'out:from': {
          text: 'Home Balance',
          reason: 'A transfer is between two different wallets.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Home Balance · A transfer is between two different wallets.'),
    ).toBeVisible()
    await expect(canvas.getByText('not kept')).toBeVisible()
  },
})

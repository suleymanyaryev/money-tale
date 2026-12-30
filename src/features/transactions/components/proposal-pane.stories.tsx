import { expect, mocked, screen, waitFor } from 'storybook/test'
import { useLiveAnswer, useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import type { CategoryLook } from '../logic/category-looks'
import { gridFields } from '../logic/cell-value'
import type { ProposalRow } from '../logic/proposal'
import { nearMatch, newItem, noItem, partOfEarlier } from '../logic/row-reasons'
import { newName } from '../logic/typed-name'
import { useGrid } from '../stores/grid'
import { ProposalPane } from './proposal-pane'
import { products, rates, units } from './story-fixtures'

const proposed = (id: string, extra: Partial<ProposalRow>): ProposalRow => ({
  id,
  printedText: id,
  itemId: null,
  productId: null,
  categoryId: 'food',
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  amount: 1200,
  priceBeforeDiscount: null,
  unitPrice: null,
  note: '',
  reasons: [],
  ...extra,
})
const shop = newName('shop', 'Yimpaş')
const item = newName('item', 'COREK AK 400G')

const header = {
  date: '2026-12-18',
  walletId: 'cash',
  shopId: shop.id,
  newNames: [shop],
  eventId: null,
  personIds: [],
  tagIds: ['home-ag'],
  note: '',
  printedTotal: 8950,
}
const warnings = { discount: undefined, unplaced: [], doubts: [] }

const meta = preview.meta({
  component: ProposalPane,
  args: {
    adding: true,
    today: '2026-12-21',
    proposal: {
      header,
      warnings,
      rows: [
        proposed('SUT 1L', { itemId: 'milk', quantity: 2000, unitId: 'unit-item', amount: 2400 }),
        proposed('COREK_AK 400G', {
          itemId: item.id,
          newNames: [item],
          reasons: [newItem],
          amount: 4050,
        }),
        proposed('4600 1234', { categoryId: null, reasons: [noItem], amount: 1000 }),
        proposed('CAY', {
          itemId: 'tea',
          reasons: [nearMatch('CAY 100G'), partOfEarlier('unit')],
          amount: 1500,
          priceBeforeDiscount: 2000,
        }),
      ],
    },
    looks: new Map<string, CategoryLook>([
      ['food', { name: 'Food', icon: 'shopping-basket', color: 'green' }],
    ]),
    lastUsed: { lastCategories: {}, lastProductCategories: {}, lastUnits: {} },
    rates,
    items: [
      { id: 'milk', name: 'Milk' },
      { id: 'tea', name: 'Tea' },
    ],
    names: {
      people: [],
      tags: [{ id: 'home-ag', name: 'home-ag' }],
      events: [],
      shops: [],
      units,
      products,
    },
    categories: [{ id: 'food', name: 'Food', kind: 'expense', archived: 0 }],
    wallets: [{ id: 'cash', name: 'Home balance', currency: 'TMT', archived: 0 }],
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
    mocked(useLiveAnswer).mockReturnValue({ rows: undefined, isCurrent: true })
    useGrid.setState({ selected: { rowId: 'SUT 1L', col: 0 }, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="h-[600px] w-[1064px] max-w-full">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Proposed = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Proposal, nothing saved yet')).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Shop' })).toHaveValue('Create “Yimpaş”')
    await expect(canvas.getByRole('gridcell', { name: 'Milk' })).toHaveFocus()
    await expect(canvas.getByRole('gridcell', { name: /^Create/ })).toBeVisible()
    await expect(canvas.getByText(/3 rows to check/)).toBeVisible()
  },
})

export const Discarding = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Discard the scan' }))
    await expect(await screen.findByRole('dialog', { name: 'Discard this scan?' })).toBeVisible()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep it' })).toHaveFocus())
  },
})

export const NoRows = meta.story({
  args: { proposal: { header, rows: [], warnings } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No rows in this proposal')).toBeVisible()
  },
})

const atYimpas = { ...header, shopId: 'yimpas', newNames: undefined, printedTotal: 1900 }

/** With each thing that does not fit in the rows. */
export const Warned = meta.story({
  args: {
    proposal: {
      header: atYimpas,
      rows: [proposed('SUT 1L', { itemId: 'milk', amount: 2400 })],
      warnings: {
        discount: 'Arzanladyş (karta) -5,00',
        unplaced: ['KDV 15% girizilen   23,33', 'Bonus: 12 bal'],
        doubts: ['shop name', 'date', 'printed total'],
      },
    },
    names: {
      people: [],
      tags: [{ id: 'home-ag', name: 'home-ag' }],
      events: [],
      shops: [{ id: 'yimpas', name: 'Yimpaş' }],
      units,
      products,
    },
  },
  beforeEach: () => {
    mocked(useLiveAnswer).mockReturnValue({ rows: [{ id: 'saved' }], isCurrent: true })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Yimpaş, 18 Dec 2026, 19.00/)).toBeVisible()
    await expect(canvas.getByText('5.00 too much')).toBeVisible()
    await expect(canvas.getByRole('note', { name: 'Not in any row' })).toBeVisible()
  },
})

/** After Accept, which saves nothing while a value that a cell holds cannot be saved. */
export const Refused = meta.story({
  args: {
    proposal: {
      header,
      rows: [proposed('SUT 1L', { itemId: 'milk', amount: 2400, priceBeforeDiscount: 2000 })],
      warnings,
    },
  },
  beforeEach: () => {
    const amount = gridFields.indexOf('amount')
    useGrid.setState({
      selected: { rowId: 'SUT 1L', col: amount },
      rejected: {
        'SUT 1L:amount': {
          reason: 'The price before discount must be more than the amount.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    const cell = canvas.getByRole('gridcell', { name: '24.00 TMT' })
    await expect(cell).toHaveFocus()
    await expect(cell).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByText(/^Not kept: The price before discount/)).toBeVisible()
  },
})

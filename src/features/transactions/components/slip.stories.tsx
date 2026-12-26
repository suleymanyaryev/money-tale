import { expect, userEvent, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { headerRowId } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { Slip } from './slip'
import { rates } from './story-fixtures'

const filled = {
  id: 'r1',
  date: '2026-12-18',
  walletId: 'card',
  shopId: 'ak-gaya',
  eventId: 'ramadan',
  personIds: ['wife', 'son'],
  tagIds: ['home-ag'],
  note: 'For the guests',
  printedTotal: null,
}
const lines = [
  { walletId: 'card', amount: -124_000 },
  { walletId: 'cash', amount: -3050 },
  { walletId: 'card', amount: 500 },
]

const meta = preview.meta({
  component: Slip,
  args: {
    receipt: {
      id: null,
      date: '2026-12-18',
      walletId: 'cash',
      shopId: null,
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    },
    lines: [],
    rates,
    today: '2026-12-21',
    wallets: [
      { id: 'cash', name: 'Home balance', currency: 'TMT', archived: 0 },
      { id: 'card', name: 'Card', currency: 'TMT', archived: 0 },
      { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    ],
    names: {
      people: [
        { id: 'wife', name: 'Wife' },
        { id: 'son', name: 'Son' },
      ],
      tags: [
        { id: 'home-ag', name: 'home-ag' },
        { id: 'gift', name: 'gift' },
      ],
      events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
      shops: [
        { id: 'ak-gaya', name: 'Ak gaya' },
        { id: 'bereket', name: 'Bereket bazaar' },
      ],
      units: [],
      products: [],
    },
  },
  beforeEach: () => {
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  decorators: [(Story) => <div className="grid h-[560px] w-[250px]">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Shop' })).toHaveValue('')
    await expect(canvas.getByRole('textbox', { name: 'Wallet' })).toHaveValue('Home balance')
  },
})

export const Filled = meta.story({
  args: { receipt: filled, lines },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Shop' })).toHaveValue('Ak gaya')
    await expect(canvas.getByRole('textbox', { name: 'Tags' })).toHaveValue('#home-ag')
    await expect(canvas.getByRole('textbox', { name: 'People' })).toHaveValue('@Wife @Son')
    await expect(canvas.getByRole('textbox', { name: 'Event' })).toHaveValue('^Ramadan_2026')
    await expect(canvas.getByText('no printed total')).toBeVisible()
  },
})

export const Matching = meta.story({
  args: { receipt: { ...filled, printedTotal: 126_550 }, lines },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('matches')).toBeVisible()
  },
})

export const Missing = meta.story({
  args: { receipt: { ...filled, printedTotal: 129_050 }, lines },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('25.00 missing')).toBeVisible()
  },
})

export const TooMuch = meta.story({
  args: { receipt: { ...filled, printedTotal: 126_050 }, lines },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('5.00 too much')).toBeVisible()
  },
})

export const ALineInAnotherCurrency = meta.story({
  args: {
    receipt: { ...filled, printedTotal: 126_550 },
    lines: [...lines, { walletId: 'dollars', amount: -1000 }],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1 in USD, not counted')).toBeVisible()
    await expect(canvas.getByText('matches')).toBeVisible()
  },
})

export const ARefusedValue = meta.story({
  beforeEach: () => {
    useGrid.setState({
      rejected: {
        [`${headerRowId}:date`]: {
          text: '13-45',
          reason: 'Type a real day, such as 12-18 or 2026-12-18.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Date' })).toHaveValue('13-45')
    await expect(canvas.getByRole('status')).toHaveTextContent('Not kept. Type a real day')
  },
})

export const EditingTheTags = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Tags' }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Edit tags' }), '#home-ag #ga')
    await expect(canvas.getByRole('option', { name: /Create/ })).toBeVisible()
  },
})

export const EditingTheShop = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Shop' }))
    const input = canvas.getByRole('textbox', { name: 'Edit shop name' })
    await expect(input).toHaveFocus()
    await userEvent.type(input, 'ak')
    await expect(canvas.getByRole('option', { name: 'Ak gaya' })).toBeVisible()
  },
})

export const ARefusedDiscount = meta.story({
  args: { receipt: filled, lines },
  beforeEach: () => {
    useGrid.setState({
      rejected: {
        [`${headerRowId}:discount`]: {
          text: '120%',
          reason: 'Type a percent above 0 and below 100.',
        },
      },
    })
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Discount' })).toHaveValue('120%')
    await expect(canvas.getByRole('status')).toHaveTextContent('Not kept. Type a percent above 0')
  },
})

const million = {
  receipt: { ...filled, printedTotal: 1_250_185_000 },
  lines: [{ walletId: 'card', amount: -1_250_000_000 }],
}

/** Every field, the check and the button are there without scrolling, and no value is cut. */
async function showsAll(slip: HTMLElement) {
  await expect(slip.scrollHeight).toBe(slip.clientHeight)
  await expect(slip.scrollWidth).toBe(slip.clientWidth)
  const fields = within(slip).getAllByRole<HTMLInputElement>('textbox')
  await expect(fields.map((field) => field.getAttribute('aria-label'))).toEqual([
    'Shop',
    'Date',
    'Wallet',
    'Tags',
    'People',
    'Event',
    'Note',
    'Discount',
    'Printed total',
  ])
  for (const field of fields) {
    await expect(field).toBeVisible()
    await expect([field.value, field.scrollWidth]).toEqual([field.value, field.clientWidth])
  }
  await expect(within(slip).getByText('1,850.00 missing')).toBeVisible()
  await expect(within(slip).getByRole('button', { name: /^Close receipt/ })).toBeVisible()
}

/** Above the grid, as wide as the add pane is at 1280 px. */
export const AboveTheGrid = meta.story({
  args: million,
  decorators: [(Story) => <div className="grid self-start w-[706px]">{Story()}</div>],
  play: async ({ canvas }) => {
    const slip = canvas.getByRole('complementary', { name: 'Receipt' })
    await showsAll(slip)
    await expect(slip.clientHeight).toBeLessThan(150)
  },
})

/** At 1440 px. */
export const AboveAWiderGrid = AboveTheGrid.extend({
  decorators: [
    (Story: () => React.JSX.Element) => <div className="grid self-start w-[866px]">{Story()}</div>,
  ],
})

/** At 1024 px, with the total check under the fields. */
export const AboveTheNarrowestGrid = meta.story({
  args: million,
  decorators: [(Story) => <div className="grid self-start w-[490px]">{Story()}</div>],
  play: async ({ canvas }) => {
    const slip = canvas.getByRole('complementary', { name: 'Receipt' })
    await showsAll(slip)
    await expect(slip.clientHeight).toBeLessThan(255)
  },
})

export const ARefusedValueAboveTheGrid = ARefusedValue.extend({
  decorators: [
    (Story: () => React.JSX.Element) => <div className="grid self-start w-[706px]">{Story()}</div>,
  ],
})

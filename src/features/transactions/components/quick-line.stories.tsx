import { expect, mocked, userEvent } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import type { Purchase } from '../logic/last-price'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { QuickLine } from './quick-line'

const bought = (extra: Partial<Purchase> = {}): Purchase & { itemId: string; productId: null } => ({
  itemId: 'potato',
  productId: null,
  amount: -30_000,
  currency: 'TMT',
  quantity: 2000,
  unitId: 'unit-pack',
  sizeQuantity: null,
  sizeUnitId: null,
  shopId: 'ak-gaya',
  date: '2026-12-12',
  createdAt: '2026-12-12T10:00:00.000Z',
  ...extra,
})

const meta = preview.meta({
  component: QuickLine,
  args: {
    categories: [
      { id: 'taxi', name: 'Taxi' },
      { id: 'salary', name: 'Salary' },
    ],
    wallets: [
      { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
      { id: 'card', name: 'Card', currency: 'TMT', archived: 0 },
    ],
    items: [
      { id: 'potato', name: 'Potato' },
      { id: 'powder', name: 'Washing powder' },
    ],
    names: {
      people: [{ id: 'wife', name: 'Wife' }],
      tags: [{ id: 'home-ag', name: 'home-ag' }],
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
    lastCategories: {},
    lastProductCategories: {},
    lastUnits: {},
    date: '2026-12-18',
    walletId: 'cash',
    today: '2026-12-18',
    initialText: '',
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
    useBatch.setState({ ids: [], empty: {} })
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  // At the foot, as on the page, with room above for the suggestions.
  decorators: [
    (Story) => (
      <div className="flex min-h-dvh items-end">
        <div className="w-[900px]">{Story()}</div>
      </div>
    ),
  ],
  parameters: { layout: 'fullscreen' },
})

export const EmptyBatchWithExamples = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Example lines' })).toBeVisible()
  },
})

export const ALineThatIsRead = meta.story({
  args: { initialText: '/taxi 20+15 $card ; at the door' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Enter saves the line · Esc clears it')).toBeVisible()
  },
})

export const WithSuggestions = meta.story({
  args: { initialText: 'pot' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'Potato' })).toBeVisible()
  },
})

export const WithProductsAndItems = meta.story({
  args: { initialText: 'p' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Products' })).toBeVisible()
    await expect(canvas.getByRole('group', { name: 'Items' })).toBeVisible()
    await expect(canvas.getByRole('group', { name: 'Create' })).toBeVisible()
  },
})

export const WithUnitSuggestions = meta.story({
  args: { initialText: 'potato 300 x2 pa' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('option', { name: 'pack' })).toBeVisible()
    await expect(canvas.getByRole('option', { name: 'Create unit “pa”' })).toBeVisible()
  },
})

export const SuggestionsMoveNothing = meta.story({
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([bought()])
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    const places = () =>
      [input, canvas.getByRole('region', { name: 'Reads as' })].map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect()
        return { x, y, width, height }
      })
    // Something typed already, as the examples go with the first letter.
    await userEvent.type(input, '5 ')
    const before = places()
    for (const [name, option] of [
      ['pot', 'Potato'],
      ['pers', /^Persil 3kg/],
      ['/ta', 'Taxi'],
      ['$ca', 'Cash'],
      ['@wi', 'Wife'],
      ['#ho', 'home-ag'],
      ['^ra', 'Ramadan 2026'],
      ['shop:ak', 'Ak gaya'],
      ['x2 pac', 'pack'],
    ] as const) {
      await userEvent.type(input, name)
      await expect(canvas.getByRole('option', { name: option })).toBeVisible()
      const popover = canvas.getByRole('listbox').parentElement!.getBoundingClientRect()
      await expect(popover.width).toBe(before[0]!.width)
      await expect(popover.bottom).toBeLessThanOrEqual(before[0]!.y)
      await expect(popover.top).toBeGreaterThanOrEqual(0)
      await expect(places()).toEqual(before)
      await expect(input).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect(canvas.queryByRole('listbox')).toBeNull()
      await expect(places()).toEqual(before)
      await userEvent.type(input, '{Backspace}'.repeat(name.length))
    }
    await userEvent.type(input, 'x2 pack potato ')
    await expect(canvas.getByText(/^last 150\.00/)).toBeVisible()
    await expect(places()).toEqual(before)
    await userEvent.type(input, '{Backspace}'.repeat('x2 pack potato '.length))
    await userEvent.type(input, 'ariel{ArrowUp}{Enter}')
    const item = canvas.getByRole('textbox', { name: 'Item of “ariel”' })
    await userEvent.type(item, 'pow')
    await expect(canvas.getByRole('option', { name: 'Washing powder' })).toBeVisible()
    await expect(places()).toEqual(before)
    await userEvent.keyboard('{Escape}')
    await expect(input).toHaveFocus()
  },
})

export const ARefusal = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Quick line' }), '{Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Nothing saved.')
  },
})

export const SeveralLines = meta.story({
  args: { initialText: 'mango 4\n/groceries 12.50\n$safe 30 ; paid at the door' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Quick line' }))
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText(/^0 saved, 3 left\./)).toBeVisible()
  },
})

export const MoreLinesThanItGrowsTo = meta.story({
  args: { initialText: Array.from({ length: 10 }, (_, at) => `mango ${at + 1}`).join('\n') },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    await expect(input.scrollHeight).toBeGreaterThan(input.clientHeight)
  },
})

const purchased = (extra: Partial<Purchase>) => () => {
  mocked(useLiveQuery).mockReturnValue([bought(extra)])
}

export const LastPriceAtThisShop = meta.story({
  args: { initialText: 'potato x1.21 kg 11.64 shop:ak_gaya ' },
  beforeEach: purchased({ amount: -920, quantity: 1000, unitId: 'kg' }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('last 9.20/kg here, 12 Dec')).toBeVisible()
  },
})

export const LastPriceAtAnotherShop = meta.story({
  args: { initialText: 'potato x1.21 kg ' },
  beforeEach: purchased({ amount: -880, quantity: 1000, unitId: 'kg', date: '2026-12-02' }),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('last 8.80/kg at Ak gaya, 2 Dec')).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /^Tab/ })).toBeNull()
  },
})

export const LastPriceWithAProposal = meta.story({
  args: { initialText: 'potato x2 pack ' },
  beforeEach: purchased({}),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Tab 300.00' })).toBeVisible()
  },
})

export const LastPriceBesideALongText = meta.story({
  args: { initialText: 'potato x2 pack ; the big ones from the shelf at the back, for the w' },
  beforeEach: purchased({}),
  play: async ({ canvas }) => {
    const hint = canvas.getByText(/^last 150\.00/)
    await expect(hint.scrollWidth).toBeGreaterThan(hint.clientWidth)
    // The chip stays in view, and what is typed goes on before it.
    const input = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' })
    await userEvent.type(input, 'hole family and more, and for the guests who come on Friday')
    const field = input.getBoundingClientRect()
    const chip = canvas.getByRole('button', { name: 'Tab 300.00' }).getBoundingClientRect()
    await expect(chip.right).toBeLessThanOrEqual(field.right)
    await expect(chip.left).toBeGreaterThan(field.left)
    await expect(field.right - chip.left).toBeLessThan(
      Number.parseFloat(getComputedStyle(input).paddingRight),
    )
  },
})

export const LastPriceOnTheSecondLine = meta.story({
  args: { initialText: '/taxi 20\npotato x2 pack ' },
  beforeEach: purchased({}),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    const hint = canvas.getByText(/^last 150\.00/).getBoundingClientRect()
    const { bottom } = input.getBoundingClientRect()
    await expect(hint.bottom).toBeLessThan(bottom)
    await expect(hint.top).toBeGreaterThan(bottom - 40)
  },
})

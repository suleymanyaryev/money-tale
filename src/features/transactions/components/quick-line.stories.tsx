import { expect, mocked, screen, userEvent, waitFor } from 'storybook/test'
import { useLiveQuery } from '@/db/use-live-query'
import preview from '../../../../.storybook/preview'
import type { Purchase } from '../logic/last-price'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { QuickLine } from './quick-line'
import { bought, products, rates, units } from './story-fixtures'

const packsOfPotato = {
  itemId: 'potato',
  amount: -30_000,
  quantity: 2000,
  unitId: 'unit-pack',
}

const meta = preview.meta({
  component: QuickLine,
  args: {
    categories: [
      { id: 'taxi', name: 'Taxi', kind: 'expense' },
      { id: 'salary', name: 'Salary', kind: 'income' },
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
      events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
      shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      units,
      products,
    },
    lastUsed: { lastCategories: {}, lastProductCategories: {}, lastUnits: {} },
    rates,
    date: '2026-12-18',
    walletId: 'cash',
    today: '2026-12-18',
    initialText: '',
  },
  beforeEach: () => {
    mocked(useLiveQuery).mockReturnValue([])
    useEntered.setState({ ids: [], empty: {} })
    useGrid.setState({ selected: undefined, editing: undefined, rejected: {} })
  },
  // At the foot, as on the page, with room above for the suggestions. Wide enough for the quick
  // line and "Reads as" side by side.
  decorators: [
    (Story) => (
      <div className="flex min-h-dvh items-end">
        <div className="w-[960px]">{Story()}</div>
      </div>
    ),
  ],
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'desktop' } },
})

const boxes = () => ({
  input: screen.getByRole('textbox', { name: 'Quick line' }),
  readsAs: screen.getByRole('region', { name: 'Reads as' }),
})

async function expectSideBySide() {
  const { input, readsAs } = boxes()
  const line = input.getBoundingClientRect()
  const reads = readsAs.getBoundingClientRect()
  await expect(reads.left).toBeGreaterThan(line.right)
  await expect([reads.top, reads.height]).toEqual([line.top, line.height])
  await expect(readsAs.scrollHeight).toBe(readsAs.clientHeight)
}

export const NothingEntered = meta.story({
  play: async ({ canvas }) => {
    await expectSideBySide()
    await expect(canvas.queryByRole('list', { name: 'Example lines' })).toBeNull()
  },
})

export const WithTheExamplesOpen = meta.story({
  play: async ({ canvas }) => {
    const link = canvas.getByRole('button', { name: 'Examples' })
    const { input } = boxes()
    const before = input.getBoundingClientRect()
    await userEvent.click(link)
    const examples = canvas.getByRole('list', { name: 'Example lines' })
    await expect(examples.getBoundingClientRect().bottom).toBeLessThanOrEqual(before.top)
    await expect(input.getBoundingClientRect().top).toBe(before.top)
    await userEvent.click(link)
    await expect(canvas.queryByRole('list', { name: 'Example lines' })).toBeNull()
    await userEvent.click(link)
  },
})

export const ALineThatIsRead = meta.story({
  args: { initialText: '/taxi 20+15 $card ; at the door' },
  play: async ({ canvas }) => {
    const hint = canvas.getByRole('status')
    await expect(hint).toHaveTextContent(
      'Enter saves · Shift+Enter a new line · Esc clears the line',
    )
    await expectSideBySide()
    // Nothing under the hint but the padding of the whole.
    const { bottom } = boxes().input.parentElement!.parentElement!.getBoundingClientRect()
    await expect(bottom - hint.getBoundingClientRect().bottom).toBeLessThan(2)
  },
})

export const ARefusedPiece = meta.story({
  args: { initialText: '/mango 20' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    const status = canvas.getByRole('status')
    const { top } = input.getBoundingClientRect()
    await expect(status).toHaveTextContent(/^\/mango: no category · Enter saves/)
    await expect(canvas.getByText('cannot be read')).toBeVisible()
    await expectSideBySide()
    await userEvent.clear(input)
    await expect(status).not.toHaveTextContent('no category')
    await expect(input.getBoundingClientRect().top).toBe(top)
    await userEvent.type(input, '/mango 20')
    await expect(status).toHaveTextContent(/^\/mango: no category/)
    await expect(input.getBoundingClientRect().top).toBe(top)
  },
})

export const AWarning = meta.story({
  args: { initialText: '@wife @Wife 20' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Wife twice, kept once')).toBeVisible()
    await expect(canvas.getByText('ready, Enter saves')).toBeVisible()
  },
})

const everyField =
  'potato x2 pack 185 was:210 period:2026-06..2026-11 orig:50usd !refund @wife #home-ag ; the sacks'

export const SixLinesAndEveryOptionalField = meta.story({
  args: { initialText: `1\n2\n3\n4\n5\n6\n7\n${everyField}` },
  play: async ({ canvas }) => {
    const { input, readsAs } = boxes()
    // Without a click, which would put the cursor on another line.
    input.focus()
    await expect(canvas.getByText('Original amount')).toBeVisible()
    await expect(input.scrollHeight).toBeGreaterThan(input.clientHeight)
    await expectSideBySide()
    const { height } = readsAs.getBoundingClientRect()
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}')
    await userEvent.keyboard('{Backspace}')
    await expect(readsAs.getBoundingClientRect().height).toBe(height)
  },
})

export const TooNarrowForBoth = meta.story({
  args: { initialText: '/taxi 20' },
  decorators: [(Story) => <div className="w-[700px]">{Story()}</div>],
  play: async () => {
    const { input, readsAs } = boxes()
    const line = input.getBoundingClientRect()
    const reads = readsAs.getBoundingClientRect()
    await expect(reads.top).toBeGreaterThan(line.bottom)
    await expect(reads.left).toBe(line.left)
    await expect(reads.width).toBeLessThan(line.width)
  },
})

export const OnAPhone = meta.story({
  args: { initialText: '/mango 20' },
  globals: { viewport: { value: 'mobile2' } },
  decorators: [(Story) => <div className="w-[390px]">{Story()}</div>],
  play: async ({ canvas }) => {
    const { input, readsAs } = boxes()
    const [product, item, quantity] = ['Product', 'Item', 'Quantity'].map((field) =>
      canvas.getByText(field).getBoundingClientRect(),
    )
    await expect(item!.top).toBe(product!.top)
    await expect(quantity!.top).toBeGreaterThan(product!.top)
    // The status line stays with the quick line, above "Reads as".
    const status = canvas.getByRole('status')
    const line = status.getBoundingClientRect()
    await expect(line.top).toBeGreaterThan(input.getBoundingClientRect().bottom)
    await expect(readsAs.getBoundingClientRect().top).toBeGreaterThan(line.bottom)
    // One line high, with the error whole and the end of the hint cut.
    await expect(line.height).toBe(16)
    await expect(status.scrollWidth).toBeGreaterThan(status.clientWidth)
    await expect(getComputedStyle(status).textOverflow).toBe('ellipsis')
    const error = canvas.getByText('/mango: no category').getBoundingClientRect()
    await expect(error.right).toBeLessThan(line.right)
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
    mocked(useLiveQuery).mockReturnValue([bought(packsOfPotato)])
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
      const list = canvas.getByRole('listbox').parentElement!
      const popover = list.parentElement!.getBoundingClientRect()
      const open = places()
      await expect(popover.width).toBe(open[0]!.width)
      await expect(popover.bottom).toBeLessThanOrEqual(open[0]!.y)
      await expect(popover.top).toBeGreaterThanOrEqual(0)
      await expect(places()).toEqual(before)
      await expect(input).toHaveFocus()
      await userEvent.keyboard('{Escape}')
      await expect(canvas.queryByRole('listbox')).toBeNull()
      await expect(places()).toEqual(open)
      await userEvent.type(input, '{Backspace}'.repeat(name.length))
    }
    await userEvent.type(input, 'x2 pack potato ')
    await expect(canvas.getByText(/^last 150\.00/)).toBeVisible()
    await expect(places()).toEqual(before)
    await userEvent.type(input, '{Backspace}'.repeat('x2 pack potato '.length))
    await userEvent.type(input, 'ariel{ArrowUp}{Enter}')
    const item = canvas.getByRole('textbox', { name: 'Item of “ariel”' })
    const creating = places()
    await userEvent.type(item, 'pow')
    await expect(canvas.getByRole('option', { name: 'Washing powder' })).toBeVisible()
    await expect(places()).toEqual(creating)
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

export const ARefusedPieceIsSelected = meta.story({
  args: { initialText: '20 /nosuch' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    await userEvent.click(input)
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText('Nothing saved')).toBeVisible()
    await userEvent.keyboard('/taxi')
    await expect(input).toHaveValue('20 /taxi')
  },
})

export const ARefusedPieceComesIntoView = meta.story({
  args: {
    initialText: Array.from(
      { length: 12 },
      () => '/nosuch 20 ; a note that goes on well past the right edge of the quick line',
    ).join('\n'),
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' })
    input.focus()
    input.scrollTo(input.scrollWidth, input.scrollHeight)
    await expect(Math.min(input.scrollLeft, input.scrollTop)).toBeGreaterThan(0)
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText('0 saved, 12 left')).toBeVisible()
    await expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe('/nosuch')
    await expect([input.scrollLeft, input.scrollTop]).toEqual([0, 0])
  },
})

export const SeveralLines = meta.story({
  args: { initialText: '/mango 4\n/groceries 12.50\n$safe 30 ; paid at the door' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox', { name: 'Quick line' }))
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText('0 saved, 3 left')).toBeVisible()
  },
})

export const MoreLinesThanItShows = meta.story({
  args: { initialText: Array.from({ length: 10 }, (_, at) => `mango ${at + 1}`).join('\n') },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    await expect(input.scrollHeight).toBeGreaterThan(input.clientHeight)
  },
})

const purchased = (extra: Partial<Purchase>) => () => {
  mocked(useLiveQuery).mockReturnValue([bought({ ...packsOfPotato, ...extra })])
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
    await expect(chip.left).toBeGreaterThanOrEqual(
      field.left + input.clientLeft + input.clientWidth,
    )
  },
})

export const LastPriceOnTheSecondLine = meta.story({
  args: { initialText: '/taxi 20\npotato x2 pack ' },
  beforeEach: purchased({}),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    const hint = canvas.getByText(/^last 150\.00/).getBoundingClientRect()
    const { top } = input.getBoundingClientRect()
    // Lines are 24px high.
    await expect(hint.top).toBeGreaterThan(top + 24)
    await expect(hint.bottom).toBeLessThan(top + 72)
  },
})

const marked = 'potato 4\n/mango 12\n/taxi 20\npowder\n/taxi '

/** The lines with a sign in the gutter, counted from 0. Lines are 24px high, under a 1px edge and 9px of padding. */
const signedLines = (input: HTMLElement) =>
  screen
    .getAllByText('!')
    .map((sign) =>
      Math.floor((sign.getBoundingClientRect().top - input.getBoundingClientRect().top - 10) / 24),
    )

export const MarkedLines = meta.story({
  args: { initialText: marked },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Enter saves 2 lines · lines 2 and 4 will stay',
    )
    // The last line has no amount either, but it is the one being typed.
    await expect(signedLines(input)).toEqual([1, 3])
    const piece = canvas.getByText('/mango').getBoundingClientRect()
    await expect(piece.left).toBe(input.getBoundingClientRect().left + 29)
  },
})

export const MarkedLinesOnAPhone = meta.story({
  args: { initialText: marked },
  globals: { viewport: { value: 'mobile2' } },
  decorators: [(Story) => <div className="w-[390px]">{Story()}</div>],
  play: async ({ canvas }) => {
    await expect(signedLines(canvas.getByRole('textbox', { name: 'Quick line' }))).toEqual([1, 3])
  },
})

export const MarksFollowTheScrolling = meta.story({
  args: {
    initialText: [
      ...Array.from({ length: 10 }, (_, at) => `/taxi ${at + 1}`),
      'a name that goes on well past the right edge of the quick line 11 /nosuch',
      '/taxi 12',
    ].join('\n'),
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' })
    input.scrollTo(input.scrollWidth, input.scrollHeight)
    await expect(Math.min(input.scrollLeft, input.scrollTop)).toBeGreaterThan(0)
    const field = input.getBoundingClientRect()
    await waitFor(async () => {
      // The last line but one, with the last at the foot of the quick line.
      const fromFoot = field.bottom - canvas.getByText('!').getBoundingClientRect().top
      await expect(fromFoot).toBeGreaterThan(24)
      await expect(fromFoot).toBeLessThan(72)
      const piece = canvas.getByText('/nosuch').getBoundingClientRect()
      await expect(piece.right).toBeLessThanOrEqual(field.right)
      await expect(piece.right).toBeGreaterThan(field.right - 40)
    })
  },
})

export const MarksStopBeforeTheChip = meta.story({
  args: {
    initialText: 'a name that goes on well past the chip 11 /nosuch\npotato x2 pack ',
  },
  beforeEach: purchased({}),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Tab 300.00' })).toBeVisible()
    const input = canvas.getByRole('textbox', { name: 'Quick line' })
    const textEnds = input.getBoundingClientRect().left + input.clientLeft + input.clientWidth
    // What cuts the wavy line, where the quick line cuts its text.
    const cut = canvas.getByText('/nosuch').parentElement!.parentElement!.getBoundingClientRect()
    await expect(cut.right).toBeLessThanOrEqual(textEnds)
  },
})

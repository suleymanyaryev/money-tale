import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { bareRow } from '../logic/row-fixture'
import type { ChosenReport } from '../logic/chosen'
import type { ReportRow } from '../logic/report'
import preview from '../../../../.storybook/preview'
import { CategoryDetail } from './category-detail'

const amounts = [91, 120, 84, 60, 105, 0, 98, 110, 76, 130, 88, 142]
const months = amounts.map((amount, index) => ({
  month: `2026-${String(index + 1).padStart(2, '0')}`,
  amount: amount * 1000,
}))
const transaction = (day: number, amount: number, extra: Partial<ReportRow> = {}): ReportRow => ({
  ...bareRow,
  id: `day-${day}`,
  date: `2026-12-${String(day).padStart(2, '0')}`,
  amount,
  name: 'Food',
  ...extra,
})

const detail: ChosenReport = {
  amount: 142_000,
  before: 58_000,
  bars: { months, shown: '2026-12', usual: 98_000 },
  items: [
    { id: 'meat', name: 'Meat', amount: 61_000 },
    { id: 'vegetables', name: 'Vegetables', amount: 24_050 },
    { id: 'cheese', name: 'Cheese and everything made of milk', amount: 9900 },
    { id: null, name: 'None', amount: 47_050 },
  ],
  shops: [
    { id: 'bazaar', name: 'Bazaar', amount: 80_000 },
    { id: null, name: 'None', amount: 62_000 },
  ],
  transactions: [
    transaction(18, -61_000, { itemName: 'Beef', shopName: 'Bazaar' }),
    transaction(12, -300, { itemName: 'Potato', currency: 'USD', rate: 195 }),
    transaction(9, 5000, { note: 'the cheese was bad', shopName: 'Bazaar' }),
    transaction(2, -27_500),
  ],
}

const meta = preview.meta({
  component: CategoryDetail,
  args: {
    look: { name: 'Food', icon: 'utensils', color: 'green', side: 'expense' },
    detail,
    comparedTo: { to: 'usual', day: 18 },
    isAllTime: false,
    filtersKey: '',
    currency: 'TMT',
    onClose: fn(),
    onChooseMonth: fn(),
    onOpenTransaction: fn(),
    onNarrow: fn(),
  },
  decorators: [
    (Story) => <div className="w-md max-w-[calc(100vw-2rem)] bg-page p-3.5">{Story()}</div>,
  ],
})

/** The chart loads by itself, after the rest. */
const chart = (element: HTMLElement) =>
  within(element).findByRole('application', { name: /in the 12 months up to December 2026/ })

export const ItemsAndShops = meta.story({
  play: async ({ canvasElement }) => expect(await chart(canvasElement)).toBeVisible(),
})

/** Income, on a finished month, with no line that has an item or a shop. */
export const NoItemsNorShops = meta.story({
  args: {
    look: { name: 'Salary', icon: 'banknote', color: 'teal', side: 'income' },
    comparedTo: { to: 'usual', day: undefined },
    detail: {
      ...detail,
      before: 98_000,
      items: [],
      shops: [],
      transactions: [transaction(5, 142_000, { name: 'Salary' })],
    },
  },
  play: async ({ canvasElement }) => expect(await chart(canvasElement)).toBeVisible(),
})

/** The first month of a profile, of the lines with no category. */
export const NoComparison = meta.story({
  args: {
    look: { name: 'No category', icon: null, color: null, side: 'expense' },
    comparedTo: undefined,
    detail: {
      ...detail,
      before: undefined,
      bars: {
        months: months.map((month, index) => (index === 11 ? month : { ...month, amount: 0 })),
        shown: '2026-12',
        usual: undefined,
      },
      items: [],
    },
  },
  play: async ({ canvasElement }) => expect(await chart(canvasElement)).toBeVisible(),
})

/** The usual is above every bar, and a refund makes a month go below zero. */
export const UnderTheUsual = meta.story({
  args: {
    detail: {
      ...detail,
      bars: {
        months: months.map((month, index) => ({
          ...month,
          amount: index === 9 ? -20_000 : month.amount / 10,
        })),
        shown: '2026-12',
        usual: 98_000,
      },
    },
  },
  play: async ({ canvasElement }) => expect(await chart(canvasElement)).toBeVisible(),
})

/** The bars of a year have no usual, and all are of the report. */
export const Year = meta.story({
  args: {
    comparedTo: { to: 'year', year: 2025, lastDate: undefined },
    detail: { ...detail, bars: { months, shown: undefined, usual: undefined } },
  },
  play: async ({ canvasElement }) => expect(await chart(canvasElement)).toBeVisible(),
})

/** No bars, and the dates name their year. */
export const AllTime = meta.story({
  args: {
    comparedTo: undefined,
    isAllTime: true,
    detail: { ...detail, before: undefined, bars: undefined },
  },
})

export const NotAnswered = meta.story({ args: { detail: undefined } })

/** The arrow keys say the exact amount of a month, and Enter moves the report to it. */
export const ByArrowKeys = meta.story({
  play: async ({ canvas, canvasElement, args }) => {
    const bars = await chart(canvasElement)
    bars.focus()
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      'January 2026Food 910.00Usual month 980.00',
    )
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('February 2026'))
    await userEvent.keyboard('{Enter}')
    await expect(args.onChooseMonth).toHaveBeenCalledExactlyOnceWith('2026-02')
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull())

    // The shown month is there already.
    await userEvent.keyboard('{ArrowRight}')
    for (let month = 3; month < 12; month++) {
      await userEvent.keyboard('{ArrowRight}')
    }
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('December 2026'))
    await userEvent.keyboard('{Enter}')
    await expect(args.onChooseMonth).toHaveBeenCalledOnce()
  },
})

export const ByClick = meta.story({
  play: async ({ canvas, canvasElement, args }) => {
    const bars = await chart(canvasElement)
    const { left, top, width } = bars.getBoundingClientRect()
    // Above the bar of June, which has nothing: the whole height of a month can be clicked.
    const coords = { clientX: left + width * 0.5, clientY: top + 20 }
    await userEvent.pointer({ target: bars, coords })
    await expect(await canvas.findByRole('status')).toHaveTextContent('June 2026')
    await userEvent.pointer({ target: bars, coords, keys: '[MouseLeft]' })
    await waitFor(() => expect(args.onChooseMonth).toHaveBeenCalledExactlyOnceWith('2026-06'))
  },
})

import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { withRouter } from '../../../../.storybook/with-router'
import { chartedMonths } from '../logic/report-period'
import { WalletsCard } from './wallets-card'

const today = '2026-12-18'
const growing = [
  1_840_000, 1_910_000, 1_870_000, 2_030_000, 2_190_000, 2_120_000, 2_280_000, 2_410_000, 2_360_000,
  2_590_000, 2_730_000, 2_864_050,
]
const pointsOf = (amounts: number[], month = '2026-12') =>
  chartedMonths({ span: 'month', month }, { today, firstDate: undefined }).map(
    (charted, index) => ({
      month: charted,
      isToday: charted === '2026-12',
      amount: amounts[index]!,
    }),
  )

const chartName =
  'What all wallets held at the end of each month. Enter shows the report of a month.'

/** The chart loads by itself, after the card. */
const chartIsDrawn = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await expect(
    await within(canvasElement).findByRole('application', { name: chartName }),
  ).toBeVisible()
}

const meta = preview.meta({
  component: WalletsCard,
  args: {
    currency: 'TMT',
    totals: { points: pointsOf(growing), missing: [] },
    shown: '2026-12',
    onChooseMonth: fn(),
  },
  decorators: [
    (Story) => <div className="w-md max-w-[calc(100vw-2rem)] bg-page p-3.5">{Story()}</div>,
    withRouter,
  ],
})

export const Growing = meta.story({ play: chartIsDrawn })

export const Falling = meta.story({
  args: {
    totals: { points: pointsOf(growing.toReversed(), '2026-11'), missing: [] },
    shown: '2026-11',
  },
  play: chartIsDrawn,
})

/** A part below zero is filled from the zero line. */
export const FallingBelowZero = meta.story({
  args: {
    totals: { points: pointsOf(growing.map((amount) => 2_400_000 - amount)), missing: [] },
  },
  play: chartIsDrawn,
})

export const ACurrencyLeftOut = meta.story({
  args: {
    totals: {
      points: pointsOf(growing),
      missing: [
        { currency: 'USD', month: '2026-05' },
        { currency: 'GBP', month: '2026-12' },
      ],
    },
  },
  play: chartIsDrawn,
})

/** Every month since 2022, whose names say their year. */
export const AllTime = meta.story({
  args: {
    totals: {
      points: chartedMonths({ span: 'all' }, { today, firstDate: '2022-03-05' }).map(
        (month, index) => ({
          month,
          isToday: month === '2026-12',
          amount: 200_000 + index * 46_000 + (index % 5) * 60_000,
        }),
      ),
      missing: [],
    },
  },
  play: chartIsDrawn,
})

/** Nothing to compare the one point with. */
export const FirstMonthOfTheYear = meta.story({
  args: {
    totals: { points: [{ month: '2026-01', isToday: true, amount: 1_840_000 }], missing: [] },
  },
  play: chartIsDrawn,
})

/** As tall as with its numbers. */
export const NotAnswered = meta.story({ args: { totals: undefined } })

/** The arrow keys go from month to month, each says its exact amount, and Enter moves the report to it. */
export const ByArrowKeys = meta.story({
  play: async ({ canvas, args }) => {
    await canvas.findByRole('application', { name: chartName })
    await userEvent.tab()
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      'End of Jan 2026All wallets 18,400.00',
    )
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'End of Feb 2026All wallets 19,100.00',
    )
    await userEvent.keyboard('{ArrowRight>10/}')
    await expect(canvas.getByRole('status')).toHaveTextContent('TodayAll wallets 28,640.50')
    // The shown month is there already.
    await userEvent.keyboard('{Enter}')
    await expect(args.onChooseMonth).not.toHaveBeenCalled()

    await userEvent.keyboard('{ArrowLeft}')
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('End of Nov 2026'))
    await userEvent.keyboard('{Enter}')
    await expect(args.onChooseMonth).toHaveBeenCalledExactlyOnceWith('2026-11')
  },
})

export const ByClick = meta.story({
  play: async ({ canvas, args }) => {
    const chart = await canvas.findByRole('application', { name: chartName })
    const { right, top } = chart.getBoundingClientRect()
    // Beside the last point, so its month is the nearest.
    const coords = { clientX: right - 12, clientY: top + 60 }
    await userEvent.pointer({ target: chart, coords })
    await expect(await canvas.findByRole('status')).toHaveTextContent('Today')
    await userEvent.pointer({ target: chart, coords, keys: '[MouseLeft]' })
    await waitFor(() => expect(args.onChooseMonth).toHaveBeenCalledExactlyOnceWith('2026-12'))
  },
  // A year shows no month yet, so today can be chosen too.
  args: { shown: undefined },
})

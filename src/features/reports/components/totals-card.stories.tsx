import preview from '../../../../.storybook/preview'
import { TotalsCard } from './totals-card'

const report = {
  income: { amount: 530_000, before: 512_000 },
  expense: { amount: 342_050, before: 390_000 },
  difference: { amount: 187_950, before: 122_000 },
  corrections: undefined,
  comparedTo: { to: 'usual', day: 18 } as const,
  lines: { expense: [], income: [] },
  forecast: undefined,
  chosen: undefined,
  verdict: [],
}

const meta = preview.meta({
  component: TotalsCard,
  args: { title: 'December 2026', currency: 'TMT', report },
  decorators: [
    (Story) => <div className="w-md max-w-[calc(100vw-2rem)] bg-page p-3.5">{Story()}</div>,
  ],
})

export const CurrentMonth = meta.story()

export const FinishedMonth = meta.story({
  args: {
    report: {
      ...report,
      expense: { amount: 460_000, before: 430_000 },
      difference: { amount: 70_000, before: 82_000 },
      comparedTo: { to: 'usual', day: undefined } as const,
    },
  },
})

export const WithoutUsual = meta.story({
  args: {
    report: {
      ...report,
      income: { amount: 530_000, before: undefined },
      expense: { amount: 342_050, before: undefined },
      difference: { amount: 187_950, before: undefined },
      comparedTo: undefined,
    },
  },
})

export const WithCorrections = meta.story({
  args: {
    report: {
      ...report,
      expense: { amount: 123_456_700, before: 390_000 },
      difference: { amount: -122_926_700, before: 122_000 },
      corrections: -2500,
    },
  },
})

export const CurrentYear = meta.story({
  args: {
    title: '2026',
    report: { ...report, comparedTo: { to: 'year', year: 2025, lastDate: '2025-06-18' } },
  },
})

/** As tall as with its numbers. */
export const NotAnswered = meta.story({ args: { report: undefined } })

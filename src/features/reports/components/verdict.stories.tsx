import preview from '../../../../.storybook/preview'
import { Verdict } from './verdict'

const totals = {
  pattern: 'totals',
  soFar: false,
  expense: 460_000,
  income: 530_000,
  difference: 70_000,
} as const

const usual = { to: 'usual', day: undefined } as const
const wholeYear = { to: 'year', year: 2025, lastDate: undefined } as const
const sameDays = { to: 'year', year: 2025, lastDate: '2025-06-18' } as const

const meta = preview.meta({
  component: Verdict,
  args: { currency: 'TMT', sentences: [totals] },
  decorators: [(Story) => <div className="max-w-3xl bg-page p-3.5">{Story()}</div>],
})

export const FinishedMonth = meta.story({
  args: {
    sentences: [
      totals,
      { pattern: 'comparison', change: { by: 30_000, isAboutSame: false }, comparedTo: usual },
      { pattern: 'categories', more: [], less: ['Transport'], comparedTo: usual },
    ],
  },
})

const soFar = { ...totals, soFar: true, expense: 342_000, difference: 188_000 }

export const CurrentMonth = meta.story({
  args: {
    sentences: [
      {
        pattern: 'forecast',
        end: 460_000,
        change: { by: 30_000, isAboutSame: false },
        comparedTo: usual,
      },
      soFar,
      {
        pattern: 'categories',
        more: ['Food', 'Home'],
        less: ['Transport', 'Health', 'Clothes'],
        comparedTo: usual,
      },
    ],
  },
})

export const CurrentMonthUnderTheUsual = meta.story({
  args: {
    sentences: [
      {
        pattern: 'forecast',
        end: 390_000,
        change: { by: -40_000, isAboutSame: false },
        comparedTo: usual,
      },
      soFar,
    ],
  },
})

export const CurrentMonthAsUsual = meta.story({
  args: {
    sentences: [
      {
        pattern: 'forecast',
        end: 439_000,
        change: { by: 9000, isAboutSame: true },
        comparedTo: usual,
      },
      soFar,
    ],
  },
})

export const AboutAsUsual = meta.story({
  args: {
    sentences: [
      totals,
      { pattern: 'comparison', change: { by: 9000, isAboutSame: true }, comparedTo: usual },
    ],
  },
})

export const NoComparison = meta.story()

const year = { ...totals, year: 2026, expense: 5_120_000, income: 6_360_000, difference: 1_240_000 }

export const FinishedYear = meta.story({
  args: {
    sentences: [
      year,
      {
        pattern: 'comparison',
        change: { by: 410_000, isAboutSame: false },
        comparedTo: wholeYear,
      },
      {
        pattern: 'categories',
        more: ['Food', 'Home'],
        less: ['Transport'],
        comparedTo: wholeYear,
      },
    ],
  },
})

export const CurrentYear = meta.story({
  args: {
    sentences: [
      { ...year, soFar: true },
      {
        pattern: 'comparison',
        change: { by: -410_000, isAboutSame: false },
        comparedTo: sameDays,
      },
      { pattern: 'categories', more: [], less: ['Transport'], comparedTo: sameDays },
    ],
  },
})

export const CurrentYearAboutTheSame = meta.story({
  args: {
    sentences: [
      { ...year, soFar: true },
      { pattern: 'comparison', change: { by: 9000, isAboutSame: true }, comparedTo: sameDays },
    ],
  },
})

export const AllTime = meta.story({
  args: {
    sentences: [{ ...totals, expense: 21_340_000, income: 25_100_000, difference: 3_760_000 }],
  },
})

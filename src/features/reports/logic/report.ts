import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import type { CurrencyCode } from '@/shared/money/currencies'
import { shiftMonth } from '@/shared/date/calendar-date'
import { categoryLinesOf } from './category-lines'
import { chosenOf, type Chosen } from './chosen'
import type { Compared, ComparedTo } from './compared'
import { forecastOf } from './forecast'
import {
  barMonthsOf,
  isCurrentMonth,
  monthsBetween,
  prefixOf,
  type ReportPeriod,
} from './report-period'
import { sideOf } from './side-of'
import { monthAverage, sumsOf } from './sums'
import { verdictOf } from './verdict'

export interface ReportRow {
  id: string
  date: string
  /** Whole minor units of the wallet's currency, below zero for money out. */
  amount: number
  rate: number
  walletId: string
  currency: CurrencyCode
  note: string | null
  categoryId: string | null
  /** Null for a correction, and for a line with no category. */
  kind: 'expense' | 'income' | null
  /** Null with no category, as its icon and colour. */
  name: string | null
  icon: CategoryIconName | null
  /** The one it is shown in: its own, or its parent's. */
  color: CategoryColor | null
  /** Null for a category that is under no other. */
  parentId: string | null
  parentName: string | null
  parentIcon: CategoryIconName | null
  itemId: string | null
  itemName: string | null
  /** Null for an item that is under no other. */
  parentItemId: string | null
  parentItemName: string | null
  shopId: string | null
  shopName: string | null
}

export type ReportDates = ReportPeriod & {
  today: string
  /** The date of the first transaction of the profile. */
  firstDate: string | undefined
}

/** Whether a report has a forecast, which only the current month has. It needs a month to compare with. */
export const hasForecast = (dates: ReportDates) =>
  isCurrentMonth(dates, dates.today) && usualMonthsOf(dates).length > 0

/** The months that the usual of a month is the average of. None is a month with no comparison. */
function usualMonthsOf(dates: ReportDates) {
  // Beside whole months, a month that has not begun would only look cheap.
  if (
    dates.span !== 'month' ||
    dates.firstDate === undefined ||
    dates.month > dates.today.slice(0, 7)
  ) {
    return []
  }
  const firstMonth = dates.firstDate.slice(0, 7)
  return monthsBetween(shiftMonth(dates.month, -6), shiftMonth(dates.month, -1)).filter(
    (before) => before >= firstMonth,
  )
}

/** The rows that a report is set beside, and how a sum of them becomes one of its span. */
interface Comparison {
  rows: ReportRow[]
  toSpan: (sum: number) => number | undefined
  comparedTo: ComparedTo | undefined
}

const nothingBefore: Comparison = { rows: [], toSpan: () => undefined, comparedTo: undefined }

function comparisonOf(rows: ReportRow[], dates: ReportDates, usualMonths: string[]): Comparison {
  const { today } = dates
  if (dates.span === 'month' && usualMonths.length > 0) {
    const lastDay = isCurrentMonth(dates, today) ? today.slice(8) : undefined
    return {
      rows: rows.filter(
        ({ date }) => usualMonths.includes(date.slice(0, 7)) && date.slice(8) <= (lastDay ?? '31'),
      ),
      toSpan: (sum) => monthAverage(sum, usualMonths),
      comparedTo: { to: 'usual', day: lastDay === undefined ? undefined : Number(lastDay) },
    }
  }
  const currentYear = Number(today.slice(0, 4))
  // Like a month, a year that has not begun is set beside nothing.
  if (dates.span === 'year' && dates.year <= currentYear) {
    const year = dates.year - 1
    const lastDate = dates.year === currentYear ? `${year}${today.slice(4)}` : undefined
    const before = rows.filter(
      ({ date }) => date.startsWith(`${year}-`) && date <= (lastDate ?? `${year}-12-31`),
    )
    // A difference against a year with nothing would be the whole amount. Corrections are in no
    // number that is compared.
    if (before.some((row) => sideOf(row) !== undefined)) {
      return {
        rows: before,
        toSpan: (sum) => sum,
        comparedTo: { to: 'year', year, lastDate },
      }
    }
  }
  return nothingBefore
}

/**
 * Without what is dated after today in the current month or year: it would make "so far" more than
 * the forecast, and there is none of it in what they are compared with. All time has it, as the
 * search and the balances of the wallets do.
 */
function upToToday(rows: ReportRow[], { span, today }: ReportDates) {
  if (span === 'all') {
    return rows
  }
  const length = span === 'month' ? 7 : 4
  const current = today.slice(0, length)
  return rows.filter(({ date }) => date <= today || date.slice(0, length) > current)
}

/**
 * In minor units of the main currency. An expense is above zero. The rows are those of
 * `monthsToRead`, and with a chosen category of a month they reach back to its first bar.
 */
export function reportOf(readRows: ReportRow[], dates: ReportDates, chosen?: Chosen) {
  const { today } = dates
  const rows = upToToday(readRows, dates)
  const usualMonths = usualMonthsOf(dates)
  const { rows: beforeRows, toSpan, comparedTo } = comparisonOf(rows, dates, usualMonths)
  const prefix = prefixOf(dates)
  const nowRows = rows.filter(({ date }) => date.startsWith(prefix))
  const now = sumsOf(nowRows)
  const before = sumsOf(beforeRows)
  const income: Compared = { amount: now.income, before: toSpan(before.income) }
  const expense: Compared = { amount: now.expense, before: toSpan(before.expense) }
  const difference: Compared = {
    amount: now.income - now.expense,
    // From the two rounded ones, so that the three add up.
    before:
      income.before === undefined || expense.before === undefined
        ? undefined
        : income.before - expense.before,
  }
  const lines = categoryLinesOf(nowRows, beforeRows, toSpan)
  const forecast = hasForecast(dates) ? forecastOf(rows, today, usualMonths) : undefined
  return {
    income,
    expense,
    difference,
    lines,
    corrections: now.corrections,
    comparedTo,
    forecast,
    chosen:
      chosen &&
      chosenOf(
        { all: rows, now: nowRows, before: beforeRows },
        chosen,
        {
          months: barMonthsOf(dates),
          shown: dates.span === 'month' ? dates.month : undefined,
          usualMonths,
        },
        toSpan,
      ),
    verdict: verdictOf({
      income,
      expense,
      difference,
      year: dates.span === 'year' ? dates.year : undefined,
      isCurrent: dates.span !== 'all' && today.startsWith(prefix),
      end: forecast?.end,
      lines: lines.expense,
      comparedTo,
    }),
  }
}

export type Report = ReturnType<typeof reportOf>

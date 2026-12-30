import { monthYearText, shiftMonth } from '@/shared/date/calendar-date'
import type { ReportSearch } from './report-search'

export type ReportPeriod =
  { span: 'month'; month: string } | { span: 'year'; year: number } | { span: 'all' }

/** Of an address. With no year it is the one of the month, and with no month the current one. */
export function periodOf(
  { span, year, month }: Pick<ReportSearch, 'span' | 'year' | 'month'>,
  today: string,
): ReportPeriod {
  const shownMonth = month ?? today.slice(0, 7)
  if (span === 'year') {
    return { span, year: year ?? Number(shownMonth.slice(0, 4)) }
  }
  return span === 'all' ? { span } : { span: 'month', month: shownMonth }
}

/** `December 2026`, `2026` or `All time` */
export function periodTitle(period: ReportPeriod) {
  if (period.span === 'month') {
    return monthYearText(`${period.month}-01`)
  }
  return period.span === 'year' ? String(period.year) : 'All time'
}

/** The first and the last month that a report reads: its own, and those it is compared with. */
export function monthsToRead(period: ReportPeriod): [first: string, last: string] {
  if (period.span === 'month') {
    return [shiftMonth(period.month, -6), period.month]
  }
  return period.span === 'year'
    ? [`${period.year - 1}-01`, `${period.year}-12`]
    : ['0000-01', '9999-12']
}

/** Every month from `first` to `last`, both included. */
export function monthsBetween(first: string, last: string) {
  const months: string[] = []
  for (let month = first; month <= last; month = shiftMonth(month, 1)) {
    months.push(month)
  }
  return months
}

/** Whether it is the month that today is in. */
export const isCurrentMonth = (period: ReportPeriod, today: string) =>
  period.span === 'month' && period.month === today.slice(0, 7)

/** What the dates of a report begin with: all of them for all time. */
export function prefixOf(period: ReportPeriod) {
  if (period.span === 'month') {
    return period.month
  }
  return period.span === 'year' ? `${period.year}-` : ''
}

/** The months of the bars of a chosen category. All time has none. */
export function barMonthsOf(period: ReportPeriod) {
  if (period.span === 'month') {
    return monthsBetween(shiftMonth(period.month, -11), period.month)
  }
  return period.span === 'year'
    ? monthsBetween(`${period.year}-01`, `${period.year}-12`)
    : undefined
}

/**
 * The twelve months up to the shown one, those of the shown year, or every month since the first
 * transaction. One that has not begun has no end to chart, so today is the last.
 */
export function chartedMonths(
  period: ReportPeriod,
  { today, firstDate }: { today: string; firstDate: string | undefined },
) {
  const current = today.slice(0, 7)
  const upToCurrent = (month: string) => (month < current ? month : current)
  if (period.span === 'month') {
    const last = upToCurrent(period.month)
    return monthsBetween(shiftMonth(last, -11), last)
  }
  if (period.span === 'year') {
    const year = Math.min(period.year, Number(today.slice(0, 4)))
    return monthsBetween(`${year}-01`, upToCurrent(`${year}-12`))
  }
  return monthsBetween(upToCurrent(firstDate?.slice(0, 7) ?? current), current)
}

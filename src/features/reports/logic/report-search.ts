import { readCalendarDate } from '@/shared/date/calendar-date'

/** What the address of the page holds. With no month it is the current one. */
export interface ReportSearch {
  /** With none it is a month. The month then stays in the address, to come back to. */
  span?: 'year' | 'all'
  /** The shown year. With none it is the year of the month. */
  year?: number
  month?: string
  /** The key of the line of a category, whose pane is open. */
  chosen?: string
}

const isYear = (year: unknown): year is number =>
  Number.isSafeInteger(year) && Number(year) >= 1000 && Number(year) <= 9999

/** What cannot be read is undefined and not left out: the router keeps what is left out. */
export const readReportSearch = ({
  span,
  year,
  month,
  chosen,
}: Record<string, unknown>): ReportSearch => ({
  span: span === 'year' || span === 'all' ? span : undefined,
  year: isYear(year) ? year : undefined,
  month: typeof month === 'string' && readCalendarDate(`${month}-01`) ? month : undefined,
  chosen: typeof chosen === 'string' ? chosen : undefined,
})

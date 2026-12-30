import { reportRowsQuery } from '@/db/reports'
import { useLiveAnswer } from '@/db/use-live-query'
import type { Filter } from '@/features/transactions'
import { shiftMonth } from '@/shared/date/calendar-date'
import type { ReportRow } from '../logic/report'
import { monthsToRead, type ReportPeriod } from '../logic/report-period'

/** The days of the months from `first` to `last`. Dates compare as text, and no day sorts after the 31st. */
const rowsOfMonths = (first: string, last: string, filters: Filter[]) =>
  reportRowsQuery(`${first}-01`, `${last}-31`, filters)

interface ReportRows {
  /** Undefined until they are those of this period and these filters. */
  rows: ReportRow[] | undefined
  /** Whether they reach back to the first bar of a chosen category. */
  areBarsRead: boolean
}

/** What a report is worked out from. With no filters yet nothing is read. */
export function useReportRows(
  period: ReportPeriod,
  filters: Filter[] | undefined,
  hasChosen: boolean,
): ReportRows {
  const { rows, isCurrent } = useLiveAnswer(
    filters && rowsOfMonths(...monthsToRead(period), filters),
  )
  // The bars of a month go back further than its usual. A year has its own, and all time has none.
  const month = hasChosen && period.span === 'month' ? period.month : undefined
  const older = useLiveAnswer(
    month && filters
      ? rowsOfMonths(shiftMonth(month, -11), shiftMonth(month, -7), filters)
      : undefined,
  )
  if (!isCurrent || !rows) {
    return { rows: undefined, areBarsRead: false }
  }
  if (!month) {
    return { rows, areBarsRead: true }
  }
  const olderRows = older.isCurrent ? older.rows : undefined
  return { rows: [...rows, ...(olderRows ?? [])], areBarsRead: olderRows !== undefined }
}

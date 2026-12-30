import type { useNavigate } from '@tanstack/react-router'
import { shiftMonth, today } from '@/shared/date/calendar-date'
import { periodOf } from '../logic/report-period'
import { changeReport } from './change-report'

/** To another month or year. It takes the place of the history entry, so Back leaves the page. */
export const stepPeriod = (navigate: ReturnType<typeof useNavigate>, by: number) =>
  void changeReport(
    navigate,
    (search) => {
      const period = periodOf(search, today())
      if (period.span === 'all') {
        return search
      }
      return period.span === 'year'
        ? { ...search, year: period.year + by }
        : { ...search, month: shiftMonth(period.month, by) }
    },
    { replace: true },
  )

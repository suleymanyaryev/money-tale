import type { useNavigate } from '@tanstack/react-router'
import type { ReportPeriod } from '../logic/report-period'
import { changeReport } from './change-report'

/**
 * The month stays in the address, to come back to. A year is forgotten with a month, so that the
 * next one is that of the month. As a step, it takes the place of the history entry.
 */
export const chooseSpan = (navigate: ReturnType<typeof useNavigate>, span: ReportPeriod['span']) =>
  void changeReport(
    navigate,
    (search) =>
      span === 'month' ? { ...search, span: undefined, year: undefined } : { ...search, span },
    { replace: true },
  )

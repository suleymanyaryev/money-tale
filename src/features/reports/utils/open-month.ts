import type { useNavigate } from '@tanstack/react-router'
import { changeReport } from './change-report'

/** The report of a month chosen in a chart. Back returns to the one before. */
export const openMonth = (navigate: ReturnType<typeof useNavigate>, month: string) =>
  void changeReport(
    navigate,
    (search) => ({ ...search, span: undefined, year: undefined, month }),
    { replace: false },
  )

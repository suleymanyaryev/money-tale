import { readSearch as readFilterSearch } from '@/features/transactions'
import { readReportSearch } from '../logic/report-search'

/** The report period takes the place of the date filters. */
export const leftOut: ('from' | 'to')[] = ['from', 'to']

/** The whole report is in the address: its period, the chosen category and the filters. */
export const readSearch = (params: Record<string, unknown>) => ({
  ...readFilterSearch(params, leftOut),
  ...readReportSearch(params),
})

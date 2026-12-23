import { readCsvRows } from '@/db/find'
import { calendarDate } from '@/shared/date/calendar-date'
import { downloadFile } from '@/shared/download/download-file'
import { matchesCsv } from '../logic/matches-csv'
import { useSearchLine } from '../stores/search-line'

export async function exportMatches() {
  const rows = await readCsvRows(useSearchLine.getState().applied)
  downloadFile(
    `money-tale-transactions-${calendarDate(new Date())}.csv`,
    matchesCsv(rows),
    'text/csv;charset=utf-8',
  )
}

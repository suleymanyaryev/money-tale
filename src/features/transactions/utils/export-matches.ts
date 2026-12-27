import { readCsvRows } from '@/db/find'
import { calendarDate } from '@/shared/date/calendar-date'
import { saveFile } from '@/shared/download/save-file'
import { attempt } from '@/shared/undo/undo-actions'
import { matchesCsv } from '../logic/matches-csv'
import { useSearchLine } from '../stores/search-line'

export const exportMatches = () =>
  attempt('Could not export', async () => {
    const rows = await readCsvRows(useSearchLine.getState().applied)
    await saveFile(
      `money-tale-transactions-${calendarDate(new Date())}.csv`,
      matchesCsv(rows),
      'text/csv;charset=utf-8',
    )
  })

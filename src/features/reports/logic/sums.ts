import { convertMinor } from '@/shared/money/money'
import type { ReportRow } from './report'
import { sideOf } from './side-of'

export function sumsOf(rows: ReportRow[]) {
  let income = 0
  let expense = 0
  let corrections: number | undefined
  for (const row of rows) {
    const value = convertMinor(row.amount, row.rate)
    const side = sideOf(row)
    if (side === 'income') {
      income += value
    } else if (side === 'expense') {
      expense -= value
    } else {
      corrections = (corrections ?? 0) + value
    }
  }
  return { income, expense, corrections }
}

/** The average month of a sum over `months`, one with nothing counting as zero. */
export const monthAverage = (sum: number, months: string[]) => Math.round(sum / months.length)
